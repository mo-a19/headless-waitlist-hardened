import db from "@/app/_db/db";
import env from "@/lib/env";
import { readVerificationToken } from "@/lib/tokens";
import { confirmEmail } from "@/lib/waitlist";
import { NextResponse } from "next/server";

const goTo = (result: "success" | "invalid" | "error") =>
  NextResponse.redirect(
    new URL(`/email-verified?result=${result}`, env.NEXT_PUBLIC_APP_URL),
  );

export const GET = async (req: Request) => {
  if (!env.EMAIL_VERIFICATION) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const token = new URL(req.url).searchParams.get("token") ?? "";
  const email = readVerificationToken(token, env.JWT_SECRET as string);
  if (!email) return goTo("invalid");

  try {
    return goTo((await confirmEmail(db, email)) ? "success" : "invalid");
  } catch (error) {
    console.error("Verification failed:", error);
    return goTo("error");
  }
};
