"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Box,
  Calendar,
  Compass,
  Eye,
  GitCompare,
  MapPin,
  Music,
  Search,
  Sparkles,
  Theater,
  Trophy,
  Tv,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroArenaPreview } from "@/components/HeroArenaPreview";
import { useBookingStore } from "@/store/useBookingStore";
import type { EventCategory } from "@/types";

const CATEGORIES: {
  id: "all" | EventCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "All Events", icon: Sparkles },
  { id: "concerts", label: "Concerts", icon: Music },
  { id: "sports", label: "Sports", icon: Trophy },
  { id: "theatre", label: "Theatre", icon: Theater },
  { id: "live", label: "Live Shows", icon: Tv },
];

export default function HomePage() {
  const events = useBookingStore((s) => s.events);
  const venues = useBookingStore((s) => s.venues);

  const [category, setCategory] = useState<"all" | EventCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (category !== "all" && ev.category !== category) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.artist.toLowerCase().includes(q) ||
        ev.venueName.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q)
      );
    });
  }, [events, category, searchQuery]);

  const flagshipEvent = events[0];

  return (
    <div className="min-h-screen bg-[#06070a] text-zinc-100">
      <Navbar />

      {/* ==================== CINEMATIC HERO ==================== */}
      <section className="relative overflow-hidden border-b border-white/[0.06] pt-14 pb-20 sm:pt-20 sm:pb-24">
        {/* Atmospheric Ambient Glow */}
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[960px] -translate-x-1/2 rounded-full bg-amber-500/[0.08] blur-[140px]" />
        <div className="pointer-events-none absolute top-24 right-0 h-[360px] w-[420px] rounded-full bg-cyan-500/[0.06] blur-[130px]" />

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.12fr_0.88fr] lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3.5 py-1.5 text-xs font-medium text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>Next-Generation 3D Spatial Ticketing</span>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              Don&apos;t Just Choose Your Seat.{" "}
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-cyan-300 bg-clip-text text-transparent">
                Experience Your View
              </span>{" "}
              Before You Book.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Leave flat 2D seating maps behind. Step inside realistic 3D
              arenas, inspect every tier, and preview the exact eye-level stage
              sightline from any seat before checkout.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                href={`/events/${flagshipEvent?.id ?? "ultimate-live-concert"}/book`}
                className="inline-flex items-center gap-2.5 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-[0_0_36px_rgba(255,255,255,0.2)] transition hover:bg-amber-300"
              >
                <Box className="h-4 w-4" />
                <span>Explore 3D Arena Now</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#events"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                <span>Browse Upcoming Events</span>
              </a>
            </div>

            <div className="grid max-w-lg grid-cols-3 gap-6 border-t border-white/[0.08] pt-6 text-xs">
              <div>
                <p className="font-mono text-xl font-bold text-white">1,000+</p>
                <p className="mt-0.5 text-zinc-400">Selectable 3D Seats</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-amber-300">
                  Eye-Level
                </p>
                <p className="mt-0.5 text-zinc-400">First-Person Camera</p>
              </div>
              <div>
                <p className="font-mono text-xl font-bold text-cyan-300">
                  Real-Time
                </p>
                <p className="mt-0.5 text-zinc-400">Angle &amp; Dist Telemetry</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="space-y-4"
          >
            <HeroArenaPreview />
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-3.5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-400">
                  Featured Demo Event
                </p>
                <p className="text-sm font-semibold text-white">
                  {flagshipEvent?.title ?? "THE ULTIMATE LIVE CONCERT"}
                </p>
              </div>
              <Link
                href={`/events/${flagshipEvent?.id ?? "ultimate-live-concert"}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
              >
                <span>Open Event</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== HOW 3D SEAT PREVIEW WORKS ==================== */}
      <section className="border-b border-white/[0.06] bg-[#08090e] py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              Spatial Precision
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              How the 3D Seat-Preview Experience Works
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Every seat is placed in true 3D arena coordinates with realistic
              stepped bowl risers, handrails, speaker stacks, and live LED
              stage sightlines.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Compass,
                title: "Explore the Full 3D Venue",
                desc: "Orbit, zoom, pan, or snap to top-down and section-focus presets across Floor, VIP, Premium, Standard, and Upper Balcony tiers.",
                accent: "text-amber-400 bg-amber-500/10 border-amber-400/25",
              },
              {
                step: "02",
                icon: Eye,
                title: "Preview Your Exact Eye-Level View",
                desc: "Click any seat and hit Preview Your View. Our camera transitions smoothly to seated eye height oriented toward the main stage with distance & angle metrics.",
                accent: "text-cyan-400 bg-cyan-500/10 border-cyan-400/25",
              },
              {
                step: "03",
                icon: GitCompare,
                title: "Compare & Book With Confidence",
                desc: "Switch directly between selected seats to compare viewing angles, stage visibility scores, and pricing before generating your QR digital pass.",
                accent:
                  "text-emerald-400 bg-emerald-500/10 border-emerald-400/25",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6 transition hover:border-white/15"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${item.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-zinc-500">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== UPCOMING EVENTS & CATEGORIES ==================== */}
      <section id="events" className="py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                Live Discovery
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Featured Upcoming Events
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search artist, venue, city..."
                  className="w-60 rounded-full border border-white/10 bg-[#0d1018] py-2 pr-4 pl-9 text-xs text-white placeholder-zinc-500 focus:border-amber-400/50 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition ${
                    active
                      ? "border-white bg-white text-zinc-950"
                      : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Event Grid */}
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((ev) => (
              <div
                key={ev.id}
                className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.09] bg-[#0c0e15] transition hover:border-white/20"
              >
                <div>
                  <div
                    className={`relative h-44 bg-gradient-to-br ${ev.bannerGradient} p-5`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full border border-white/15 bg-black/45 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                        {ev.category}
                      </span>
                      {ev.featured && (
                        <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-950">
                          3D Flagship
                        </span>
                      )}
                    </div>
                    <div className="absolute right-5 bottom-4 left-5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        {ev.artist}
                      </p>
                      <h3 className="mt-0.5 text-xl font-bold tracking-tight text-white">
                        {ev.title}
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-3 p-5">
                    <p className="line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {ev.description}
                    </p>
                    <div className="space-y-1.5 text-xs text-zinc-300">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                        <span>
                          {ev.venueName} · {ev.location}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                        <span>
                          {ev.date} · {ev.time}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.07] px-5 py-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                      From
                    </span>
                    <p className="font-mono text-base font-bold text-white">
                      ${ev.priceRange.min}{" "}
                      <span className="text-xs font-normal text-zinc-500">
                        – ${ev.priceRange.max}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/events/${ev.id}`}
                      className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
                    >
                      Details
                    </Link>
                    <Link
                      href={`/events/${ev.id}/book`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
                    >
                      <Box className="h-3.5 w-3.5" />
                      <span>3D Seats</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== POPULAR VENUES ==================== */}
      <section className="border-t border-white/[0.06] bg-[#08090e] py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-400">
                3D Mapped Architecture
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Popular Venues
              </h2>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {venues.map((v) => {
              const linkedEvent =
                events.find((e) => e.venueId === v.id) ?? flagshipEvent;
              return (
                <Link
                  key={v.id}
                  href={`/events/${linkedEvent?.id ?? "ultimate-live-concert"}/book`}
                  className="group rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-5 transition hover:border-white/20"
                >
                  <div
                    className={`mb-4 flex h-28 flex-col justify-between rounded-2xl bg-gradient-to-br ${v.imageGradient} p-4`}
                  >
                    <span className="self-start rounded-full bg-black/50 px-2.5 py-0.5 font-mono text-[10px] text-zinc-200">
                      {v.capacity.toLocaleString()} cap
                    </span>
                    <span className="text-xs font-semibold text-white/90">
                      {v.city}, {v.country}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white transition group-hover:text-amber-300">
                    {v.name}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-zinc-300">
                    {v.tagline}
                  </p>
                  <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
                    {v.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
