"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import {
  ArrowLeft,
  Box,
  Calendar,
  CheckCircle2,
  Eye,
  MapPin,
  Sparkles,
  Ticket,
  User,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useBookingStore } from "@/store/useBookingStore";

export default function EventDetailsPage() {
  const params = useParams<{ id: string }>();
  const eventId = params?.id ?? "ultimate-live-concert";

  const events = useBookingStore((s) => s.events);
  const getSeatsForEvent = useBookingStore((s) => s.getSeatsForEvent);
  const seatOverrides = useBookingStore((s) => s.seatOverrides);

  const event = useMemo(
    () => events.find((e) => e.id === eventId || e.slug === eventId),
    [events, eventId]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const seats = useMemo(
    () => (event ? getSeatsForEvent(event.id) : []),
    [event, getSeatsForEvent, seatOverrides]
  );

  const sectionStats = useMemo(() => {
    if (!event) return [];
    return event.sections.map((sec) => {
      const secSeats = seats.filter((s) => s.sectionId === sec.id);
      const available = secSeats.filter((s) => s.status === "available").length;
      return {
        ...sec,
        total: secSeats.length,
        available,
      };
    });
  }, [event, seats]);

  if (!event) {
    return (
      <div className="min-h-screen bg-[#06070a] text-zinc-100">
        <Navbar />
        <div className="mx-auto max-w-2xl px-6 py-28 text-center">
          <h1 className="text-2xl font-bold text-white">Event Not Found</h1>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-white px-5 py-2.5 text-xs font-bold text-zinc-950"
          >
            Return Home
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const totalAvailable = sectionStats.reduce((sum, s) => sum + s.available, 0);

  return (
    <div className="min-h-screen bg-[#06070a] text-zinc-100">
      <Navbar />

      {/* Event Banner Hero */}
      <section
        className={`relative overflow-hidden border-b border-white/[0.08] bg-gradient-to-br ${event.bannerGradient} py-14 sm:py-20`}
      >
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur-md transition hover:bg-black/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to All Events</span>
          </Link>

          <div className="mt-8 grid items-end gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  {event.category}
                </span>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] text-emerald-300">
                  {totalAvailable} Seats Available in 3D
                </span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {event.title}
              </h1>
              <p className="text-base font-medium text-zinc-200 sm:text-lg">
                {event.subtitle}
              </p>

              <div className="flex flex-wrap gap-5 pt-2 text-sm text-zinc-200">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-amber-400" />
                  <span>{event.artist}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-cyan-400" />
                  <span>
                    {event.venueName} · {event.location}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-violet-400" />
                  <span>
                    {event.date} at {event.time}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary 3D CTA Card */}
            <div className="rounded-3xl border border-white/15 bg-[#090b11]/85 p-6 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                    Ticket Price Range
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-white">
                    ${event.priceRange.min}{" "}
                    <span className="text-sm font-normal text-zinc-400">
                      – ${event.priceRange.max}
                    </span>
                  </p>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
                  <Eye className="h-6 w-6" />
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                Explore the complete 3D venue, click individual seats, and
                experience the first-person stage perspective before booking.
              </p>

              <Link
                href={`/events/${event.id}/book`}
                className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 px-6 py-4 text-sm font-bold text-zinc-950 shadow-[0_12px_36px_rgba(245,158,11,0.3)] transition hover:scale-[1.01]"
              >
                <Box className="h-4 w-4" />
                <span>Explore 3D Venue &amp; Select Seats</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Details & Section Breakdown */}
      <section className="py-16">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8">
          <div className="space-y-8">
            <div className="rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6 sm:p-8">
              <h2 className="text-lg font-semibold text-white">
                About This Production
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                {event.description}
              </p>

              <h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Venue &amp; 3D Preview Highlights
              </h3>
              <ul className="mt-3 space-y-2.5">
                {event.highlights.map((h, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs text-zinc-300"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6">
              <div className="flex items-center gap-2 text-amber-300">
                <Sparkles className="h-4 w-4" />
                <h3 className="text-sm font-semibold">
                  Why Preview in 3D First?
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                Instead of guessing what &ldquo;Section Premium Row PD&rdquo;
                looks like from a flat dot map, VANTAGE renders the actual stage,
                catwalk, IMAG screens, lighting trusses, and balcony railings
                from your exact seated eye height.
              </p>
            </div>
          </div>

          {/* Available Categories & Live Availability */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Seating Tiers &amp; Live Availability
              </h2>
              <span className="text-xs text-zinc-400">
                5 3D Tiers · Instant Preview
              </span>
            </div>

            <div className="space-y-3">
              {sectionStats.map((sec) => (
                <div
                  key={sec.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#0c0e15] p-5 transition hover:border-white/15 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: sec.color }}
                      />
                      <h3 className="text-sm font-semibold text-white">
                        {sec.name}
                      </h3>
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-zinc-400">
                        {sec.elevationLabel}
                      </span>
                    </div>
                    <p className="max-w-md text-xs text-zinc-400">
                      {sec.description}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-300">
                      {sec.available} / {sec.total} seats available
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <span className="font-mono text-xl font-bold text-white">
                      ${sec.price}
                    </span>
                    <Link
                      href={`/events/${event.id}/book`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white hover:text-zinc-950"
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      <span>Select in 3D</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
