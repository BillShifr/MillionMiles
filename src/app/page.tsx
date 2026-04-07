import Link from "next/link";

const HomePage = () => {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <div className="text-center">
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl">
          Million<span className="text-[var(--primary)]">Miles</span>
        </h1>
        <p className="mt-4 text-lg text-[var(--muted)]">Testovoe Tatyankin</p>
      </div>
      <div className="flex gap-4">
        <Link
          href="/cars"
          className="rounded-lg bg-[var(--primary)] px-6 py-3 font-medium text-white transition-colors hover:bg-[var(--primary-hover)]"
        >
          Browse Cars
        </Link>
        <Link
          href="/login"
          className="rounded-lg border border-[var(--card-border)] px-6 py-3 font-medium transition-colors hover:bg-[var(--accent)]"
        >
          Sign In
        </Link>
      </div>
    </main>
  );
};

export default HomePage;
