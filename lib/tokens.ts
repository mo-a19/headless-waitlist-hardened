import jwt from "jsonwebtoken";

const PURPOSE = "waitlist-verification";
export const LINK_LIFETIME_SECONDS = 24 * 60 * 60;

export function createVerificationToken(
  email: string,
  secret: string,
  lifetimeSeconds = LINK_LIFETIME_SECONDS,
) {
  return jwt.sign({ email }, secret, {
    algorithm: "HS256",
    audience: PURPOSE,
    expiresIn: lifetimeSeconds,
  });
}

/** Returns the email address, or null when the link is wrong or too old. */
export function readVerificationToken(token: string, secret: string) {
  try {
    const payload = jwt.verify(token, secret, {
      algorithms: ["HS256"],
      audience: PURPOSE,
    });
    if (typeof payload === "string" || typeof payload.email !== "string") {
      return null;
    }
    return payload.email;
  } catch {
    return null;
  }
}
