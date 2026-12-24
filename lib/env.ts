import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const production = process.env.NODE_ENV === "production";
const verification = process.env.EMAIL_VERIFICATION !== "false";
const optional = z.string().min(1).optional();

const env = createEnv({
  server: {
    NODE_ENV: z.enum(["development", "production", "test"]),
    DATABASE_URL: z.string().url(),
    ARCJET_KEY: optional,
    RESEND_API_KEY: production
      ? z.string().min(1, "RESEND_API_KEY is required in production")
      : optional,
    EMAIL_FROM: production
      ? z.string().email()
      : z.string().email().default("waitlist@example.com"),
    EMAIL_VERIFICATION: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
    JWT_SECRET: verification
      ? z.string().min(32, "JWT_SECRET must have at least 32 characters")
      : optional,
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.string().url(),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    ARCJET_KEY: process.env.ARCJET_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    EMAIL_VERIFICATION: process.env.EMAIL_VERIFICATION,
    JWT_SECRET: process.env.JWT_SECRET,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  emptyStringAsUndefined: true,
});

export default env;
