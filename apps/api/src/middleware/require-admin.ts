import type { AppBindings } from '@/env';
import db from '@/lib/db';
import { isAdminUser } from '@/lib/roles';
import {
  type AuthenticatedSession,
  requireSession,
} from '@/middleware/authenticate';
import { user } from '@trylinky/db/schema';
import { eq } from 'drizzle-orm';
import type { Context, MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';

/**
 * Site-admin gate. Uses the existing session (401 when absent) and the
 * existing User.role === 'admin' convention from better-auth's admin plugin
 * (see lib/roles.ts). The role is read from the database on each call rather
 * than trusted from the session, so revoking admin takes effect immediately.
 */
export async function requireAdmin(
  c: Context<AppBindings>
): Promise<AuthenticatedSession> {
  const session = requireSession(c);

  const [row] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  if (!isAdminUser(row)) {
    throw new HTTPException(403, { message: 'Forbidden' });
  }

  return session;
}

/** Middleware form of requireAdmin, so it runs before body validation. */
export const adminOnly: MiddlewareHandler<AppBindings> = async (c, next) => {
  await requireAdmin(c);
  await next();
};
