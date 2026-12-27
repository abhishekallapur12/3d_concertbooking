"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Eye, Focus, Sparkles, X, Zap } from "lucide-react";
import type { Seat, SeatingSection } from "@/types";
import { CATEGORY_COLORS, computeSeatViewMetrics } from "@/lib/venueGenerator";

interface QuickPickDrawerProps {
  open: boolean;
  sections: SeatingSection[];
  seats: Seat[];
  selectedSeatIds: string[];
  onClose: () => void;
  onToggleSeat: (seat: Seat) => void;
  onZoomToSeat: (seat: Seat) => void;
  onPreviewSeat: (seat: Seat) => void;
  onFocusSection: (sectionId: string) => void;
}

export function QuickPickDrawer({
  open,
  sections,
  seats,
  selectedSeatIds,
  onClose,
  onToggleSeat,
  onZoomToSeat,
  onPreviewSeat,
  onFocusSection,
}: QuickPickDrawerProps) {
  const [activeTierId, setActiveTierId] = useState<string>(
    sections[1]?.id ?? sections[0]?.id ?? "vip"
  );
  const [selectedRow, setSelectedRow] = useState<string>("ALL");

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  const tierSeats = useMemo(
    () => seats.filter((s) => s.sectionId === activeTierId),
    [seats, activeTierId]
  );

  const rows = useMemo(() => {
    const uniq = Array.from(new Set(tierSeats.map((s) => s.row)));
    return uniq;
  }, [tierSeats]);

  const visibleSeats = useMemo(() => {
    const list =
      selectedRow === "ALL"
        ? tierSeats
        : tierSeats.filter((s) => s.row === selectedRow);
    return list.filter((s) => s.status === "available" || selectedSet.has(s.id));
  }, [tierSeats, selectedRow, selectedSet]);

  const handleAutoPickBest = () => {
    const availableInTier = tierSeats.filter(
      (s) => s.status === "available" && !selectedSet.has(s.id)
    );
    if (availableInTier.length === 0) return;

    // Rank by highest visibility score, then lowest horizontal angle
    const best = [...availableInTier].sort((a, b) => {
      const ma = computeSeatViewMetrics(a);
      const mb = computeSeatViewMetrics(b);
      if (mb.visibilityScore !== ma.visibilityScore) {
        return mb.visibilityScore - ma.visibilityScore;
      }
      return ma.horizontalAngleDeg - mb.horizontalAngleDeg;
    })[0];

    if (best) {
      onToggleSeat(best);
      onZoomToSeat(best);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: 0.16 }}
          className="pointer-events-auto absolute bottom-16 left-4 z-40 w-[min(460px,calc(100%-2rem))] overflow-hidden rounded-2xl border border-white/15 bg-[#080b12]/94 shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
            <div>
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                <span>Quick Seat Picker</span>
              </h3>
              <p className="text-[11px] text-zinc-400">
                Select any row &amp; seat instantly without zooming in first.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tier Tabs */}
          <div className="flex flex-wrap gap-1 border-b border-white/[0.07] px-3 py-2.5">
            {sections.map((sec) => {
              const active = sec.id === activeTierId;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setActiveTierId(sec.id);
                    setSelectedRow("ALL");
                    onFocusSection(sec.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? "bg-white text-zinc-950"
                      : "bg-white/[0.04] text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: sec.color }}
                  />
                  <span>{sec.shortName}</span>
                  <span className="font-mono text-[10px] opacity-75">
                    ${sec.price}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Row Filter + Auto-Pick Best Seat */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedRow("ALL")}
                className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                  selectedRow === "ALL"
                    ? "bg-amber-400 text-zinc-950"
                    : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                }`}
              >
                All Rows
              </button>
              {rows.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedRow(r)}
                  className={`rounded-lg px-2 py-1 font-mono text-[10px] font-semibold transition ${
                    selectedRow === r
                      ? "bg-amber-400 text-zinc-950"
                      : "bg-white/[0.05] text-zinc-300 hover:bg-white/10"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAutoPickBest}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-200 transition hover:bg-amber-500/25"
            >
              <Sparkles className="h-3 w-3" />
              <span>Best Available</span>
            </button>
          </div>

          {/* Available Seats Grid */}
          <div className="max-h-52 overflow-y-auto p-3">
            {visibleSeats.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-500">
                No available seats in this filter.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {visibleSeats.slice(0, 36).map((seat) => {
                  const isSel = selectedSet.has(seat.id);
                  const m = computeSeatViewMetrics(seat);
                  return (
                    <div
                      key={seat.id}
                      className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-[11px] transition ${
                        isSel
                          ? "border-amber-400 bg-amber-500/15 text-white"
                          : "border-white/[0.08] bg-white/[0.03] text-zinc-200 hover:border-white/25"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSeat(seat)}
                        className="flex flex-1 items-center gap-1.5 text-left"
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: isSel
                              ? "#f5e6c4"
                              : CATEGORY_COLORS[seat.category],
                          }}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-mono font-bold">
                            {seat.row}-{seat.number}
                          </p>
                          <p className="text-[9px] text-zinc-400">
                            {m.distanceMeters}m · {m.visibilityScore}%
                          </p>
                        </div>
                      </button>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onZoomToSeat(seat)}
                          className="rounded p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
                          title="Zoom camera to seat"
                        >
                          <Focus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSel) onToggleSeat(seat);
                            onPreviewSeat(seat);
                            onClose();
                          }}
                          className="rounded p-1 text-amber-300 hover:bg-amber-400/20"
                          title="Preview stage from seat"
                        >
                          <Eye className="h-3 w-3" />
                        </button>
                        {isSel && <Check className="h-3 w-3 text-emerald-400" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
