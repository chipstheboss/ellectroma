<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;

/** Text saved once per language, in columns such as name_ar, name_fr and name_en. */
trait HasTranslations
{
    /**
     * The text in the current language. English may be missing: a name then stays in French,
     * so the item can still be sold, and any other text is left out rather than mixing languages.
     */
    public function translated(string $field): ?string
    {
        return $this->{$field.'_'.app()->getLocale()} ?? ($field === 'name' ? $this->name_fr : null);
    }

    /**
     * Alphabetical, by the name that translated() shows.
     *
     * @param  Builder<static>  $query
     */
    public function scopeOrderByName(Builder $query): void
    {
        match (app()->getLocale()) {
            'ar' => $query->orderBy('name_ar'),
            'en' => $query->orderByRaw('coalesce(name_en, name_fr)'),
            default => $query->orderBy('name_fr'),
        };
    }
}
