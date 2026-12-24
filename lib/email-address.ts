import { z } from "zod";

/** Trims and lowercases, so Sam@Example.com and sam@example.com are one signup. */
export const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(5, "Please enter a valid email address")
    .max(254, "This email address is too long")
    .email("Please enter a valid email address")
    .refine((value) => !value.split("@")[0]?.includes("+"), {
      message: "Please use an address without a + sign",
    }),
});
