import Image from "next/image";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className }: BrandLogoProps) {
  return (
    <span className={cn("relative inline-block size-12", className)}>
      <Image
        alt="Contentual"
        className="dark:hidden"
        fill
        priority
        sizes="48px"
        src="/brand/logo-light.png"
      />
      <Image
        alt="Contentual"
        className="hidden dark:block"
        fill
        priority
        sizes="48px"
        src="/brand/logo-dark.png"
      />
    </span>
  );
}
