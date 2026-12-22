<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        // Without this the request did not come from the storefront's address.
        abort_unless($request->hasSession(), 403, __('api.login_origin'));

        $loggedIn = Auth::guard('web')->attemptWhen($request->validated(), fn (User $user) => $user->isAdmin());

        if (! $loggedIn) {
            throw ValidationException::withMessages(['email' => __('api.login_failed')]);
        }

        $request->session()->regenerate();

        return $this->user(Auth::guard('web')->user());
    }

    public function me(Request $request): JsonResponse
    {
        return $this->user($request->user());
    }

    public function logout(Request $request): Response
    {
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->noContent();
    }

    private function user(User $user): JsonResponse
    {
        return response()->json(['data' => ['name' => $user->name, 'email' => $user->email]]);
    }
}
