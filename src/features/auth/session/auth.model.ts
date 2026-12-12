import { z } from "zod";
import type { ApiError } from "@/lib/http/result";

export type AuthMode = "login" | "register" | "forgot";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  firstName: string | null;
  lastName: string | null;
  roles: string[];
  phone: string | null;
  avatarMediaId: string | null;
}

const nullableOptionalString = z.union([z.string(), z.null()]).optional();

export const authUserSchema = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  roles: z.array(z.string()),
  displayName: nullableOptionalString,
  firstName: nullableOptionalString,
  lastName: nullableOptionalString,
  phone: nullableOptionalString,
  avatarMediaId: nullableOptionalString,
});

export function isAuthUser(data: unknown): data is AuthUser {
  return authUserSchema.safeParse(data).success;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  traceId?: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
  timestamp?: string;
}

export interface RegisterCredentials extends LoginCredentials {
  firstName: string;
  lastName: string;
}

export interface RegistrationChallenge {
  registrationId: string;
  expiresAt: string;
  resendAfterSeconds: number;
  message: string;
}

export const registrationChallengeSchema = z.object({
  registrationId: z.string().regex(/^[0-9a-f-]{36}$/i),
  expiresAt: z.string().refine((value) => Number.isFinite(Date.parse(value))),
  resendAfterSeconds: z.number().finite().min(0),
  message: z.string(),
});

export interface RegistrationIdentity {
  registrationId: string;
  email: string;
}

export interface PasswordResetChallenge {
  challengeId: string;
  expiresAt: string;
  resendAfterSeconds: number;
  message: string;
}

export const passwordResetChallengeSchema = z.object({
  challengeId: z.string().regex(/^[0-9a-f-]{36}$/i),
  expiresAt: z.string().refine((value) => Number.isFinite(Date.parse(value))),
  resendAfterSeconds: z.number().finite().min(0),
  message: z.string(),
});

export interface PasswordResetGrant {
  resetToken: string;
  expiresAt: string;
}

export const passwordResetGrantSchema = z.object({
  resetToken: z.string().regex(/^[0-9a-f]{64}$/),
  expiresAt: z.string().refine((value) => Number.isFinite(Date.parse(value))),
});

export type FormStatus = "idle" | "submitting" | "success" | "error";

export interface LoginFormState {
  values: LoginCredentials;
  errors: Partial<Record<keyof LoginCredentials, string>>;
  status: FormStatus;
  serverError: ApiError | null;
  cooldownSeconds: number;
}
