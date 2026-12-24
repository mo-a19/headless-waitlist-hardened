import env from "@/lib/env";
import { createRateLimiter } from "@/lib/rate-limit";
import arcjet, { protectSignup, shield } from "@arcjet/next";

type Verdict = { allowed: true } | { allowed: false; status: 400 | 403 | 429 };

const localLimiter = createRateLimiter(5, 10 * 60 * 1000);

const aj = env.ARCJET_KEY
  ? arcjet({
      key: env.ARCJET_KEY,
      characteristics: ["ip.src"],
      rules: [
        shield({ mode: "LIVE" }),
        protectSignup({
          email: {
            mode: "LIVE",
            deny: ["DISPOSABLE", "INVALID", "NO_MX_RECORDS"],
          },
          bots: { mode: "LIVE", allow: [] },
          rateLimit: { mode: "LIVE", interval: "10m", max: 5 },
        }),
      ],
    })
  : null;

export async function checkSignup(
  req: Request,
  email: string,
): Promise<Verdict> {
  if (!aj) {
    // Behind a proxy the last entry is the one the proxy added itself.
    const ip = req.headers.get("x-forwarded-for")?.split(",").pop()?.trim();
    return localLimiter(ip || "unknown")
      ? { allowed: true }
      : { allowed: false, status: 429 };
  }

  const decision = await aj.protect(req, { email });
  if (!decision.isDenied()) return { allowed: true };
  if (decision.reason.isEmail()) return { allowed: false, status: 400 };
  if (decision.reason.isRateLimit()) return { allowed: false, status: 429 };
  return { allowed: false, status: 403 };
}
