import {
  LoginSchema,
  RegisterSchema,
  RequestPasswordResetSchema,
  ResetPasswordSchema,
  UpdateProfileSchema,
  UserSchema,
  VerificationSchema,
  VerifyCodeSchema,
} from "@car-rentals/contracts";
import type { SessionGateway } from "@car-rentals/core";
import { z } from "zod";
import { requireUser, type Backend, type RequestContext } from "../backend";
import type { PendingVerification } from "../database";
import { fail } from "../errors";
import { nextId } from "../lifecycle";

/**
 * Works for every sample account. The mock never saves a password, so this is the only one it knows.
 * A real backend must limit wrong attempts and send random codes.
 */
export const SAMPLE_LOGIN = { email: "priya@example.com", password: "Demo@1234", code: "123456" } as const;

const CODE_LIFETIME_MS = 10 * 60_000;
const nothing = { schema: z.undefined(), value: undefined };
const Done = z.undefined();

const sameEmail = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function startVerification({ db, now }: RequestContext, email: string, newUser?: PendingVerification["newUser"]) {
  const id = nextId(db, "verification");
  db.verifications.push({ id, email, expiresAt: new Date(now.getTime() + CODE_LIFETIME_MS).toISOString(), newUser });
  return { verificationId: id };
}

/** A wrong, used or expired code all look the same. */
function redeemCode({ db, now }: RequestContext, id: string, code: string): PendingVerification {
  const verification = db.verifications.find((v) => v.id === id);
  if (!verification || code !== SAMPLE_LOGIN.code || Date.parse(verification.expiresAt) <= now.getTime()) {
    return fail("INVALID_CODE", "The code is wrong or has expired");
  }
  db.verifications = db.verifications.filter((v) => v.id !== id);
  return verification;
}

export function createSessionGateway(backend: Backend): SessionGateway {
  return {
    getCurrentUser: () => backend.request(nothing, UserSchema.nullable(), (_, { user }) => user),

    login: (input) =>
      backend.request({ schema: LoginSchema, value: input }, UserSchema, ({ email, password }, { db }) => {
        const user = db.users.find((u) => sameEmail(u.email, email));
        if (!user || password !== SAMPLE_LOGIN.password) return fail("INVALID_CREDENTIALS", "Wrong email or password");
        db.settings.userId = user.id;
        return user;
      }),

    updateProfile: (input) =>
      backend.request({ schema: UpdateProfileSchema, value: input }, UserSchema, (changes, ctx) => {
        const user = { ...requireUser(ctx), ...changes };
        ctx.db.users = ctx.db.users.map((u) => (u.id === user.id ? user : u));
        return user;
      }),

    logout: () =>
      backend.request(nothing, Done, (_, { db }) => {
        db.settings.userId = null;
      }),

    register: (input) =>
      backend.request({ schema: RegisterSchema, value: input }, VerificationSchema, ({ name, email, phone }, ctx) => {
        if (ctx.db.users.some((u) => sameEmail(u.email, email))) fail("ACCOUNT_EXISTS", "This email is already used");
        return startVerification(ctx, email, { name, phone });
      }),

    verifyRegistration: (input) =>
      backend.request({ schema: VerifyCodeSchema, value: input }, UserSchema, ({ verificationId, code }, ctx) => {
        const { db } = ctx;
        const { email, newUser } = redeemCode(ctx, verificationId, code);
        if (!newUser) return fail("INVALID_CODE", "This code is not for a new account");
        if (db.users.some((u) => sameEmail(u.email, email))) fail("ACCOUNT_EXISTS", "This email is already used");
        const user = { ...newUser, id: nextId(db, "user"), email, role: "CUSTOMER" as const, licenceState: "DRAFT" as const };
        db.users.push(user);
        db.settings.userId = user.id;
        return user;
      }),

    // Says nothing about whether the account exists.
    requestPasswordReset: (input) =>
      backend.request({ schema: RequestPasswordResetSchema, value: input }, VerificationSchema, ({ email }, ctx) =>
        startVerification(ctx, email),
      ),

    resetPassword: (input) =>
      backend.request({ schema: ResetPasswordSchema, value: input }, Done, ({ verificationId, code }, ctx) => {
        redeemCode(ctx, verificationId, code);
      }),

    resendCode: (verificationId) =>
      backend.request({ schema: VerificationSchema, value: { verificationId } }, VerificationSchema, (input, { db, now }) => {
        const verification = db.verifications.find((v) => v.id === input.verificationId) ?? fail("NOT_FOUND", "Nothing to verify");
        verification.expiresAt = new Date(now.getTime() + CODE_LIFETIME_MS).toISOString();
        return input;
      }),
  };
}
