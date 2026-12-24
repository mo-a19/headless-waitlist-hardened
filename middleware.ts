import arcjet, { createMiddleware, detectBot } from "@arcjet/next";
import { NextResponse } from "next/server";
import env from "./lib/env";

export const config = {
  // The signup route runs its own bot check. Mail programs open the
  // confirmation link to scan it, so that route must not block bots.
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};

export default env.ARCJET_KEY
  ? createMiddleware(
      arcjet({
        key: env.ARCJET_KEY,
        rules: [
          detectBot({
            mode: "LIVE",
            allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:PREVIEW"],
          }),
        ],
      }),
    )
  : () => NextResponse.next();
