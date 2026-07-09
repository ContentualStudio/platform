import Image from "next/image";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  className?: string;
  image?: string | null;
  name: string;
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return initials || "C";
}

export function UserAvatar({ className, image, name }: UserAvatarProps) {
  const initials = initialsFromName(name);

  return (
    <div
      aria-label={`${name} profile`}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-foreground text-lg font-bold text-background",
        className,
      )}
      title={name}
    >
      {image ? (
        <Image
          alt=""
          className="size-full object-cover"
          height={44}
          referrerPolicy="no-referrer"
          src={image}
          unoptimized
          width={44}
        />
      ) : (
        initials
      )}
    </div>
  );
}
