import Link from 'next/link';

export function EcosystemFooter() {
  return (
    <footer className="mt-24 border-t-2 border-ink bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <p className="text-xs font-medium text-ink">
          &copy; {new Date().getFullYear()} Lemon Music Group
        </p>

        <nav className="flex flex-wrap items-center gap-6 text-xs font-semibold text-ink">
          <a
            href="https://skopepact.com"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-pinkbg"
          >
            Skopepact
          </a>
          <span className="text-muted">V3ctR</span>
          <Link href="/dashboard" className="transition-colors hover:text-pinkbg">
            Dashboard
          </Link>
          <Link href="/terms" className="transition-colors hover:text-pinkbg">
            Terms
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-pinkbg">
            Privacy
          </Link>
          <Link href="/imprint" className="transition-colors hover:text-pinkbg">
            Imprint
          </Link>
        </nav>
      </div>
    </footer>
  );
}
