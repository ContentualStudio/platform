import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./legal.module.css";

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <Link className="font-semibold underline underline-offset-4" href="/">
          Contentual Studio
        </Link>
        <div className={styles.document}>{children}</div>
        <nav aria-label="Legal" className="mt-12 flex flex-wrap gap-x-5 gap-y-3 border-t border-border pt-5 text-sm">
          <Link className="underline underline-offset-4" href="/privacy">Privacy Policy</Link>
          <Link className="underline underline-offset-4" href="/terms">Terms of Service</Link>
          <Link className="underline underline-offset-4" href="/delete-your-data">Delete your data</Link>
        </nav>
      </div>
    </main>
  );
}
