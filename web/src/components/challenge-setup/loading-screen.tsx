"use client";

interface LoadingScreenProps {
  name: string;
}

export function LoadingScreen({ name }: LoadingScreenProps) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[600px] flex-col items-center justify-center gap-8 px-6 text-center">
      <h2 className="text-2xl font-bold leading-snug text-foreground md:text-[28px]">
        Thanks for completing our assessment, {name}!
      </h2>
      <p className="text-base text-muted-foreground">
        We are compiling, analyzing and customizing a plan for you!
      </p>
      <div
        aria-label="Loading"
        className="size-12 animate-spin rounded-full border-4 border-border border-t-accent"
        role="status"
      />
    </div>
  );
}
