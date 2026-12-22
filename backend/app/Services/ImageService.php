<?php

namespace App\Services;

use GdImage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Stores images in Supabase Storage, or in a local folder during development
 * (IMAGE_DISK). Browsers never receive the storage keys.
 *
 * Every upload is redrawn, which removes hidden data such as the place a photo
 * was taken, and saved three times: "x.webp" for the page, "x-480.webp" for
 * small screens and "x.jpg" for sharing. The database keeps "x.webp".
 */
class ImageService
{
    private const LARGE = 1200;

    private const SMALL = 480;

    public static function url(?string $path): ?string
    {
        return $path === null ? null : self::disk()->url($path);
    }

    public static function smallUrl(?string $path): ?string
    {
        return $path === null ? null : self::url(self::files($path)[1]);
    }

    /** Some apps cannot show WebP in a link preview. */
    public static function shareUrl(string $url): string
    {
        return preg_replace('/\.webp$/', '.jpg', $url) ?? $url;
    }

    /**
     * Upload a file and save its path. The upload is removed if saving fails.
     *
     * @template T
     *
     * @param  callable(string): T  $save
     * @return T
     */
    public function store(UploadedFile $file, string $folder, callable $save): mixed
    {
        abort_if(config('filesystems.images') === 'supabase' && ! config('filesystems.disks.supabase.key'), 503, __('api.storage_missing'));

        // The name is random: nothing from the visitor's file name is kept.
        $path = $folder.'/'.Str::random(40).'.webp';
        $image = $this->read($file);
        $contents = [
            $this->draw($image, self::LARGE, fn (GdImage $copy) => imagewebp($copy, null, 80)),
            $this->draw($image, self::SMALL, fn (GdImage $copy) => imagewebp($copy, null, 78)),
            $this->draw($image, self::LARGE, fn (GdImage $copy) => imagejpeg($copy, null, 80)),
        ];

        try {
            foreach (self::files($path) as $index => $name) {
                // Names are never reused, so browsers can keep the file for a year.
                self::disk()->put($name, $contents[$index], ['CacheControl' => 'public, max-age=31536000, immutable']);
            }

            return $save($path);
        } catch (Throwable $e) {
            $this->delete($path);
            throw $e;
        }
    }

    /** Set a category's or pack's single image and remove the previous one. */
    public function replace(Model $model, UploadedFile $file, string $folder): void
    {
        $previous = $model->getAttribute('image');
        $this->store($file, $folder, fn (string $path) => $model->update(['image' => $path]));
        $this->delete($previous);
    }

    /** A leftover file is harmless, so a storage failure is only logged. */
    public function delete(?string ...$paths): void
    {
        $files = array_merge(...array_map(self::files(...), array_values(array_filter($paths))));

        if ($files !== []) {
            rescue(fn () => self::disk()->delete($files));
        }
    }

    /** @return array{string, string, string} */
    private static function files(string $path): array
    {
        $name = Str::beforeLast($path, '.');

        return [$path, "{$name}-480.webp", "{$name}.jpg"];
    }

    private function read(UploadedFile $file): GdImage
    {
        return @imagecreatefromstring((string) $file->get())
            ?: throw ValidationException::withMessages(['image' => __('validation.image', ['attribute' => __('validation.attributes.image')])]);
    }

    /** @param callable(GdImage): bool $write */
    private function draw(GdImage $image, int $side, callable $write): string
    {
        [$width, $height] = [imagesx($image), imagesy($image)];
        $scale = min(1, $side / max($width, $height));
        $copy = imagecreatetruecolor(max(1, (int) round($width * $scale)), max(1, (int) round($height * $scale)));
        // JPEG has no transparency: without this it would turn black.
        imagefill($copy, 0, 0, (int) imagecolorallocate($copy, 255, 255, 255));
        imagecopyresampled($copy, $image, 0, 0, 0, 0, imagesx($copy), imagesy($copy), $width, $height);

        ob_start();
        try {
            $write($copy);
        } finally {
            $content = (string) ob_get_clean();
        }

        return $content;
    }

    private static function disk(): FilesystemAdapter
    {
        /** @var FilesystemAdapter */
        return Storage::disk(config('filesystems.images'));
    }
}
