import { createHmac } from "node:crypto";
import { createRemoteJWKSet, errors, jwtVerify, SignJWT } from "jose";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../../errors/AppError.js";
import { emailSchema } from "./auth.validation.js";

const issuer = "alpha-sports";
const audience = "alpha-sports-api";
// Signing out, a new password, or a suspension ends a session sooner.
export const sessionLifetimeSeconds = 7 * 24 * 60 * 60;

const sessionClaims = z.object({
  sub: z.uuid(),
  jti: z.uuid(),
});

const googleClaims = z.object({
  sub: z.string().min(1).max(255),
  email: emailSchema,
  email_verified: z.literal(true),
  azp: z.string().optional(),
  name: z.string().trim().min(1).max(255).optional().catch(undefined),
  hd: z.string().min(1).optional(),
});

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

function jwtKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new AppError(StatusCodes.SERVICE_UNAVAILABLE, "AUTH_UNAVAILABLE", "Authentication is unavailable.");
  }

  return Buffer.from(secret, "utf8");
}

export function signSession(userId: string, sessionId: string, expiresAt: number) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(userId)
    .setJti(sessionId)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(jwtKey());
}

export async function readSession(authorization: string | undefined) {
  const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token || token.length > 4096) {
    return null;
  }

  const key = jwtKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      typ: "JWT",
      issuer,
      audience,
      requiredClaims: ["sub", "jti", "iat", "exp"],
    });
    const claims = sessionClaims.safeParse(payload);
    return claims.success ? { userId: claims.data.sub, sessionId: claims.data.jti } : null;
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return null;
    }
    throw error;
  }
}

// Email links carry signed tokens. Each token is bound to a value on the account, such as the
// current password hash, and stops working when that value changes.
const emailTokens = {
  verifyEmail: { audience: "alpha-sports-verify-email", lifetimeSeconds: 24 * 60 * 60 },
  resetPassword: { audience: "alpha-sports-reset-password", lifetimeSeconds: 30 * 60 },
};
type EmailTokenPurpose = keyof typeof emailTokens;

const emailTokenClaims = z.object({ sub: z.uuid(), binding: z.string() });

function getBinding(purpose: EmailTokenPurpose, value: string): string {
  return createHmac("sha256", jwtKey()).update(`${purpose}:${value}`).digest("base64url");
}

export function signEmailToken(purpose: EmailTokenPurpose, userId: string, boundTo: string): Promise<string> {
  const { audience, lifetimeSeconds } = emailTokens[purpose];
  return new SignJWT({ binding: getBinding(purpose, boundTo) })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + lifetimeSeconds)
    .sign(jwtKey());
}

export async function readEmailToken(purpose: EmailTokenPurpose, token: string) {
  const key = jwtKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      typ: "JWT",
      issuer,
      audience: emailTokens[purpose].audience,
      requiredClaims: ["sub", "iat", "exp"],
    });
    const claims = emailTokenClaims.safeParse(payload);
    if (!claims.success) {
      return null;
    }
    const { sub, binding } = claims.data;
    return { userId: sub, isBoundTo: (value: string) => binding === getBinding(purpose, value) };
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return null;
    }
    throw error;
  }
}

export async function verifyGoogleCredential(credential: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new AppError(StatusCodes.SERVICE_UNAVAILABLE, "GOOGLE_UNAVAILABLE", "Google sign-in is unavailable.");
  }

  try {
    const { payload } = await jwtVerify(credential, googleKeys, {
      algorithms: ["RS256"],
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: clientId,
      requiredClaims: ["sub", "exp", "iat"],
    });
    const identity = googleClaims.safeParse(payload);
    if (!identity.success || (identity.data.azp && identity.data.azp !== clientId)) {
      throw new AppError(StatusCodes.UNAUTHORIZED, "INVALID_GOOGLE_CREDENTIAL", "The Google credential is invalid.");
    }
    return identity.data;
  } catch (error) {
    if (error instanceof errors.JWKSTimeout || error instanceof TypeError) {
      throw new AppError(StatusCodes.SERVICE_UNAVAILABLE, "GOOGLE_UNAVAILABLE", "Google sign-in is temporarily unavailable.");
    }
    if (error instanceof errors.JOSEError) {
      throw new AppError(StatusCodes.UNAUTHORIZED, "INVALID_GOOGLE_CREDENTIAL", "The Google credential is invalid.");
    }
    throw error;
  }
}
