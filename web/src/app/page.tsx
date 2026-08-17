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

      <div className="relative z-1 flex min-h-screen items-center px-6 md:px-50">
        <div className="max-w-190">
          <Image
            alt="Contentual.ai"
            className="mb-12 h-auto w-45"
            height={49}
            priority
            src="/brand/wordmark.png"
            width={468}
          />
          <h1 className="mb-8 max-w-180 text-4xl font-medium leading-normal tracking-tight text-immersive-fg md:text-5xl">
            Join a community of creators, better your content and challenge your
            creativity.
          </h1>
          <div className="flex gap-7">
            <Link
              className="flex h-13 w-35 items-center justify-center rounded-full bg-white font-bold text-immersive-bg transition-transform hover:scale-[1.02]"
              href="/auth/sign"
            >
              Log In
            </Link>
            <Link
              className="flex h-13 w-[145px] items-center justify-center rounded-full bg-white font-bold text-immersive-bg transition-transform hover:scale-[1.02]"
              href="/auth/signup"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
