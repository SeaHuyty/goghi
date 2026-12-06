import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession } from "../auth/session";
import { getUser } from "./users";
import type { User } from "../types";

/** The logged-in user's id, from the signed session cookie. Without a session, go to the login page. */
export const getCurrentUserId = cache(async (): Promise<string> => {
  const session = await getSession();
  if (!session) redirect("/login");
  return session.userId;
});

/** The logged-in user. A session for a user that no longer exists is treated as logged out. */
export const getCurrentUser = cache(async (): Promise<User> => {
  const user = await getUser(await getCurrentUserId());
  if (!user) redirect("/logout");
  return user;
});
