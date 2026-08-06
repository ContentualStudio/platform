import Image from "next/image";
import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-black">
      <Image
        alt=""
        aria-hidden="true"
        className="object-cover"
        fill
        priority
        src="/brand/landing-background.png"
      />
      <div className="absolute inset-0 bg-black/45" />

      <div className="relative z-[1] flex min-h-screen items-center px-6 md:px-[200px]">
        <div className="max-w-[760px]">
          <Image
            alt="Contentual.ai"
            className="mb-12 h-auto w-[180px]"
            height={49}
            priority
            src="/brand/wordmark.png"
            width={468}
          />
          <h1 className="mb-8 max-w-[720px] text-[32px] font-medium leading-[1.25] tracking-[-0.02em] text-white md:text-[48px]">
            Join a community of creators, better your content and challenge
            your creativity.
          </h1>
          <div className="flex gap-7">
            <Link
              className="flex h-[52px] w-[140px] items-center justify-center rounded-full bg-white font-bold text-black transition-transform hover:scale-[1.02]"
              href="/auth/sign"
            >
              Log In
            </Link>
            <Link
              className="flex h-[52px] w-[145px] items-center justify-center rounded-full bg-white font-bold text-black transition-transform hover:scale-[1.02]"
              href="/auth/sign"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
