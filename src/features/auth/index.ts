// Session
export { AuthSessionProvider } from "./session/auth-session-provider";
export { RequireAuth } from "./session/require-auth";
export { useAuthSession } from "./session/use-auth-session";
export {
  fetchCsrfToken,
  login,
  getCurrentUser,
  logout,
  refreshSession,
} from "./session/session.api";
export {
  registerAccount,
  resendRegistrationOtp,
  verifyRegistrationOtp,
} from "./session/registration.api";
export {
  requestPasswordReset,
  verifyPasswordResetOtp,
  resetPassword,
} from "./session/password-reset.api";
export { getRoleHome, getSafeRedirectUrl } from "./session/redirect";

// Sign-in
export { AuthLayout } from "./sign-in/auth-layout";
export { LoginForm } from "./sign-in/login-form";
export { RegisterForm } from "./sign-in/register-form";
export { ForgotPasswordForm } from "./sign-in/forgot-password-form";
export { useLoginForm } from "./sign-in/use-login-form";

// Account
export { AccountActions, AccountMenu } from "./account/account-menu";
export { AccountSettings } from "./account/account-settings";

// Types
export type {
  AuthMode,
  AuthUser,
  FormStatus,
  LoginCredentials,
  LoginFormState,
  ProblemDetail,
  PasswordResetChallenge,
  PasswordResetGrant,
} from "./session/auth.model";
export type { ApiError, ApiResult } from "@/lib/http/result";
