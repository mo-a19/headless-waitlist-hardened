import { emailTable } from "@/app/_db/email-schema";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

// biome-ignore lint/suspicious/noExplicitAny: accepts any PostgreSQL driver
type Database = PgDatabase<PgQueryResultHKT, any, any>;

export const RESEND_AFTER_MS = 10 * 60 * 1000;

/**
 * Saves the address and sends one message.
 *
 * The message is claimed in the database before it is sent, so two requests at
 * the same moment cannot send two. A failed send releases the claim, so the
 * visitor can simply try again.
 */
export async function joinWaitlist(
  db: Database,
  email: string,
  sendMessage: (email: string) => Promise<void>,
  now = new Date(),
) {
  await db.insert(emailTable).values({ email }).onConflictDoNothing();

  const claimed = await db
    .update(emailTable)
    .set({ emailSentAt: now, updatedAt: now })
    .where(
      and(
        eq(emailTable.email, email),
        isNull(emailTable.verifiedAt),
        or(
          isNull(emailTable.emailSentAt),
          lt(emailTable.emailSentAt, new Date(now.getTime() - RESEND_AFTER_MS)),
        ),
      ),
    )
    .returning({ id: emailTable.id });

  if (claimed.length === 0) return { sent: false };

  try {
    await sendMessage(email);
    return { sent: true };
  } catch (error) {
    await db
      .update(emailTable)
      .set({ emailSentAt: null })
      .where(and(eq(emailTable.email, email), eq(emailTable.emailSentAt, now)));
    throw error;
  }
}

/** Returns false when the address is not on the list. Safe to repeat. */
export async function confirmEmail(
  db: Database,
  email: string,
  now = new Date(),
) {
  await db
    .update(emailTable)
    .set({ verifiedAt: now, updatedAt: now })
    .where(and(eq(emailTable.email, email), isNull(emailTable.verifiedAt)));

  const found = await db
    .select({ id: emailTable.id })
    .from(emailTable)
    .where(eq(emailTable.email, email));
  return found.length > 0;
}
