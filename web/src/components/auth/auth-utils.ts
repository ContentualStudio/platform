export const resendWindowSeconds = 120;

export function maskEmail(email: string) {
  const [name, domain] = email.split("@");

  if (!name || !domain) {
    return "—";
  }

  if (name.length <= 2) {
    return `${name[0] ?? ""}***@${domain}`;
  }

  return `${name[0]}***${name[name.length - 1]}@${domain}`;
}

export function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export function getAuthErrorMessage(error: unknown, fallback: string) {
  if (!(error instanceof Error)) {
    return fallback;
  }

  switch (error.message) {
    case "INVALID_EMAIL":
      return "Please enter a valid email address.";
    case "INVALID_CODE":
      return "Invalid code. Please try again.";
    case "CODE_EXPIRED":
      return "That code has expired. Request a new code to continue.";
    case "TOO_MANY_ATTEMPTS":
      return "Too many attempts. Request a new code to continue.";
    case "RATE_LIMITED":
      return "Too many requests. Please try again shortly.";
    case "SEND_FAILED":
      return "We could not send a code. Please try again.";
    default:
      return error.message || fallback;
  }
}

export function getGoogleAuthErrorMessage(error?: string | string[]) {
  const code = Array.isArray(error) ? error[0] : error;

  switch (code) {
    case "google_config":
      return "Google sign-in is not configured yet. Please use email for now.";
    case "google":
    case "access_denied":
    case "oauth":
      return "Google sign-in was cancelled or failed. Please try again.";
    default:
      return undefined;
  }
}
