"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BarChart3,
  Box,
  CalendarPlus,
  DollarSign,
  RefreshCw,
  Sliders,
  Ticket,
  Users,
  XCircle,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useBookingStore } from "@/store/useBookingStore";
import type { EventCategory, Seat } from "@/types";
import { CATEGORY_COLORS } from "@/lib/venueGenerator";

export default function AdminStudioPage() {
  const events = useBookingStore((s) => s.events);
  const venues = useBookingStore((s) => s.venues);
  const bookings = useBookingStore((s) => s.bookings);
  const seatOverrides = useBookingStore((s) => s.seatOverrides);
  const getSeatsForEvent = useBookingStore((s) => s.getSeatsForEvent);

  const updateSectionPrice = useBookingStore((s) => s.updateSectionPrice);
  const setSeatStatusAdmin = useBookingStore((s) => s.setSeatStatusAdmin);
  const createEvent = useBookingStore((s) => s.createEvent);
  const cancelBookingAdmin = useBookingStore((s) => s.cancelBookingAdmin);
  const resetDemoData = useBookingStore((s) => s.resetDemoData);

  const [selectedEventId, setSelectedEventId] = useState<string>(
    events[0]?.id ?? "ultimate-live-concert"
  );
  const [sectionFilter, setSectionFilter] = useState<string>("vip");
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create Event Form State
  const [newTitle, setNewTitle] = useState("");
  const [newArtist, setNewArtist] = useState("");
  const [newCategory, setNewCategory] = useState<EventCategory>("concerts");
  const [newVenueId, setNewVenueId] = useState(venues[0]?.id ?? "immersive-arena");
  const [newDate, setNewDate] = useState("Saturday, Feb 20, 2027");
  const [newTime, setNewTime] = useState("8:00 PM PST");

  const activeEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? events[0],
    [events, selectedEventId]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const seats = useMemo(
    () => (activeEvent ? getSeatsForEvent(activeEvent.id) : []),
    [activeEvent, getSeatsForEvent, seatOverrides]
  );

  const analytics = useMemo(() => {
    const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
    const userRevenue = confirmedBookings.reduce((sum, b) => sum + b.total, 0);
    const userTickets = confirmedBookings.reduce(
      (sum, b) => sum + b.seats.length,
      0
    );

    const soldSeats = seats.filter((s) => s.status === "sold");
    const availableSeats = seats.filter((s) => s.status === "available");
    const reservedSeats = seats.filter((s) => s.status === "reserved");
    const occupancy =
      seats.length > 0 ? Math.round((soldSeats.length / seats.length) * 100) : 0;

    const projectedRevenue = soldSeats.reduce((sum, s) => sum + s.price, 0);

    const bySection = (activeEvent?.sections ?? []).map((sec) => {
      const secSeats = seats.filter((s) => s.sectionId === sec.id);
      const secSold = secSeats.filter((s) => s.status === "sold");
      return {
        ...sec,
        total: secSeats.length,
        sold: secSold.length,
        available: secSeats.filter((s) => s.status === "available").length,
        revenue: secSold.reduce((sum, s) => sum + s.price, 0),
      };
    });

    return {
      userRevenue,
      userTickets,
      confirmedCount: confirmedBookings.length,
      soldCount: soldSeats.length,
      availableCount: availableSeats.length,
      reservedCount: reservedSeats.length,
      occupancy,
      projectedRevenue,
      bySection,
    };
  }, [bookings, seats, activeEvent]);

  const filteredSectionSeats = useMemo(
    () =>
      seats
        .filter((s) => s.sectionId === sectionFilter)
        .slice(0, 48),
    [seats, sectionFilter]
  );

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newArtist.trim()) return;
    const venue = venues.find((v) => v.id === newVenueId) ?? venues[0];
    const created = createEvent({
      title: newTitle.trim().toUpperCase(),
      subtitle: "Live 3D Spatial Arena Experience",
      artist: newArtist.trim().toUpperCase(),
      category: newCategory,
      date: newDate,
      time: newTime,
      venueId: venue.id,
      venueName: venue.name,
      location: `${venue.city}, ${venue.country}`,
      description: `Custom event created in Admin Studio at ${venue.name}. Full 3D seating map and first-person preview enabled.`,
      highlights: [
        "Full 3D Arena & Eye-Level Stage Preview",
        "Real-Time Local Storage Seat Management",
      ],
      bannerGradient: venue.imageGradient,
      accentColor: venue.accentColor,
      featured: true,
    });
    setSelectedEventId(created.id);
    setNewTitle("");
    setNewArtist("");
    setShowCreateForm(false);
  };

  const nextStatus = (cur: Seat["status"]): Seat["status"] => {
    const order: Seat["status"][] = [
      "available",
      "reserved",
      "sold",
      "unavailable",
    ];
    const idx = order.indexOf(cur);
    return order[(idx + 1) % order.length];
  };

  return (
    <div className="min-h-screen bg-[#06070a] text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-[1440px] space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              Operations Console (Local Storage)
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
              Venue &amp; Event Admin Studio
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>{showCreateForm ? "Close Form" : "Create Event"}</span>
            </button>
            {activeEvent && (
              <Link
                href={`/events/${activeEvent.id}/book`}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                <Box className="h-3.5 w-3.5" />
                <span>Inspect in 3D</span>
              </Link>
            )}
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-200 transition hover:bg-red-500/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reset Demo Data</span>
            </button>
          </div>
        </div>

        {/* Create Event Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateEvent}
            className="grid gap-4 rounded-3xl border border-amber-400/30 bg-[#0c0f17] p-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Event Title
              </label>
              <input
                type="text"
                required
                placeholder="e.g. MIDNIGHT HORIZON TOUR"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Artist / Performer
              </label>
              <input
                type="text"
                required
                placeholder="e.g. ARIA & THE SYNTH"
                value={newArtist}
                onChange={(e) => setNewArtist(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as EventCategory)
                }
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                <option value="concerts">Concerts</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
                <option value="live">Live Shows</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Venue</label>
              <select
                value={newVenueId}
                onChange={(e) => setNewVenueId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              >
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.city})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Date</label>
              <input
                type="text"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="mb-1 block text-xs text-zinc-400">Time</label>
                <input
                  type="text"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
              >
                Publish Event
              </button>
            </div>
          </form>
        )}

        {/* Event Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-zinc-400">Managing Event:</span>
          {events.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => setSelectedEventId(ev.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                activeEvent?.id === ev.id
                  ? "border-white bg-white text-zinc-950"
                  : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/10"
              }`}
            >
              {ev.title}
            </button>
          ))}
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Gross Arena Box Office",
              value: `$${analytics.projectedRevenue.toLocaleString()}`,
              sub: `${analytics.soldCount} seats sold (${analytics.occupancy}% occupancy)`,
              icon: DollarSign,
              color: "text-amber-400",
            },
            {
              label: "Checkout Bookings (Session)",
              value: `$${analytics.userRevenue.toLocaleString()}`,
              sub: `${analytics.confirmedCount} orders · ${analytics.userTickets} passes`,
              icon: Ticket,
              color: "text-emerald-400",
            },
            {
              label: "Available 3D Inventory",
              value: analytics.availableCount.toLocaleString(),
              sub: `${analytics.reservedCount} currently held/reserved`,
              icon: Users,
              color: "text-cyan-400",
            },
            {
              label: "Active Venues & Events",
              value: `${events.length} / ${venues.length}`,
              sub: activeEvent?.venueName ?? "Immersive Arena",
              icon: BarChart3,
              color: "text-violet-400",
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="rounded-2xl border border-white/[0.08] bg-[#0c0e15] p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">{kpi.label}</span>
                  <Icon className={`h-4 w-4 ${kpi.color}`} />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-white">
                  {kpi.value}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500">{kpi.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Section Pricing & Revenue Breakdown */}
        <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
          <div className="rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-semibold text-white">
                Section Pricing &amp; Revenue Analytics
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Update tier ticket prices in real time — immediately reflected in
              the 3D arena and checkout.
            </p>

            <div className="mt-5 space-y-4">
              {analytics.bySection.map((sec) => {
                const pct =
                  sec.total > 0 ? Math.round((sec.sold / sec.total) * 100) : 0;
                return (
                  <div
                    key={sec.id}
                    className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: sec.color }}
                        />
                        <div>
                          <p className="text-xs font-semibold text-white">
                            {sec.name}
                          </p>
                          <p className="font-mono text-[11px] text-zinc-400">
                            {sec.sold}/{sec.total} sold ({pct}%) · $
                            {sec.revenue.toLocaleString()} rev
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-zinc-400">$</span>
                        <input
                          type="number"
                          min={10}
                          step={5}
                          value={sec.price}
                          onChange={(e) =>
                            activeEvent &&
                            updateSectionPrice(
                              activeEvent.id,
                              sec.id,
                              Number(e.target.value)
                            )
                          }
                          className="w-20 rounded-lg border border-white/15 bg-black/50 px-2.5 py-1 font-mono text-xs text-white focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: sec.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Seat Availability Matrix */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Individual Seat Availability Control
                </h2>
                <p className="text-xs text-zinc-400">
                  Click any seat badge to cycle status (Available → Reserved →
                  Sold → Unavailable).
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeEvent?.sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSectionFilter(sec.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                      sectionFilter === sec.id
                        ? "bg-white text-zinc-950"
                        : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    {sec.shortName}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {filteredSectionSeats.map((seat) => (
                <button
                  key={seat.id}
                  type="button"
                  onClick={() =>
                    activeEvent &&
                    setSeatStatusAdmin(
                      activeEvent.id,
                      seat.id,
                      nextStatus(seat.status)
                    )
                  }
                  className={`flex flex-col items-center rounded-xl border px-2 py-2 font-mono text-[10px] transition ${
                    seat.status === "available"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                      : seat.status === "reserved"
                        ? "border-orange-500/30 bg-orange-500/10 text-orange-200"
                        : seat.status === "sold"
                          ? "border-white/10 bg-white/[0.04] text-zinc-400"
                          : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  <span className="font-bold">{seat.label}</span>
                  <span className="mt-0.5 text-[9px] uppercase opacity-80">
                    {seat.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bookings & Customer Management */}
        <div className="rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6">
          <h2 className="text-base font-semibold text-white">
            Bookings &amp; Customer Directory
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            All completed demo transactions persisted in localStorage.
          </p>

          {bookings.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">
              No checkout bookings recorded yet. Complete a booking from the 3D
              venue explorer to manage it here.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-zinc-400">
                  <tr>
                    <th className="py-3 pr-4">Booking ID</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Event</th>
                    <th className="py-3 pr-4">Seats</th>
                    <th className="py-3 pr-4">Total</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {bookings.map((b) => (
                    <tr key={b.id} className="text-zinc-300">
                      <td className="py-3 pr-4 font-mono font-semibold text-white">
                        {b.id}
                      </td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-white">
                          {b.customer.fullName}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          {b.customer.email} · {b.customer.phone}
                        </p>
                      </td>
                      <td className="py-3 pr-4">{b.eventTitle}</td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {b.seats.map((s) => (
                            <span
                              key={s.seatId}
                              className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px]"
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{
                                  backgroundColor: CATEGORY_COLORS[s.category],
                                }}
                              />
                              {s.label}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 pr-4 font-mono font-semibold text-amber-300">
                        ${b.total}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            b.status === "confirmed"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-red-500/15 text-red-300"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {b.status === "confirmed" && (
                          <button
                            type="button"
                            onClick={() => cancelBookingAdmin(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] text-red-200 transition hover:bg-red-500/20"
                          >
                            <XCircle className="h-3 w-3" />
                            <span>Cancel &amp; Release</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
