// Session management (owner: Agent C). Server-only: reads cookies and the DB.
import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { ROLE, SESSION_COOKIE, SESSION_TTL_DAYS } from "@/lib/constants";
import type { SessionUser } from "@/lib/types";
import { safeNextPath } from "./validation";

const TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

/** Create a DB session for the user and set the session cookie. Server Actions / Route Handlers only. */
export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_MS);
  // Lazy cleanup of expired sessions.
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.session.create({ data: { id: token, userId, expiresAt } });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Delete the current session (DB row + cookie). Server Actions / Route Handlers only. */
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: token } });
  store.delete(SESSION_COOKIE);
}

/** Current logged-in user from the session cookie, or null. Server-only. Memoized per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 128) return null;
  const session = await db.session.findUnique({
    where: { id: token },
    select: {
      expiresAt: true,
      user: { select: { id: true, email: true, name: true, role: true } },
    },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    // Expired: remove lazily. (Cookies can't be modified during render; the stale cookie is harmless.)
    await db.session.deleteMany({ where: { id: token } });
    return null;
  }
  return session.user;
});

/** Like getCurrentUser but redirects to /login when signed out. `nextPath` is where to come back to. */
export async function requireUser(nextPath?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const next = safeNextPath(nextPath, "");
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }
  return user;
}

/** Like requireUser but 404s (notFound()) for non-admins (including signed-out visitors). */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== ROLE.ADMIN) notFound();
  return user;
}
