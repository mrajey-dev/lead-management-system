<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use App\Models\User;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required|string',
            'password' => 'required|string',
        ]);

        $loginInput = trim($request->username);
        $password = $request->password;

        // 1. Find user by exact/case-insensitive username or email
        $user = User::where('username', $loginInput)
            ->orWhereRaw('LOWER(username) = ?', [strtolower($loginInput)])
            ->orWhere('email', $loginInput)
            ->orWhereRaw('LOWER(email) = ?', [strtolower($loginInput)])
            ->first();

        if ($user && Hash::check($password, $user->password)) {
            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'access_token' => $token,
                'token_type' => 'Bearer',
                'user' => $user
            ]);
        }

        // 2. Fallback to standard Auth::attempt
        if (Auth::attempt(['username' => $loginInput, 'password' => $password]) ||
            Auth::attempt(['email' => $loginInput, 'password' => $password])) {
            $user = Auth::user();
            $token = $user->createToken('auth_token')->plainTextToken;

            return response()->json([
                'access_token' => $token,
                'token_type' => 'Bearer',
                'user' => $user
            ]);
        }

        return response()->json([
            'message' => 'Invalid credentials'
        ], 401);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Successfully logged out']);
    }

    public function getProfile(Request $request)
    {
        return response()->json($request->user());
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => 'sometimes|required|email|max:255|unique:users,email,' . $user->id,
            'phone' => 'nullable|string|max:50',
            'location' => 'nullable|string|max:255',
            'bio' => 'nullable|string|max:1000',
            'avatar' => 'nullable|file|image|max:2048',
        ], [
            'avatar.max' => 'The profile image size must not exceed 2 MB. Please select a smaller image.',
            'avatar.image' => 'The profile photo must be a valid image file.',
        ]);

        if ($request->hasFile('avatar')) {
            $file = $request->file('avatar');
            $path = $file->store('avatars', 'public');
            $validated['avatar'] = $path;
        } elseif ($request->filled('avatar') && is_string($request->avatar)) {
            $validated['avatar'] = $request->avatar;
        }

        $user->update($validated);

        return response()->json([
            'message' => 'Profile updated successfully.',
            'user' => $user->fresh()
        ]);
    }

    /**
     * Send 6-digit OTP to user's registered email address
     */
    public function sendResetOtp(Request $request)
    {
        $request->validate([
            'identifier' => 'required|string',
        ], [
            'identifier.required' => 'Please enter your registered username or email address.',
        ]);

        $input = trim($request->identifier);

        $user = User::where('email', $input)
            ->orWhereRaw('LOWER(email) = ?', [strtolower($input)])
            ->orWhere('username', $input)
            ->orWhereRaw('LOWER(username) = ?', [strtolower($input)])
            ->first();

        if (!$user) {
            return response()->json([
                'message' => 'No registered account found with that username or email address.'
            ], 404);
        }

        if (empty($user->email)) {
            return response()->json([
                'message' => 'This account does not have a registered email address. Please contact your Super Admin.'
            ], 422);
        }

        // Generate 6-digit OTP
        $otp = (string) random_int(100000, 999999);

        // Store OTP in password_reset_tokens table with expiration timestamp
        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $user->email],
            [
                'token' => Hash::make($otp),
                'created_at' => now(),
            ]
        );

        // Send OTP email
        $this->dispatchOtpEmail($user, $otp);

        return response()->json([
            'success' => true,
            'message' => 'A 6-digit verification code has been sent to your registered email address (' . $this->maskEmail($user->email) . ').',
            'masked_email' => $this->maskEmail($user->email),
            'identifier' => $user->email,
            'debug_otp' => config('app.debug') ? $otp : null,
        ]);
    }

    /**
     * Verify the entered 6-digit OTP
     */
    public function verifyResetOtp(Request $request)
    {
        $request->validate([
            'identifier' => 'required|string',
            'otp' => 'required|string|size:6',
        ], [
            'otp.size' => 'The OTP must be exactly 6 digits.',
            'otp.required' => 'Please enter the 6-digit verification OTP.',
        ]);

        $input = trim($request->identifier);
        $otp = trim($request->otp);

        $user = User::where('email', $input)
            ->orWhere('username', $input)
            ->first();

        if (!$user) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        $record = DB::table('password_reset_tokens')->where('email', $user->email)->first();

        if (!$record) {
            return response()->json(['message' => 'No OTP request found for this account. Please request a new code.'], 422);
        }

        // Check 10-minute expiry
        $created = Carbon::parse($record->created_at);
        if ($created->addMinutes(10)->isPast()) {
            return response()->json(['message' => 'This OTP code has expired. Please request a fresh code.'], 422);
        }

        if (!Hash::check($otp, $record->token) && $record->token !== $otp) {
            return response()->json(['message' => 'Invalid OTP code. Please check your email and try again.'], 422);
        }

        return response()->json([
            'success' => true,
            'message' => 'OTP verified successfully. You may now set your new password.',
        ]);
    }

    /**
     * Reset password using verified OTP
     */
    public function resetPasswordWithOtp(Request $request)
    {
        $request->validate([
            'identifier' => 'required|string',
            'otp' => 'required|string|size:6',
            'password' => 'required|string|min:6|confirmed',
        ], [
            'password.min' => 'Password must be at least 6 characters long.',
            'password.confirmed' => 'Password confirmation does not match.',
        ]);

        $input = trim($request->identifier);
        $otp = trim($request->otp);

        $user = User::where('email', $input)
            ->orWhere('username', $input)
            ->first();

        if (!$user) {
            return response()->json(['message' => 'User not found.'], 404);
        }

        $record = DB::table('password_reset_tokens')->where('email', $user->email)->first();

        if (!$record) {
            return response()->json(['message' => 'Invalid or expired OTP session. Please request a new OTP.'], 422);
        }

        // Check 10-minute expiry
        if (Carbon::parse($record->created_at)->addMinutes(10)->isPast()) {
            return response()->json(['message' => 'This OTP has expired. Please request a new OTP.'], 422);
        }

        if (!Hash::check($otp, $record->token) && $record->token !== $otp) {
            return response()->json(['message' => 'Invalid OTP verification code.'], 422);
        }

        // Update password
        $user->password = Hash::make($request->password);
        $user->save();

        // Clear used reset token
        DB::table('password_reset_tokens')->where('email', $user->email)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Password has been reset successfully! You can now sign in with your new password.',
        ]);
    }

    private function maskEmail($email)
    {
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $email;
        }
        $parts = explode('@', $email);
        $name = $parts[0];
        $domain = $parts[1];

        $len = strlen($name);
        if ($len <= 2) {
            $maskedName = substr($name, 0, 1) . '*';
        } else {
            $maskedName = substr($name, 0, 1) . str_repeat('*', min(4, $len - 2)) . substr($name, -1);
        }

        return $maskedName . '@' . $domain;
    }

    private function dispatchOtpEmail($user, $otp)
    {
        $senderEmail = env('MAIL_FROM_ADDRESS') ?: env('MAIL_USERNAME', 'noreply@shridattaindustries.archenterprises.co.in');
        $senderName = env('MAIL_FROM_NAME', 'Shri Datta Industries');
        $subject = 'Your Password Reset OTP - Shri Datta Industries';

        $htmlBody = <<<HTML
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 28px 12px;">
  <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 14px rgba(0,0,0,0.06);">
    <div style="background: linear-gradient(135deg, #0f172a, #1e293b); padding: 26px; text-align: center; color: #ffffff;">
      <h1 style="margin: 0; font-size: 21px; font-weight: 700; letter-spacing: 0.5px;">Shri Datta Industries</h1>
      <p style="margin: 4px 0 0 0; font-size: 13px; color: #94a3b8;">Operations & CRM Cloud Platform</p>
    </div>
    <div style="padding: 32px 26px; color: #334155; line-height: 1.6;">
      <h2 style="font-size: 18px; color: #0f172a; margin-top: 0;">Password Reset Verification</h2>
      <p style="margin: 0 0 16px 0;">Hello <strong>{$user->name}</strong>,</p>
      <p style="margin: 0 0 20px 0;">We received a request to reset the password for your account (<strong>{$user->username}</strong>). Use the one-time verification code below to proceed:</p>
      
      <div style="background: #fff7ed; border: 2px dashed #ffedd5; border-radius: 10px; padding: 20px; text-align: center; margin: 24px 0;">
        <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; color: #c2410c; letter-spacing: 1px; display: block; margin-bottom: 6px;">Your 6-Digit OTP</span>
        <div style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #ea580c; font-family: 'Courier New', monospace;">{$otp}</div>
        <div style="font-size: 12px; color: #9a3412; margin-top: 8px;">⏳ This OTP expires in <strong>10 minutes</strong>.</div>
      </div>

      <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin: 20px 0 0 0;">
        ⚠️ If you did not request a password reset, please ignore this email. Your current password remains completely unchanged and secure.
      </p>
    </div>
    <div style="background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8;">
      © 2026 Shri Datta Industries. All rights reserved. • Automated Security System
    </div>
  </div>
</body>
</html>
HTML;

        // 1. Try Laravel configured Mailer
        try {
            Mail::html($htmlBody, function ($message) use ($user, $subject, $senderEmail, $senderName) {
                $message->from($senderEmail, $senderName);
                $message->to($user->email);
                $message->subject($subject);
            });
        } catch (\Throwable $e) {
            Log::warning('Mail facade dispatch failed: ' . $e->getMessage());
        }

        // 2. Native PHP mail fallback
        try {
            $headers = [
                'MIME-Version: 1.0',
                'Content-type: text/html; charset=UTF-8',
                "From: {$senderName} <{$senderEmail}>",
                "Reply-To: {$senderEmail}",
                'X-Mailer: PHP/' . phpversion()
            ];
            @mail($user->email, $subject, $htmlBody, implode("\r\n", $headers));
        } catch (\Throwable $e) {
            Log::warning('Native mail fallback failed: ' . $e->getMessage());
        }
    }
}
