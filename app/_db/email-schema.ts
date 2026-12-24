import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const emailTable = pgTable("email", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),
  email: text("email").notNull().unique(),
  verifiedAt: timestamp("verified_at", { mode: "date", withTimezone: true }),
  /** When the last message was sent. Empty means none has been delivered yet. */
  emailSentAt: timestamp("email_sent_at", { mode: "date", withTimezone: true }),
  createdAt: timestamp("created_at", { mode: "date", withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type EMAIL = typeof emailTable.$inferSelect;
