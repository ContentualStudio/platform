const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 py-12 text-foreground">
      <section className="contentual-card w-full max-w-3xl p-8 shadow-raised sm:p-12">
        <p className="mb-3 text-xs font-semibold uppercase text-muted">
          Contentual
        </p>
        <h1 className="max-w-xl text-5xl font-extrabold leading-none sm:text-7xl">
          The Contentual design system is ready.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-muted sm:text-lg">
          Tailwind now has the exported workflow colors, typography, radius,
          shadows, controls, and dark theme tokens. The app is still configured
          to talk to the NestJS API at <code>{apiUrl}</code>.
        </p>
        <a
          className="contentual-button contentual-button-accent mt-8"
          href={`${apiUrl}/health`}
        >
          Check API health
        </a>
      </section>
    </main>
  );
}
