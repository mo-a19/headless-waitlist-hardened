import db from "@/app/_db/db";
import { emailSchema } from "@/lib/email-address";
import { sendWaitlistEmail } from "@/lib/mailer";
import { checkSignup } from "@/lib/protect";
import { joinWaitlist } from "@/lib/waitlist";
import { NextResponse } from "next/server";

const REFUSED = {
  400: "This email address cannot be used.",
  403: "Request blocked.",
  429: "Too many attempts. Please try again in 10 minutes.",
};

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = emailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  try {
    const verdict = await checkSignup(req, parsed.data.email);
    if (!verdict.allowed) {
      return NextResponse.json(
        { message: REFUSED[verdict.status] },
        { status: verdict.status },
      );
    }

    await joinWaitlist(db, parsed.data.email, sendWaitlistEmail);
    // The same answer for new and known addresses, so nobody can use this
    // form to find out who has signed up.
    return NextResponse.json({ message: "Request processed successfully" });
  } catch (error) {
    console.error("Signup failed:", error);
    return NextResponse.json(
      { message: "We could not complete your signup. Please try again." },
      { status: 500 },
    );
  }
}
