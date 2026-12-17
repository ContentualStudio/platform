import Link from "next/link";

export function AuthLegalLinks() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-muted">
      <Link className="underline underline-offset-2 hover:text-foreground" href="/terms">
        Terms of Service
      </Link>
      <span>·</span>
      <Link className="underline underline-offset-2 hover:text-foreground" href="/privacy">
        Privacy Policy
      </Link>
    </div>
  );
}
