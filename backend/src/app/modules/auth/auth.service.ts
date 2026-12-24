import { randomUUID } from "node:crypto";
import { and, or } from "@prisma/orm-postgres/orm-client";
import bcrypt from "bcrypt";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { UserRole, UserStatus } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { assertAuthEmailsAvailable, sendPasswordResetEmail, sendVerificationEmail } from "./auth.emails.js";
import {
  readEmailToken,
  readSession,
  sessionLifetimeSeconds,
  signEmailToken,
  signSession,
  verifyGoogleCredential,
} from "./auth.tokens.js";
import type { GoogleSignInInput, ResetPasswordInput, SignInInput, SignUpInput } from "./auth.validation.js";

export const passwordCost = 12;
// Give unknown accounts the same bcrypt cost as accounts with a password.
const dummyPasswordHash = "$2b$12$.....................................................";

const publicUserFields = [
  "id",
  "name",
  "email",
  "mobileNumber",
  "role",
  "status",
  "avatarUrl",
  "emailVerifiedAt",
] as const;

export type AuthUser = Pick<Models.public_User, (typeof publicUserFields)[number]>;

type SignedInSession = {
  user: AuthUser;
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
};

function findActiveUser(id: string): Promise<AuthUser | null> {
  return db.orm.public.User
    .where((user) => and(user.id.eq(id), user.status.eq(UserStatus.Active), user.deletedAt.isNull()))
    .select(...publicUserFields)
    .first();
}

function invalidCredentials() {
  return new AppError(StatusCodes.UNAUTHORIZED, "INVALID_CREDENTIALS", "The sign-in credentials are invalid.");
}

async function startSession(userId: string): Promise<SignedInSession> {
  const user = await findActiveUser(userId);
  if (!user) {
    throw invalidCredentials();
  }

  const sessionId = randomUUID();
  const now = new Date();
  const expiresAt = Math.floor(now.getTime() / 1000) + sessionLifetimeSeconds;
  const accessToken = await signSession(user.id, sessionId, expiresAt);

  await db.orm.public.AuthSession
    .where((session) => and(session.userId.eq(user.id), session.expiresAt.lte(now)))
    .deleteAll();
  await db.orm.public.AuthSession.create({
    id: sessionId,
    userId: user.id,
    expiresAt: new Date(expiresAt * 1000),
  });

  return { user, accessToken, tokenType: "Bearer", expiresIn: sessionLifetimeSeconds };
}

function sendInBackground(work: Promise<void>): void {
  void work.catch((error: unknown) => {
    console.error("Sending an account email failed:", error instanceof Error ? error.message : "UnknownError");
  });
}

async function emailVerificationLink(user: Pick<AuthUser, "id" | "email">): Promise<void> {
  await sendVerificationEmail(user.email, await signEmailToken("verifyEmail", user.id, user.email));
}

function invalidEmailToken() {
  return new AppError(StatusCodes.BAD_REQUEST, "INVALID_TOKEN", "This link is invalid or has expired. Ask for a new one.");
}

export async function signUp(input: SignUpInput): Promise<AuthUser> {
  const passwordHash = await bcrypt.hash(input.password, passwordCost);
  const user = await db.orm.public.User.select(...publicUserFields).create({
    name: input.name,
    email: input.email,
    mobileNumber: input.mobileNumber,
    passwordHash,
    role: UserRole.Player,
  });
  // The account exists either way. The user can ask for another email.
  sendInBackground(emailVerificationLink(user));
  return user;
}

export async function signIn(input: SignInInput): Promise<SignedInSession> {
  const user = await db.orm.public.User
    .where((account) => and(
      account.email.eq(input.email),
      account.status.eq(UserStatus.Active),
      account.deletedAt.isNull(),
    ))
    .select("id", "passwordHash")
    .first();

  const passwordHash = user?.passwordHash || null;
  const matches = await bcrypt.compare(input.password, passwordHash ?? dummyPasswordHash);
  if (!user || !passwordHash || !matches) {
    throw invalidCredentials();
  }

  return startSession(user.id);
}

type GoogleIdentity = Awaited<ReturnType<typeof verifyGoogleCredential>>;

// Finds nothing when the account is closed or belongs to another Google account.
function connectGoogle(user: Pick<AuthUser, "id" | "emailVerifiedAt">, identity: GoogleIdentity): Promise<AuthUser | null> {
  return db.orm.public.User
    .where((account) => and(
      account.id.eq(user.id),
      account.email.eq(identity.email),
      account.status.eq(UserStatus.Active),
      account.deletedAt.isNull(),
      or(account.googleSubject.isNull(), account.googleSubject.eq(identity.sub)),
    ))
    .select(...publicUserFields)
    .updateFirst({ googleSubject: identity.sub, emailVerifiedAt: user.emailVerifiedAt ?? new Date() });
}

export async function signInWithGoogle(input: GoogleSignInInput): Promise<SignedInSession> {
  const identity = await verifyGoogleCredential(input.credential);
  const linkedUser = await db.orm.public.User
    .where({ googleSubject: identity.sub })
    .select("id")
    .first();
  if (linkedUser) {
    return startSession(linkedUser.id);
  }

  const existingUser = await db.orm.public.User
    .where({ email: identity.email })
    .select("id", "emailVerifiedAt")
    .first();
  if (existingUser) {
    // Google is authoritative for Gmail and verified Google Workspace addresses. Any other address may have a new owner
    // since Google checked it, so there the user has to know the password as well.
    if (!identity.email.endsWith("@gmail.com") && !identity.hd) {
      throw new AppError(StatusCodes.CONFLICT, "GOOGLE_LINK_REQUIRED", "Sign in to your existing account and link Google.");
    }
    const user = await connectGoogle(existingUser, identity);
    if (!user) {
      throw invalidCredentials();
    }
    return startSession(user.id);
  }

  if (!input.mobileNumber) {
    throw new AppError(StatusCodes.BAD_REQUEST, "MOBILE_NUMBER_REQUIRED", "Mobile number is required to create an account.");
  }

  const user = await db.orm.public.User.select("id").create({
    name: identity.name ?? identity.email,
    email: identity.email,
    emailVerifiedAt: new Date(),
    mobileNumber: input.mobileNumber,
    googleSubject: identity.sub,
    role: UserRole.Player,
  });
  return startSession(user.id);
}

export async function linkGoogle(user: AuthUser, credential: string): Promise<AuthUser> {
  const identity = await verifyGoogleCredential(credential);
  if (identity.email !== user.email) {
    throw new AppError(StatusCodes.BAD_REQUEST, "GOOGLE_EMAIL_MISMATCH", "Use a Google account with the same email address.");
  }

  const linked = await connectGoogle(user, identity);
  if (!linked) {
    throw new AppError(StatusCodes.CONFLICT, "GOOGLE_LINK_CONFLICT", "This account cannot be linked to that Google account.");
  }
  return linked;
}

export async function getCurrentUser(authorization: string | undefined): Promise<AuthUser | null> {
  const claims = await readSession(authorization);
  if (!claims) {
    return null;
  }

  const session = await db.orm.public.AuthSession
    .where((row) => and(
      row.id.eq(claims.sessionId),
      row.userId.eq(claims.userId),
      row.expiresAt.gt(new Date()),
    ))
    .select("id")
    .first();
  return session ? findActiveUser(claims.userId) : null;
}

export async function signOut(authorization: string | undefined) {
  const claims = await readSession(authorization);
  if (claims) {
    await db.orm.public.AuthSession
      .where({ id: claims.sessionId, userId: claims.userId })
      .deleteAll();
  }
}

export async function resendVerificationEmail(user: AuthUser): Promise<void> {
  if (user.emailVerifiedAt) {
    throw new AppError(StatusCodes.CONFLICT, "EMAIL_ALREADY_VERIFIED", "Your email is already verified.");
  }
  assertAuthEmailsAvailable();
  try {
    await emailVerificationLink(user);
  } catch (error) {
    console.error("Sending an account email failed:", error instanceof Error ? error.message : "UnknownError");
    throw new AppError(StatusCodes.BAD_GATEWAY, "EMAIL_NOT_SENT", "The email could not be sent. Try again later.");
  }
}

export async function verifyEmail(token: string): Promise<void> {
  const claims = await readEmailToken("verifyEmail", token);
  const user = claims && await db.orm.public.User
    .where({ id: claims.userId, deletedAt: null })
    .select("id", "email", "emailVerifiedAt")
    .first();
  if (!user || !claims.isBoundTo(user.email)) {
    throw invalidEmailToken();
  }
  if (!user.emailVerifiedAt) {
    await db.orm.public.User
      .where({ id: user.id, email: user.email })
      .updateAll({ emailVerifiedAt: new Date() });
  }
}

// The response and its timing are the same whether or not the account exists.
export function requestPasswordReset(email: string): void {
  assertAuthEmailsAvailable();
  sendInBackground((async () => {
    const user = await db.orm.public.User
      .where({ email, status: UserStatus.Active, deletedAt: null })
      .select("id", "passwordHash")
      .first();
    if (user) {
      await sendPasswordResetEmail(email, await signEmailToken("resetPassword", user.id, user.passwordHash ?? ""));
    }
  })());
}

export async function resetPassword({ token, password }: ResetPasswordInput): Promise<void> {
  const claims = await readEmailToken("resetPassword", token);
  if (!claims) {
    throw invalidEmailToken();
  }
  const passwordHash = await bcrypt.hash(password, passwordCost);

  await db.transaction(async (tx) => {
    // The lock stops one link from being used twice at the same time.
    const user = await tx.orm.public.User
      .where({ id: claims.userId, status: UserStatus.Active, deletedAt: null })
      .select("id", "passwordHash", "emailVerifiedAt")
      .forNoKeyUpdate()
      .first();
    if (!user || !claims.isBoundTo(user.passwordHash ?? "")) {
      throw invalidEmailToken();
    }
    await tx.orm.public.User.where({ id: user.id }).updateAll({
      passwordHash,
      // Opening the emailed link also proves that the address is theirs.
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
    });
    await tx.orm.public.AuthSession.where({ userId: user.id }).deleteAll();
  });
}
