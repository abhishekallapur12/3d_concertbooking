"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Ruler } from "lucide-react";
import type { Seat } from "@/types";
import { CATEGORY_COLORS, computeSeatViewMetrics } from "@/lib/venueGenerator";

interface SeatTooltipProps {
  seat: Seat | null;
  x: number;
  y: number;
  isSelected: boolean;
}

export function SeatTooltip({ seat, x, y, isSelected }: SeatTooltipProps) {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  const tooltipW = 248;
  const tooltipH = 140;

  // Smart clamp inside viewport so it never gets cut off
  const left =
    x + 20 + tooltipW > vw - 16 ? Math.max(16, x - tooltipW - 16) : x + 18;
  const top =
    y - tooltipH - 12 < 64
      ? Math.min(vh - tooltipH - 16, y + 18)
      : y - tooltipH + 10;

  return (
    <AnimatePresence>
      {seat && (
        <motion.div
          key={seat.id}
          initial={{ opacity: 0, scale: 0.94, y: 4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.14 }}
          className="pointer-events-none fixed z-50 w-[248px] rounded-2xl border border-white/15 bg-[#090c14]/92 p-3.5 text-xs shadow-[0_18px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          style={{ left, top }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[seat.category] }}
              />
              <span className="font-mono text-sm font-bold text-white">
                {seat.label}
              </span>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                isSelected
                  ? "bg-amber-300 text-zinc-950"
                  : seat.status === "available"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : seat.status === "reserved"
                      ? "bg-orange-500/20 text-orange-300"
                      : "bg-zinc-700/60 text-zinc-400"
              }`}
            >
              {isSelected ? "Selected" : seat.status}
            </span>
          </div>

          <p className="mt-1.5 text-[11px] font-medium text-zinc-300">
            {seat.sectionName}
          </p>

          <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.08] pt-2">
            <span className="text-[11px] text-zinc-400">
              Row <strong className="text-zinc-200">{seat.row}</strong> · Seat{" "}
              <strong className="text-zinc-200">{seat.number}</strong>
            </span>
            <span className="font-mono text-sm font-bold text-amber-300">
              ${seat.price}
            </span>
          </div>

          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-sky-300/90">
            <Ruler className="h-3 w-3" />
            <span>
              {computeSeatViewMetrics(seat).distanceMeters}m from main stage
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
