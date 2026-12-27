import Link from "next/link";
import { Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/[0.07] bg-[#050608] py-14 text-sm text-zinc-400">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="space-y-4 md:col-span-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-500/10">
              <Sparkles className="h-4 w-4 text-amber-400" />
            </div>
            <span className="text-sm font-semibold tracking-[0.22em] text-white">
              VANTAGE
            </span>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-zinc-400">
            Don&apos;t just choose your seat. Experience your view before you
            book. Real-time 3D venue exploration and eye-level sightline
            previews for live concerts, theatre, and championship arenas.
          </p>
          <p className="text-[11px] text-zinc-500">
            Simulated 3D venue geometry for spatial preview demonstration. Local
            browser storage persistence active.
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Platform
          </h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/" className="transition hover:text-white">
                Explore Events
              </Link>
            </li>
            <li>
              <Link
                href="/events/ultimate-live-concert/book"
                className="transition hover:text-white"
              >
                3D Immersive Arena
              </Link>
            </li>
            <li>
              <Link href="/tickets" className="transition hover:text-white">
                My Digital Tickets
              </Link>
            </li>
            <li>
              <Link href="/admin" className="transition hover:text-white">
                Venue Admin Studio
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
            Featured Venues
          </h4>
          <ul className="space-y-2 text-xs text-zinc-400">
            <li>Immersive Arena — Los Angeles</li>
            <li>Zenith Dome — London</li>
            <li>Royal Lyric Theatre — New York</li>
            <li>Apex Indoor Stadium — Tokyo</li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-10 flex max-w-[1440px] flex-col items-center justify-between gap-4 border-t border-white/[0.06] px-4 pt-6 text-[11px] text-zinc-500 sm:flex-row sm:px-6 lg:px-8">
        <span>© 2026 VANTAGE Spatial Ticketing. All rights reserved.</span>
        <span>Built with Three.js · React Three Fiber · Next.js</span>
      </div>
    </footer>
  );
}
