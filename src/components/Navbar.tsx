"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Ticket, SlidersHorizontal, Sparkles, Compass } from "lucide-react";
import { useBookingStore } from "@/store/useBookingStore";

export function Navbar({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const bookingsCount = useBookingStore(
    (s) => s.bookings.filter((b) => b.status === "confirmed").length
  );
  const selectedCount = useBookingStore((s) => s.selectedSeatIds.length);
  const activeEventId = useBookingStore((s) => s.activeEventId);

  const navLinks = [
    { href: "/", label: "Discover", icon: Compass },
    {
      href: "/events/ultimate-live-concert/book",
      label: "3D Arena Demo",
      icon: Box,
    },
    { href: "/tickets", label: "My Tickets", icon: Ticket, badge: bookingsCount },
    { href: "/admin", label: "Admin Studio", icon: SlidersHorizontal },
  ];

  return (
    <header
      className={`sticky top-0 z-40 w-full border-b border-white/[0.07] bg-[#06070a]/80 backdrop-blur-xl ${
        compact ? "h-14" : "h-16"
      }`}
    >
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-gradient-to-br from-amber-500/20 via-amber-500/5 to-transparent shadow-[0_0_24px_rgba(245,158,11,0.18)] transition group-hover:border-amber-400/60">
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-[0.22em] text-white">
              VANTAGE
            </span>
            <span className="hidden text-[10px] tracking-[0.14em] text-zinc-400 sm:block">
              SPATIAL TICKETING
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
                {item.badge ? (
                  <span className="ml-0.5 rounded-full bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {selectedCount > 0 && !pathname.endsWith("/book") && (
            <Link
              href={`/events/${activeEventId}/book`}
              className="hidden items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20 sm:flex"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
              <span>{selectedCount} Held</span>
            </Link>
          )}
          <Link
            href="/events/ultimate-live-concert/book"
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
          >
            <Box className="h-3.5 w-3.5" />
            <span>Launch 3D Venue</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
