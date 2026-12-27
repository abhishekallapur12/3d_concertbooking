"use client";

import { motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  Compass,
  Crosshair,
  Eye,
  GitCompare,
  Info,
  Plus,
  Ruler,
  ShieldAlert,
  Sparkles,
  ZoomIn,
} from "lucide-react";
import type { Seat } from "@/types";
import { CATEGORY_COLORS, computeSeatViewMetrics } from "@/lib/venueGenerator";

interface FirstPersonHudProps {
  seat: Seat;
  selectedSeats: Seat[];
  isSeatSelected: boolean;
  fpFov: number;
  onFpFovChange: (fov: number) => void;
  onRecenterLook: () => void;
  onToggleSelectSeat: (seat: Seat) => void;
  onSwitchPreviewSeat: (seat: Seat) => void;
  onOpenCompare: () => void;
  onReturnToMap: () => void;
}

export function FirstPersonHud({
  seat,
  selectedSeats,
  isSeatSelected,
  fpFov,
  onFpFovChange,
  onRecenterLook,
  onToggleSelectSeat,
  onSwitchPreviewSeat,
  onOpenCompare,
  onReturnToMap,
}: FirstPersonHudProps) {
  const metrics = computeSeatViewMetrics(seat);

  return (
    <>
      {/* TOP BAR: Back to seating map · Section · Row · Seat # */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3"
      >
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-[#080b12]/85 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={onReturnToMap}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to seating map</span>
          </button>

          <div className="h-5 w-px bg-white/12" />

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="flex items-center gap-2 font-semibold text-white">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[seat.category] }}
              />
              {seat.sectionName}
            </span>
            <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-zinc-200">
              Row {seat.row}
            </span>
            <span className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] text-zinc-200">
              Seat #{seat.number}
            </span>
          </div>
        </div>

        {/* Top-Right Look Controls & Simulated Venue Disclaimer */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 rounded-full border border-white/12 bg-[#080b12]/82 px-3.5 py-1.5 text-[11px] text-zinc-200 backdrop-blur-xl">
            <Eye className="h-3.5 w-3.5 text-amber-400" />
            <span>Look around to experience your view.</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/12 bg-[#080b12]/82 px-3 py-1.5 text-xs backdrop-blur-xl">
            <ZoomIn className="h-3.5 w-3.5 text-zinc-400" />
            <span className="text-[11px] text-zinc-400">FOV</span>
            <input
              type="range"
              min={36}
              max={76}
              value={fpFov}
              onChange={(e) => onFpFovChange(Number(e.target.value))}
              className="h-1 w-20 accent-amber-400"
            />
            <span className="w-7 font-mono text-[11px] text-white">
              {fpFov}°
            </span>
            <div className="h-4 w-px bg-white/12" />
            <button
              type="button"
              onClick={onRecenterLook}
              className="inline-flex items-center gap-1 rounded-lg bg-white/[0.07] px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:bg-white/15"
            >
              <Crosshair className="h-3 w-3 text-amber-400" />
              <span>Center Stage</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* BOTTOM BAR: Price · Distance · Viewing Angle · Sightline · Select Seat */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-col gap-2.5"
      >
        {/* Switcher when comparing multiple selected seats */}
        {selectedSeats.length > 1 && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 self-start rounded-2xl border border-white/12 bg-[#080b12]/85 p-1.5 backdrop-blur-xl">
            <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
              Switch View:
            </span>
            {selectedSeats.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSwitchPreviewSeat(s)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1 font-mono text-xs font-semibold transition ${
                  seat.id === s.id
                    ? "bg-amber-400 text-zinc-950"
                    : "bg-white/[0.06] text-zinc-200 hover:bg-white/15"
                }`}
              >
                <span>{s.label}</span>
                <span className="text-[10px] opacity-75">${s.price}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenCompare}
              className="inline-flex items-center gap-1 rounded-xl border border-sky-400/30 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/25"
            >
              <GitCompare className="h-3.5 w-3.5" />
              <span>Compare Table</span>
            </button>
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#080b12]/88 px-5 py-3.5 shadow-2xl backdrop-blur-xl">
          {/* Telemetry Metrics */}
          <div className="flex flex-wrap items-center gap-5 text-xs">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                Ticket Price
              </span>
              <p className="font-mono text-lg font-bold text-amber-300">
                ${seat.price}
              </p>
            </div>

            <div className="h-7 w-px bg-white/10" />

            <div>
              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-400">
                <Ruler className="h-3 w-3 text-sky-400" />
                Distance to Stage
              </span>
              <p className="font-mono text-sm font-semibold text-white">
                {metrics.distanceMeters}m{" "}
                <span className="text-xs text-zinc-400">
                  ({metrics.distanceFeet} ft)
                </span>
              </p>
            </div>

            <div>
              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-400">
                <Compass className="h-3 w-3 text-amber-400" />
                Viewing Angle
              </span>
              <p className="font-mono text-sm font-semibold text-white">
                {metrics.horizontalAngleDeg}° off-axis{" "}
                <span className="text-xs text-zinc-400">
                  ({metrics.verticalAngleDeg >= 0 ? "+" : ""}
                  {metrics.verticalAngleDeg}° elev)
                </span>
              </p>
            </div>

            <div>
              <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-zinc-400">
                <Sparkles className="h-3 w-3 text-emerald-400" />
                Visibility
              </span>
              <p className="font-mono text-sm font-semibold text-emerald-300">
                {metrics.visibilityScore}%
              </p>
            </div>

            <div className="hidden max-w-xs border-l border-white/10 pl-4 xl:block">
              <p className="text-[11px] font-medium text-zinc-200">
                {metrics.sightlineSummary}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-zinc-400">
                <ShieldAlert className="h-3 w-3 shrink-0 text-amber-400/80" />
                <span className="truncate">{metrics.obstructionNote}</span>
              </p>
            </div>
          </div>

          {/* Select Seat + Disclaimer */}
          <div className="flex flex-wrap items-center gap-3">
            <span className="hidden items-center gap-1 text-[10px] text-zinc-400 md:inline-flex">
              <Info className="h-3 w-3 text-sky-400" />
              Simulated 3D view
            </span>

            <button
              type="button"
              onClick={() => onToggleSelectSeat(seat)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                isSeatSelected
                  ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30"
                  : "bg-amber-400 text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] hover:bg-amber-300"
              }`}
            >
              {isSeatSelected ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Seat Selected</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Select This Seat</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
