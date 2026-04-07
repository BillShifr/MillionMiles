import Navbar from "@/components/Navbar";

const CarDetailLoading = () => {
  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mb-4 h-4 w-32 animate-pulse rounded bg-[var(--accent)]" />

        <div className="overflow-hidden rounded-xl border border-[var(--card-border)] bg-[var(--card)] shadow-sm">
          <div className="aspect-[16/9] w-full animate-pulse bg-[var(--accent)]" />

          <div className="space-y-4 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="h-8 w-48 animate-pulse rounded bg-[var(--accent)] sm:h-9 sm:w-64" />
                <div className="h-4 w-40 animate-pulse rounded bg-[var(--accent)]" />
              </div>
              <div className="h-10 w-36 animate-pulse rounded bg-[var(--accent)]" />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-lg bg-[var(--accent)]"
                />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CarDetailLoading;
