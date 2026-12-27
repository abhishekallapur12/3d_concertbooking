"use client";

import Link from "next/link";
import { Box, Ticket } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { QrTicketCard } from "@/components/QrTicketCard";
import { useBookingStore } from "@/store/useBookingStore";

export default function MyTicketsPage() {
  const bookings = useBookingStore((s) => s.bookings);
  const hasHydrated = useBookingStore((s) => s.hasHydrated);

  return (
    <div className="min-h-screen bg-[#06070a] text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              Digital Wallet
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
              My Confirmed Tickets
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Stored locally in your browser. Present the QR pass at the arena
              gate or download as PNG.
            </p>
          </div>
          <Link
            href="/events/ultimate-live-concert/book"
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
          >
            <Box className="h-3.5 w-3.5" />
            <span>Book More Seats</span>
          </Link>
        </div>

        {!hasHydrated ? (
          <div className="rounded-3xl border border-white/10 bg-[#0c0e15] p-12 text-center text-sm text-zinc-400">
            Loading passes...
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0c0e15] p-14 text-center">
            <Ticket className="mx-auto h-10 w-10 text-zinc-500" />
            <h2 className="mt-4 text-lg font-semibold text-white">
              No Tickets Booked Yet
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400">
              Explore the 3D Immersive Arena, preview your stage sightline, and
              complete a demo booking to see your QR pass here.
            </p>
            <Link
              href="/events/ultimate-live-concert/book"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
            >
              <Box className="h-3.5 w-3.5" />
              <span>Launch 3D Arena Demo</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <QrTicketCard key={booking.id} booking={booking} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
