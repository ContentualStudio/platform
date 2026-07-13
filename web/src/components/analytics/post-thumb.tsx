import { ImageIcon } from "lucide-react";

export function PostThumb() {
  return (
    <div className="flex size-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-control md:size-12">
      <ImageIcon aria-hidden className="size-5 text-muted opacity-60" />
    </div>
  );
}
