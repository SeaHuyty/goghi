import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, readAccessToken } from "../auth/tokens";
import { getUser } from "./users";
import type { User } from "../types";

export async function getCurrentUserId(): Promise<string> {
  const claims = readAccessToken((await cookies()).get(ACCESS_COOKIE)?.value);
  if (!claims) redirect("/login");
  return claims.userId;
}

export async function getCurrentUser(): Promise<User> {
  const user = await getUser(await getCurrentUserId());
  if (!user) redirect("/login");
  return user;
}
