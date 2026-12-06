import { SignJWT, jwtVerify } from "jose";

/** Name of the httpOnly cookie that holds the signed session. */
export const SESSION_COOKIE = "goghi_session";
/** Sessions last a week; logging in again starts a new week. */
export const SESSION_DAYS = 7;

export type SessionPayload = { userId: string };

function key(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters (see go-services/.env.example).");
  }
  return new TextEncoder().encode(secret);
}

/** Signs a session token (HS256). Only the user id goes in it: no email or other personal data. */
export function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(key());
}

/** Returns the session in a token, or null when it is missing, expired or tampered with. */
export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return typeof payload.userId === "string" ? { userId: payload.userId } : null;
  } catch {
    return null;
  }
}
