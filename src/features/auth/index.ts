// Session
export { AuthSessionProvider } from "./session/components/auth-session-provider";
export { RequireAuth } from "./session/components/require-auth";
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
export { getRoleHome, getSafeRedirectUrl } from "./session/model/redirect";

// Sign-in
export { AuthLayout } from "./shared/auth-layout";
export { LoginForm } from "./login/login-form";
export { RegisterForm } from "./register/register-form";
export { ForgotPasswordForm } from "./forgot-password/forgot-password-form";
export { useLoginForm } from "./login/use-login-form";

// Account
export { AccountActions, AccountMenu } from "./account/menu/account-menu";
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
} from "./session/model/auth.model";
export type { ApiError, ApiResult } from "@/lib/http/result";
