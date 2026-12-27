"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { QrTicketCard } from "@/components/QrTicketCard";
import { useBookingStore } from "@/store/useBookingStore";
import { paymentProcessor } from "@/lib/payment";
import { CATEGORY_COLORS } from "@/lib/venueGenerator";
import type { Booking, PaymentMethod } from "@/types";

export default function CheckoutPage() {
  const events = useBookingStore((s) => s.events);
  const activeEventId = useBookingStore((s) => s.activeEventId);
  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const getSeatsForEvent = useBookingStore((s) => s.getSeatsForEvent);
  const seatOverrides = useBookingStore((s) => s.seatOverrides);
  const confirmBooking = useBookingStore((s) => s.confirmBooking);
  const hasHydrated = useBookingStore((s) => s.hasHydrated);

  const event = useMemo(
    () => events.find((e) => e.id === activeEventId),
    [events, activeEventId]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const selectedSeats = useMemo(() => {
    if (!event) return [];
    const all = getSeatsForEvent(event.id);
    const idSet = new Set(selectedSeatIds);
    return all.filter((s) => idSet.has(s.id));
  }, [event, getSeatsForEvent, selectedSeatIds, seatOverrides]);

  const [fullName, setFullName] = useState("Alex Rivera");
  const [email, setEmail] = useState("alex.rivera@example.com");
  const [phone, setPhone] = useState("+1 (555) 234-8910");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(
    null
  );

  const subtotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const serviceFee = Math.round(subtotal * 0.12);
  const taxes = Math.round((subtotal + serviceFee) * 0.08);
  const total = subtotal + serviceFee + taxes;

  const handleCompleteBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!event || selectedSeats.length === 0) return;

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setErrorMsg("Please fill in your name, email, and phone number.");
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);

    try {
      const paymentResult = await paymentProcessor.processPayment({
        amount: total,
        currency: "USD",
        customer: { fullName: fullName.trim(), email: email.trim(), phone: phone.trim() },
        method: paymentMethod,
        bookingReference: `PRE-${Date.now().toString(36).toUpperCase()}`,
      });

      if (!paymentResult.success) {
        setErrorMsg(paymentResult.error ?? "Payment failed.");
        return;
      }

      const result = confirmBooking({
        eventId: event.id,
        customer: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
        },
        paymentMethod,
        provider: paymentResult.provider,
      });

      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }

      setConfirmedBooking(result.booking);
    } finally {
      setIsProcessing(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="min-h-screen bg-[#06070a] text-zinc-100">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>Booking Confirmed · Seats Locked in Arena</span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-white">
                Your Digital QR Pass is Ready
              </h1>
              <p className="text-xs text-zinc-400">
                Saved to your browser storage under My Tickets. Download or print
                your pass below.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                href="/tickets"
                className="rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                All My Tickets
              </Link>
              <Link
                href={`/events/${confirmedBooking.eventId}/book`}
                className="rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
              >
                Back to 3D Arena
              </Link>
            </div>
          </div>

          <QrTicketCard booking={confirmedBooking} />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#06070a] text-zinc-100">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href={event ? `/events/${event.id}/book` : "/"}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to 3D Seat Map</span>
            </Link>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
              Checkout &amp; Pass Generation
            </h1>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs text-zinc-300 sm:flex">
            <Lock className="h-3.5 w-3.5 text-emerald-400" />
            <span>Demo Checkout · No Real Charge</span>
          </div>
        </div>

        {!hasHydrated ? (
          <div className="rounded-3xl border border-white/10 bg-[#0c0e15] p-12 text-center text-sm text-zinc-400">
            Loading your selected seats...
          </div>
        ) : !event || selectedSeats.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0c0e15] p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-zinc-500" />
            <h2 className="mt-4 text-lg font-semibold text-white">
              Your cart is empty
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400">
              Select seats inside our 3D venue explorer to proceed to checkout.
            </p>
            <Link
              href="/events/ultimate-live-concert/book"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Explore 3D Arena</span>
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            {/* Left Form */}
            <form
              onSubmit={handleCompleteBooking}
              className="space-y-6 rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6 sm:p-8"
            >
              <div>
                <h2 className="text-base font-semibold text-white">
                  1. Attendee Details
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Printed directly onto your digital QR entry pass.
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#07080d] px-3.5 py-2.5 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#07080d] px-3.5 py-2.5 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#07080d] px-3.5 py-2.5 text-sm text-white focus:border-amber-400/60 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-6">
                <h2 className="text-base font-semibold text-white">
                  2. Payment Method (Simulated Demo)
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Modular gateway adapter ready for Stripe or Razorpay. No real
                  credentials required.
                </p>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {[
                    {
                      id: "card" as PaymentMethod,
                      label: "Credit / Debit",
                      sub: "Stripe Adapter",
                      icon: CreditCard,
                    },
                    {
                      id: "upi" as PaymentMethod,
                      label: "UPI / Instant",
                      sub: "Razorpay Adapter",
                      icon: Smartphone,
                    },
                    {
                      id: "apple_pay" as PaymentMethod,
                      label: "Digital Wallet",
                      sub: "Express Demo",
                      icon: Wallet,
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPaymentMethod(opt.id)}
                        className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-amber-400 bg-amber-500/10"
                            : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]"
                        }`}
                      >
                        <Icon
                          className={`h-5 w-5 ${
                            active ? "text-amber-400" : "text-zinc-400"
                          }`}
                        />
                        <span className="mt-3 text-xs font-semibold text-white">
                          {opt.label}
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {opt.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessing}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-300 py-4 text-sm font-bold text-zinc-950 shadow-[0_10px_34px_rgba(245,158,11,0.28)] transition hover:brightness-105 disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {isProcessing
                    ? "Confirming Seats & Generating QR Pass..."
                    : `Complete Demo Booking · $${total}`}
                </span>
              </button>
            </form>

            {/* Right Order Summary */}
            <aside className="h-fit rounded-3xl border border-white/[0.08] bg-[#0c0e15] p-6 sm:p-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                Order Summary
              </p>
              <h2 className="mt-1 text-lg font-bold text-white">
                {event.title}
              </h2>
              <p className="text-xs text-zinc-400">
                {event.venueName} · {event.date} · {event.time}
              </p>

              <div className="mt-5 space-y-2.5 border-t border-white/[0.08] pt-5">
                {selectedSeats.map((seat) => (
                  <div
                    key={seat.id}
                    className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: CATEGORY_COLORS[seat.category],
                        }}
                      />
                      <div>
                        <p className="font-mono font-bold text-white">
                          {seat.label}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {seat.sectionName} · Row {seat.row}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-semibold text-white">
                      ${seat.price}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-2 border-t border-white/[0.08] pt-4 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Tickets ({selectedSeats.length})</span>
                  <span className="font-mono text-zinc-200">${subtotal}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Service &amp; Venue Fee (12%)</span>
                  <span className="font-mono text-zinc-200">${serviceFee}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Taxes (8%)</span>
                  <span className="font-mono text-zinc-200">${taxes}</span>
                </div>
                <div className="flex items-center justify-between border-t border-white/[0.08] pt-3 text-base font-bold text-white">
                  <span>Final Total</span>
                  <span className="font-mono text-xl text-amber-300">
                    ${total}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
