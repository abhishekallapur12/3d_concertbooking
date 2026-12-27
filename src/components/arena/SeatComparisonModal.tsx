"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, Eye, Compass, Ruler, Sparkles, Check } from "lucide-react";
import type { Seat } from "@/types";
import { CATEGORY_COLORS, computeSeatViewMetrics } from "@/lib/venueGenerator";

interface SeatComparisonModalProps {
  open: boolean;
  seats: Seat[];
  activePreviewSeatId: string | null;
  onClose: () => void;
  onPreviewSeat: (seat: Seat) => void;
  onRemoveSeat: (seatId: string) => void;
}

export function SeatComparisonModal({
  open,
  seats,
  activePreviewSeatId,
  onClose,
  onPreviewSeat,
  onRemoveSeat,
}: SeatComparisonModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-5xl overflow-hidden rounded-3xl border border-white/12 bg-[#0c0e15] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Compare Selected Seats ({seats.length})
                </h2>
                <p className="text-xs text-zinc-400">
                  Side-by-side comparison of viewing perspective, distance,
                  stage visibility, and pricing.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/10 bg-white/[0.05] p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-x-auto p-6">
              {seats.length === 0 ? (
                <p className="py-10 text-center text-sm text-zinc-400">
                  Select at least 2 seats in the 3D arena to compare views.
                </p>
              ) : (
                <div className="grid min-w-[640px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {seats.map((seat) => {
                    const m = computeSeatViewMetrics(seat);
                    const isPreviewing = activePreviewSeatId === seat.id;
                    return (
                      <div
                        key={seat.id}
                        className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                          isPreviewing
                            ? "border-amber-400/50 bg-amber-500/[0.07]"
                            : "border-white/10 bg-white/[0.03]"
                        }`}
                      >
                        <div className="space-y-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{
                                    backgroundColor:
                                      CATEGORY_COLORS[seat.category],
                                  }}
                                />
                                <span className="font-mono text-base font-bold text-white">
                                  {seat.label}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-zinc-400">
                                {seat.sectionName} · Row {seat.row} · Seat{" "}
                                {seat.number}
                              </p>
                            </div>
                            <span className="font-mono text-lg font-bold text-amber-300">
                              ${seat.price}
                            </span>
                          </div>

                          {/* Visibility Score Bar */}
                          <div className="space-y-1.5 rounded-xl border border-white/[0.06] bg-black/30 p-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="flex items-center gap-1.5 text-zinc-400">
                                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                                Stage Visibility
                              </span>
                              <span className="font-mono font-semibold text-emerald-300">
                                {m.visibilityScore}%
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                                style={{ width: `${m.visibilityScore}%` }}
                              />
                            </div>
                          </div>

                          {/* Metrics */}
                          <div className="grid grid-cols-2 gap-2.5 text-xs">
                            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
                              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
                                <Ruler className="h-3 w-3" /> Distance
                              </span>
                              <p className="mt-1 font-mono font-semibold text-white">
                                {m.distanceMeters}m ({m.distanceFeet} ft)
                              </p>
                            </div>
                            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-2.5">
                              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-500">
                                <Compass className="h-3 w-3" /> Angle
                              </span>
                              <p className="mt-1 font-mono font-semibold text-white">
                                {m.horizontalAngleDeg}° off-axis
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1 text-xs">
                            <p className="font-medium text-zinc-200">
                              {m.sightlineSummary}
                            </p>
                            <p className="text-[11px] leading-relaxed text-zinc-400">
                              {m.obstructionNote}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center gap-2 border-t border-white/[0.07] pt-4">
                          <button
                            type="button"
                            onClick={() => {
                              onPreviewSeat(seat);
                              onClose();
                            }}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
                          >
                            {isPreviewing ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Previewing
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                Preview View
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveSeat(seat.id)}
                            className="rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-400 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
