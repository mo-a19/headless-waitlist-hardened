import { emailTable } from "@/app/_db/email-schema";
import { emailSchema } from "@/lib/email-address";
import { createRateLimiter } from "@/lib/rate-limit";
import { createVerificationToken, readVerificationToken } from "@/lib/tokens";
import { RESEND_AFTER_MS, confirmEmail, joinWaitlist } from "@/lib/waitlist";
import { PGlite } from "@electric-sql/pglite";
import { type PgliteDatabase, drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import jwt from "jsonwebtoken";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "a-test-secret-with-more-than-32-characters";
let db: PgliteDatabase;

beforeAll(async () => {
  db = drizzle(new PGlite());
  await migrate(db, { migrationsFolder: "./drizzle" });
}, 60_000);
beforeEach(async () => {
  await db.delete(emailTable);
});

describe("email addresses", () => {
  it("treats different capital letters as one address", () => {
    expect(emailSchema.parse({ email: " Sam@Example.COM " }).email).toBe(
      "sam@example.com",
    );
  });
  it.each([
    "",
    "sam",
    "sam@",
    "a@b",
    "sam..x@example.com",
    "sam+1@example.com",
  ])("refuses %s", (email) =>
    expect(emailSchema.safeParse({ email }).success).toBe(false),
  );
});

describe("confirmation links", () => {
  it("returns the address from a good link", () => {
    const token = createVerificationToken("sam@example.com", SECRET);
    expect(readVerificationToken(token, SECRET)).toBe("sam@example.com");
  });
  it("refuses an old link", () => {
    const token = createVerificationToken("sam@example.com", SECRET, -1);
    expect(readVerificationToken(token, SECRET)).toBeNull();
  });
  it("refuses a changed link and one signed with another secret", () => {
    const token = createVerificationToken("sam@example.com", `${SECRET}x`);
    expect(readVerificationToken(token, SECRET)).toBeNull();
    expect(readVerificationToken("", SECRET)).toBeNull();
  });
  it("refuses tokens made for something else", () => {
    const token = jwt.sign({ email: "sam@example.com" }, SECRET);
    expect(readVerificationToken(token, SECRET)).toBeNull();
  });
});

describe("joining", () => {
  it("saves once and sends once", async () => {
    const send = vi.fn(async () => {});
    await joinWaitlist(db, "sam@example.com", send);
    await joinWaitlist(db, "sam@example.com", send);
    expect(send).toHaveBeenCalledTimes(1);
    expect(await db.select().from(emailTable)).toHaveLength(1);
  });
  it("sends once when requests arrive together", async () => {
    const send = vi.fn(async () => {});
    await Promise.all(
      Array.from({ length: 5 }, () =>
        joinWaitlist(db, "sam@example.com", send),
      ),
    );
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("reports a failed email and lets the visitor try again", async () => {
    const broken = vi.fn(async () => {
      throw new Error("mail is down");
    });
    await expect(joinWaitlist(db, "sam@example.com", broken)).rejects.toThrow();
    const send = vi.fn(async () => {});
    expect(await joinWaitlist(db, "sam@example.com", send)).toEqual({
      sent: true,
    });
  });
  it("sends a new link after ten minutes, but not once confirmed", async () => {
    const send = vi.fn(async () => {});
    const start = new Date("2026-01-01T00:00:00Z");
    const later = new Date(start.getTime() + RESEND_AFTER_MS + 1);
    await joinWaitlist(db, "sam@example.com", send, start);
    await joinWaitlist(db, "sam@example.com", send, later);
    expect(send).toHaveBeenCalledTimes(2);
    await confirmEmail(db, "sam@example.com");
    const muchLater = new Date(later.getTime() + RESEND_AFTER_MS + 1);
    await joinWaitlist(db, "sam@example.com", send, muchLater);
    expect(send).toHaveBeenCalledTimes(2);
  });
  it("does not hide a database failure", async () => {
    const closed = new PGlite();
    await closed.close();
    await expect(
      joinWaitlist(drizzle(closed), "sam@example.com", async () => {}),
    ).rejects.toThrow();
  });
});

describe("confirming", () => {
  it("keeps the first date when the link is opened twice", async () => {
    await joinWaitlist(db, "sam@example.com", async () => {});
    const first = new Date("2026-01-01T00:00:00Z");
    expect(await confirmEmail(db, "sam@example.com", first)).toBe(true);
    expect(await confirmEmail(db, "sam@example.com")).toBe(true);
    const [row] = await db.select().from(emailTable);
    expect(row?.verifiedAt).toEqual(first);
  });
  it("says no for an address that is not on the list", async () => {
    expect(await confirmEmail(db, "nobody@example.com")).toBe(false);
  });
});

describe("rate limit", () => {
  it("stops after the limit and starts again later", () => {
    const allow = createRateLimiter(2, 1000);
    expect([allow("a", 0), allow("a", 1), allow("a", 2)]).toEqual([
      true,
      true,
      false,
    ]);
    expect(allow("b", 2)).toBe(true);
    expect(allow("a", 1001)).toBe(true);
  });
});
