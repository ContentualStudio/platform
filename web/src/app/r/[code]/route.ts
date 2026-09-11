import { NextResponse } from "next/server";

const REFERRAL_COOKIE = "contentual_ref";

const CODE_PATTERN = /^[a-z0-9]{4,32}$/i;
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

/**
 * A referral link: `/r/<code>`.
 *
 * Remembers the code in a cookie and sends the visitor to sign-up. The code
 * is attributed to the account after sign-in (`ReferralCapture`), because
 * there is no user to attach it to yet, and the cookie is deliberately
 * readable by script so that component can clear it once it is used. The
 * value is a public referral code, not a secret.
 */
export function GET(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  return context.params.then(({ code }) => {
    const destination = new URL("/auth/signup", request.url);
    const response = NextResponse.redirect(destination);

    if (CODE_PATTERN.test(code)) {
      response.cookies.set({
        name: REFERRAL_COOKIE,
        value: code.toLowerCase(),
        maxAge: THIRTY_DAYS_SECONDS,
        path: "/",
        sameSite: "lax",
        secure: destination.protocol === "https:",
      });
    }

    return response;
  });
}
