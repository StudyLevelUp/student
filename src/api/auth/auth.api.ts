'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import type { MessageResponseDto } from '../core/common.dto';
import type {
  AuthResponseDto,
  ChangePasswordDto,
  DeleteAccountDto,
  ForgotPasswordDto,
  GoogleSignInDto,
  ResendSignupCodeDto,
  SignupStartedDto,
  StudentLoginDto,
  StudentRegisterDto,
  VerifySignupDto,
} from './auth.dto';
import type { LogoutApp, ResetPasswordInput } from './auth.types';

/** Registration, sign-in, passwords and the account (/api/v1/auth/*). */
export function createAuthApi(api: ApiClient) {
  return {
    /** S-AUTH-01, step 1: emails a 6-digit code; there is no account yet. */
    async register(body: StudentRegisterDto): Promise<SignupStartedDto> {
      return unwrap(await api.POST('/api/v1/auth/student/register', { body }));
    },

    async resendSignupCode(body: ResendSignupCodeDto): Promise<SignupStartedDto> {
      return unwrap(await api.POST('/api/v1/auth/student/register/resend', { body }));
    },

    /** S-AUTH-01, step 2: the right code makes the account and signs the student in. */
    async verifySignup(body: VerifySignupDto): Promise<AuthResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/student/register/verify', { body }));
    },

    /** Signs in with Google's ID token; the first time, this makes the account. */
    async signInWithGoogle(body: GoogleSignInDto): Promise<AuthResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/student/google', { body }));
    },

    /** S-AUTH-02: mobile number or email, and password. */
    async login(body: StudentLoginDto): Promise<AuthResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/student/login', { body }));
    },

    /** Ends this device's session (the refresh cookie of `app`). */
    async logout(app: LogoutApp): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/logout', { headers: { 'X-App': app }, body: {} }));
    },

    /** Ends the sessions on every device. */
    async logoutAll(): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/logout-all'));
    },

    async forgotPassword(body: ForgotPasswordDto): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/forgot-password', { body }));
    },

    async resetPassword(body: ResetPasswordInput): Promise<MessageResponseDto> {
      return unwrap(await api.POST('/api/v1/auth/reset-password', { body }));
    },

    async changePassword(body: ChangePasswordDto): Promise<MessageResponseDto> {
      return unwrap(await api.PATCH('/api/v1/auth/change-password', { body }));
    },

    async deleteAccount(body: DeleteAccountDto): Promise<MessageResponseDto> {
      return unwrap(await api.DELETE('/api/v1/auth/account', { body }));
    },
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;

/** The auth calls, bound to the signed-in session's client. */
export function useAuthApi(): AuthApi {
  const api = useApi();
  return useMemo(() => createAuthApi(api), [api]);
}
