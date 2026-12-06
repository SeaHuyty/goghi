import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, readAccessToken } from "../auth/tokens";
import { getUser } from "./users";
import type { User } from "../types";

/**
 * The logged-in user's id, read from the access token cookie (auth-service signs it; every Go
 * service verifies it again). proxy.ts refreshes it before it expires. No token: go to login.
 */
export const getCurrentUserId = cache(async (): Promise<string> => {
  const claims = readAccessToken((await cookies()).get(ACCESS_COOKIE)?.value);
  if (!claims) redirect("/login");
  return claims.userId;
});

/** The logged-in user. A token for a user that no longer exists is treated as logged out. */
export const getCurrentUser = cache(async (): Promise<User> => {
  const user = await getUser(await getCurrentUserId());
  if (!user) redirect("/logout");
  return user;
});
