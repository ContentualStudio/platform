import { Download, FileText } from "lucide-react";
import { safeContentUrl } from "@/lib/studio-lesson";
import type { Programme } from "@/schemas/challenge-setup.schema";

/** Programme-level downloads (e.g. a setup checklist used before Task 1). */
export function ProgrammeResources({
  resources,
}: {
  resources: Programme["resources"];
}) {
  const items = (resources ?? []).flatMap((resource) => {
    const url = safeContentUrl(resource.url);
    return url ? [{ title: resource.title, url }] : [];
  });

  if (items.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item.url}>
          <a
            className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-accent"
            href={item.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            <FileText aria-hidden className="size-4.5 shrink-0 text-accent" />
            <span className="min-w-0 flex-1 truncate">{item.title}</span>
            <Download aria-hidden className="size-4 shrink-0 text-muted" />
          </a>
        </li>
      ))}
    </ul>
  );
}
