const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center bg-stone-100 px-6 py-12 text-neutral-950">
      <section className="w-full max-w-3xl">
        <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-cyan-800">
          Contentual
        </p>
        <h1 className="max-w-xl text-5xl font-bold leading-none sm:text-7xl">
          Frontend and backend are ready to build.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-stone-600 sm:text-lg">
          This Next.js app is isolated in <code>web</code> and configured to
          talk to the NestJS API at <code>{apiUrl}</code>.
        </p>
        <a
          className="mt-6 inline-flex font-bold text-cyan-800 underline-offset-4 hover:underline"
          href={`${apiUrl}/health`}
        >
          Check API health
        </a>
      </section>
    </main>
  );
}
