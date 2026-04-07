import Link from "next/link";

const Navbar = () => {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--card-border)] bg-[var(--card)]/80 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:px-6 lg:h-16 lg:flex-row lg:items-center lg:gap-3 lg:py-0 xl:gap-4">
        <div className="flex min-h-10 items-center justify-between gap-3 lg:contents">
          <Link href="/" className="shrink-0 text-lg font-bold lg:order-1 lg:text-xl">
            Million<span className="text-[var(--primary)]">Miles</span>
          </Link>
          <nav className="flex shrink-0 items-center gap-2 sm:gap-4 lg:order-3">
            <Link
              href="/cars"
              className="text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
            >
              Cars
            </Link>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="text-sm font-medium text-[var(--muted)] transition-colors hover:text-[var(--foreground)]"
              >
                Sign Out
              </button>
            </form>
          </nav>
        </div>
        <p className="max-w-full text-center text-xs leading-relaxed text-[var(--muted)] sm:text-sm lg:order-2 lg:min-w-0 lg:flex-1 lg:px-2 lg:text-xs xl:text-sm xl:leading-snug">
          Пользуясь случаем{" "}
          <a
            href="https://tatyankin-portfolio.ru/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--primary)] underline decoration-[var(--card-border)] underline-offset-2 transition-colors [overflow-wrap:anywhere] hover:text-[var(--primary-hover)] hover:decoration-[var(--primary)]"
          >
            https://tatyankin-portfolio.ru/
          </a>
        </p>
      </div>
    </header>
  );
};

export default Navbar;
