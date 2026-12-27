"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  GitCompare,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { CameraMode, EventItem, Seat } from "@/types";
import {
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  computeSeatViewMetrics,
} from "@/lib/venueGenerator";

interface BookingSidebarProps {
  event: EventItem;
  selectedSeats: Seat[];
  hasHydrated: boolean;
  remainingSec: number;
  cameraMode: CameraMode;
  previewSeatId: string | null;
  subtotal: number;
  serviceFee: number;
  taxes: number;
  total: number;
  onFocusSection: (sectionId: string) => void;
  onPreviewSeat: (seat: Seat) => void;
  onRemoveSeat: (seatId: string) => void;
  onClearSelection: () => void;
  onOpenCompare: () => void;
  onCheckout: () => void;
}

export function BookingSidebar({
  event,
  selectedSeats,
  hasHydrated,
  remainingSec,
  cameraMode,
  previewSeatId,
  subtotal,
  serviceFee,
  taxes,
  total,
  onFocusSection,
  onPreviewSeat,
  onRemoveSeat,
  onClearSelection,
  onOpenCompare,
  onCheckout,
}: BookingSidebarProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <aside
      className={`z-20 flex w-full shrink-0 flex-col border-t border-white/[0.08] bg-[#090b12]/95 backdrop-blur-xl transition-all lg:h-full lg:w-[390px] lg:border-t-0 lg:border-l ${
        mobileExpanded ? "max-h-[68vh]" : "max-h-[154px] lg:max-h-none"
      }`}
    >
      {/* Mobile Bottom-Sheet Pull Bar + Header */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5 lg:py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-400">
              Booking Summary
            </p>
            {remainingSec > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                <Clock className="h-2.5 w-2.5" />
                {formatTimer(remainingSec)}
              </span>
            )}
          </div>
          <h2 className="mt-0.5 truncate text-sm font-bold text-white">
            {event.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setMobileExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[11px] font-semibold text-zinc-200 lg:hidden"
        >
          <span>
            {selectedSeats.length} Seat{selectedSeats.length === 1 ? "" : "s"} ·
            ${total}
          </span>
          {mobileExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Scrollable Selected Seats List */}
      <div
        className={`flex-1 overflow-y-auto px-5 py-4 ${
          mobileExpanded ? "block" : "hidden lg:block"
        }`}
      >
        {!hasHydrated ? (
          <div className="py-10 text-center text-xs text-zinc-500">
            Loading 3D seat inventory...
          </div>
        ) : selectedSeats.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/12 bg-white/[0.02] p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-500/10 text-amber-400">
              <Eye className="h-5 w-5" />
            </div>
            <h3 className="mt-3.5 text-sm font-semibold text-white">
              Click Any Seat in the Arena
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Orbit freely or focus a tier below. Select seats to compare angles
              and preview the stage from eye level.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5">
              {event.sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => onFocusSection(sec.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 transition hover:bg-white/10"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: sec.color }}
                  />
                  <span>{sec.shortName}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Selected Seats ({selectedSeats.length}/8)</span>
              <button
                type="button"
                onClick={onClearSelection}
                className="text-[11px] text-zinc-500 transition hover:text-red-300"
              >
                Clear all
              </button>
            </div>

            {selectedSeats.map((seat) => {
              const m = computeSeatViewMetrics(seat);
              const isPreviewing =
                cameraMode === "first-person" && previewSeatId === seat.id;
              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={seat.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    isPreviewing
                      ? "border-amber-400/55 bg-amber-500/[0.08]"
                      : "border-white/[0.09] bg-white/[0.03]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor: CATEGORY_COLORS[seat.category],
                          }}
                        />
                        <span className="font-mono text-sm font-bold text-white">
                          {seat.label}
                        </span>
                        <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                          {CATEGORY_LABELS[seat.category]}
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        {seat.sectionName} · Row {seat.row} · Seat {seat.number}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10px] text-sky-300">
                        <span>{m.distanceMeters}m away</span>
                        <span className="text-zinc-600">•</span>
                        <span>{m.horizontalAngleDeg}° angle</span>
                        <span className="text-zinc-600">•</span>
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Sparkles className="h-2.5 w-2.5" />
                          {m.visibilityScore}% clear
                        </span>
                      </div>
                    </div>
                    <span className="font-mono text-base font-bold text-white">
                      ${seat.price}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onPreviewSeat(seat)}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-semibold transition ${
                        isPreviewing
                          ? "bg-amber-400 text-zinc-950"
                          : "border border-white/12 bg-white/[0.06] text-zinc-100 hover:bg-white/15"
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>
                        {isPreviewing
                          ? "Previewing View"
                          : "Preview Your View"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveSeat(seat.id)}
                      className="rounded-xl border border-white/10 p-2 text-zinc-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                      title="Remove seat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pricing Summary & Accessible Checkout CTA */}
      <div className="border-t border-white/[0.08] bg-[#07090e] px-5 py-3.5 lg:py-4">
        <div
          className={`space-y-1.5 text-xs ${
            mobileExpanded ? "mb-3 block" : "hidden lg:mb-3 lg:block"
          }`}
        >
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
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.08] pt-2 text-sm font-bold text-white lg:pt-2.5">
          <span>Final Total</span>
          <span className="font-mono text-xl text-amber-300">${total}</span>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {selectedSeats.length >= 2 && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="hidden w-full items-center justify-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20 lg:flex"
            >
              <GitCompare className="h-3.5 w-3.5" />
              <span>Compare {selectedSeats.length} Seat Perspectives</span>
            </button>
          )}

          <button
            type="button"
            disabled={selectedSeats.length === 0}
            onClick={onCheckout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 text-xs font-bold tracking-wide text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
          >
            <span>Continue to Checkout</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
