import { SimpleAckEmail, emailVerificationTemplate } from "@/lib/emails";
import env from "@/lib/env";
import { seo } from "@/lib/seo";
import { createVerificationToken } from "@/lib/tokens";
import { Resend } from "resend";

export async function sendWaitlistEmail(email: string) {
  let html = SimpleAckEmail;
  let link: string | undefined;

  if (env.EMAIL_VERIFICATION) {
    const token = createVerificationToken(email, env.JWT_SECRET as string);
    link = new URL(
      `/api/verify-email?token=${encodeURIComponent(token)}`,
      env.NEXT_PUBLIC_APP_URL,
    ).toString();
    html = emailVerificationTemplate({ link });
  }

  if (!env.RESEND_API_KEY) {
    // lib/env.ts refuses to start in production without a key.
    console.info(`[email not sent: no RESEND_API_KEY] ${link ?? "Welcome"}`);
    return;
  }

  const { error } = await new Resend(env.RESEND_API_KEY).emails.send({
    from: `${seo.name} <${env.EMAIL_FROM}>`,
    to: email,
    subject: "You're on the waitlist!",
    html,
  });
  // Resend reports failures in the result; it does not throw them.
  if (error) throw new Error(`Email was not sent: ${error.name}`);
}
