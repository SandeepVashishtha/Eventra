import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  FolderGit2,
  House,
  Plus,
  Trophy,
} from "lucide-react";

export const metadata = {
  title: "Page Not Found | Eventra",
  description: "The page you are looking for does not exist or has been moved.",
};

const ISSUES_URL = "https://github.com/SandeepVashishtha/Eventra/issues";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950";

const destinations = [
  {
    href: "/events",
    label: "Events",
    description: "Workshops, meetups and conferences for developers.",
    Icon: CalendarDays,
  },
  {
    href: "/hackathons",
    label: "Hackathons",
    description: "Find a challenge, build a team and ship something.",
    Icon: Trophy,
  },
  {
    href: "/projects",
    label: "Projects",
    description: "Browse open-source work from builders around the world.",
    Icon: FolderGit2,
  },
  {
    href: "/submit-project",
    label: "Submit a listing",
    description: "Share an event, hackathon or project with the community.",
    Icon: Plus,
  },
];

export default function NotFound() {
  return (
    <main
      aria-labelledby="not-found-title"
      className="bg-[#fafafa] text-neutral-900 font-sans"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="max-w-3xl space-y-6 sm:space-y-8">
          <p className="inline-flex items-center gap-2 text-xs font-mono text-neutral-600 uppercase tracking-widest">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-neutral-900" />
            <span>Error 404 · Page not found</span>
          </p>

          <p
            aria-hidden="true"
            className="text-7xl sm:text-8xl lg:text-9xl font-medium tracking-tighter text-neutral-200 leading-none select-none"
          >
            404
          </p>

          <h1
            id="not-found-title"
            className="text-3xl sm:text-5xl font-medium tracking-tight text-neutral-950 leading-[1.12]"
          >
            We couldn&apos;t find that page.
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-2xl">
            The link may be broken, or the page may have been moved or removed.
            Check the address for typos, or head somewhere useful below.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              href="/"
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-medium bg-neutral-900 text-white hover:bg-neutral-800 transition-colors ${focusRing}`}
            >
              <House aria-hidden="true" className="w-4 h-4" />
              <span>Back to home</span>
            </Link>
            <Link
              href="/events"
              className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:border-neutral-400 hover:bg-neutral-50 transition-colors ${focusRing}`}
            >
              <span>Browse events</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <nav aria-labelledby="not-found-links" className="mt-16 sm:mt-20 pt-8 border-t border-neutral-200/80">
          <h2
            id="not-found-links"
            className="text-xs font-mono uppercase tracking-wider text-neutral-600"
          >
            Popular destinations
          </h2>

          <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {destinations.map(({ href, label, description, Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={`group h-full flex flex-col gap-3 p-5 rounded-xl border border-neutral-200 bg-white hover:border-neutral-400 transition-colors ${focusRing}`}
                >
                  <span className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-lg bg-neutral-100 text-neutral-900 flex items-center justify-center">
                      <Icon aria-hidden="true" className="w-4 h-4" />
                    </span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="w-4 h-4 text-neutral-400 group-hover:text-neutral-900 transition-colors"
                    />
                  </span>
                  <span className="text-sm font-semibold text-neutral-950">{label}</span>
                  <span className="text-sm text-neutral-600 leading-relaxed">{description}</span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="mt-8 text-sm text-neutral-600">
            Followed a broken link on Eventra?{" "}
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`font-medium text-neutral-950 underline underline-offset-4 hover:text-neutral-700 rounded-sm ${focusRing}`}
            >
              Let us know on GitHub
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            .
          </p>
        </nav>
      </div>
    </main>
  );
}
