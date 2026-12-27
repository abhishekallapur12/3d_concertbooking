"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Camera,
  ChevronRight,
  Compass,
  Eye,
  Flame,
  GitCompare,
  Layers,
  MapPin,
  Maximize2,
  Music,
  RotateCcw,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { useBookingStore } from "@/store/useBookingStore";
import { CATEGORY_COLORS } from "@/lib/venueGenerator";
import {
  concertAudio,
  type ConcertTrackId,
} from "@/lib/concertAudio";
import type { CameraMode, Seat } from "@/types";
import type { CrowdDensityPreset } from "./crowd/crowdCatalog";
import type { CameraTargetSpec } from "./CameraRig";
import { SeatComparisonModal } from "./SeatComparisonModal";
import { SeatTooltip } from "./SeatTooltip";
import { FirstPersonHud } from "./FirstPersonHud";
import { BookingSidebar } from "./BookingSidebar";
import { QuickPickDrawer } from "./QuickPickDrawer";

const ArenaScene3D = dynamic(
  () => import("./ArenaScene3D").then((m) => m.ArenaScene3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#080b12]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-400/20 border-t-amber-400" />
        <p className="text-xs font-medium tracking-widest text-zinc-400 uppercase">
          Loading 3D Concert Arena...
        </p>
      </div>
    ),
  }
);

const PRESET_CAMERAS: Record<
  "overview" | "perspective" | "top-down" | "stage",
  Omit<CameraTargetSpec, "nonce">
> = {
  overview: {
    position: [16, 21, 28],
    target: [0, 3.8, -14],
  },
  perspective: {
    position: [-22, 18, 24],
    target: [0, 4.0, -14],
  },
  "top-down": {
    position: [0, 62, 1],
    target: [0, 1, -6],
  },
  stage: {
    position: [0, 8.5, 4],
    target: [0, 5.4, -26],
  },
};

export function BookingExplorerClient({ eventId }: { eventId: string }) {
  const router = useRouter();
  const events = useBookingStore((s) => s.events);
  const activeEventId = useBookingStore((s) => s.activeEventId);
  const selectedSeatIds = useBookingStore((s) => s.selectedSeatIds);
  const holdExpiresAt = useBookingStore((s) => s.holdExpiresAt);
  const seatOverrides = useBookingStore((s) => s.seatOverrides);
  const hasHydrated = useBookingStore((s) => s.hasHydrated);

  const setActiveEvent = useBookingStore((s) => s.setActiveEvent);
  const getSeatsForEvent = useBookingStore((s) => s.getSeatsForEvent);
  const toggleSeatSelection = useBookingStore((s) => s.toggleSeatSelection);
  const removeSelectedSeat = useBookingStore((s) => s.removeSelectedSeat);
  const clearSelection = useBookingStore((s) => s.clearSelection);
  const expireStaleReservations = useBookingStore(
    (s) => s.expireStaleReservations
  );

  const event = useMemo(
    () => events.find((e) => e.id === eventId || e.slug === eventId),
    [events, eventId]
  );

  useEffect(() => {
    if (event) {
      setActiveEvent(event.id);
      expireStaleReservations(event.id);
    }
  }, [event, setActiveEvent, expireStaleReservations]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const seats = useMemo(
    () => (event ? getSeatsForEvent(event.id) : []),
    [event, getSeatsForEvent, seatOverrides]
  );

  const activeSelectionIds = useMemo(
    () => (event && activeEventId === event.id ? selectedSeatIds : []),
    [event, activeEventId, selectedSeatIds]
  );

  const selectedSeats = useMemo(() => {
    const idSet = new Set(activeSelectionIds);
    return seats.filter((s) => idSet.has(s.id));
  }, [seats, activeSelectionIds]);

  // Camera & UI states
  const [cameraMode, setCameraMode] = useState<CameraMode>("overview");
  const [cameraSpec, setCameraSpec] = useState<CameraTargetSpec>({
    ...PRESET_CAMERAS.overview,
    nonce: 0,
  });
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [previewSeatId, setPreviewSeatId] = useState<string | null>(null);
  const [fpFov, setFpFov] = useState<number>(58);
  const [resetLookNonce, setResetLookNonce] = useState(0);
  const [compareOpen, setCompareOpen] = useState(false);
  const [quickPickOpen, setQuickPickOpen] = useState(false);
  const [liveShowActive, setLiveShowActive] = useState(false);
  const [crowdDensity, setCrowdDensity] = useState<CrowdDensityPreset>("full");
  const [audioMuted, setAudioMuted] = useState(false);
  const [trackId, setTrackId] = useState<ConcertTrackId>("punjabi-anthem");
  const [customTrackName, setCustomTrackName] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{
    seat: Seat;
    x: number;
    y: number;
  } | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Seat hold countdown
  const [remainingSec, setRemainingSec] = useState<number>(0);
  useEffect(() => {
    if (!holdExpiresAt || selectedSeats.length === 0) {
      setRemainingSec(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((holdExpiresAt - Date.now()) / 1000));
      setRemainingSec(diff);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [holdExpiresAt, selectedSeats.length]);

  const previewSeat = useMemo(
    () =>
      previewSeatId ? seats.find((s) => s.id === previewSeatId) ?? null : null,
    [previewSeatId, seats]
  );

  // Escape exits First-Person preview
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && cameraMode === "first-person") {
        setCameraMode("overview");
        setCameraSpec((prev) => ({
          ...PRESET_CAMERAS.overview,
          nonce: prev.nonce + 1,
        }));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cameraMode]);

  // Stop Web Audio soundtrack cleanly on unmount
  useEffect(() => {
    return () => {
      concertAudio.stop();
    };
  }, []);

  const toggleLiveShow = useCallback(() => {
    setLiveShowActive((prev) => {
      const next = !prev;
      if (next) {
        concertAudio.start();
        concertAudio.setMuted(audioMuted);
      } else {
        concertAudio.stop();
      }
      return next;
    });
  }, [audioMuted]);

  const toggleAudioMute = useCallback(() => {
    setAudioMuted((prev) => {
      const next = !prev;
      concertAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleTrackSwitch = useCallback((nextId: ConcertTrackId) => {
    setTrackId(nextId);
    concertAudio.setTrack(nextId);
  }, []);

  const handleCustomAudioFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setCustomTrackName(file.name.replace(/\.[^/.]+$/, "").slice(0, 18));
      setTrackId("custom");
      concertAudio.playCustomFile(file);
    },
    []
  );

  const showToast = useCallback((msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const handleHoverSeat = useCallback(
    (seat: Seat | null, clientX?: number, clientY?: number) => {
      if (!seat || clientX === undefined || clientY === undefined) {
        setHoveredInfo(null);
        return;
      }
      setHoveredInfo({ seat, x: clientX, y: clientY });
    },
    []
  );

  const handleSelectSeat = useCallback(
    (seat: Seat) => {
      if (!event) return;

      const isAlreadySelected = activeSelectionIds.includes(seat.id);
      if (!isAlreadySelected && seat.status !== "available") {
        showToast(`Seat ${seat.label} is ${seat.status}.`);
        return;
      }
      if (!isAlreadySelected && activeSelectionIds.length >= 8) {
        showToast("Maximum 8 seats per booking.");
        return;
      }
      toggleSeatSelection(event.id, seat.id);
      if (!isAlreadySelected) {
        setPreviewSeatId(seat.id);
      } else if (previewSeatId === seat.id && cameraMode !== "first-person") {
        const remaining = activeSelectionIds.filter((id) => id !== seat.id);
        setPreviewSeatId(remaining[0] ?? null);
      }
    },
    [
      event,
      cameraMode,
      activeSelectionIds,
      toggleSeatSelection,
      previewSeatId,
      showToast,
    ]
  );

  const enterFirstPersonPreview = useCallback(
    (targetSeat?: Seat) => {
      const seatToView =
        targetSeat ??
        selectedSeats.find((s) => s.id === previewSeatId) ??
        selectedSeats[selectedSeats.length - 1];
      if (!seatToView) {
        showToast("Select a seat first to preview its eye-level view.");
        return;
      }
      setPreviewSeatId(seatToView.id);
      setFpFov(58);
      setCameraMode("first-person");
      setHoveredInfo(null);
    },
    [selectedSeats, previewSeatId, showToast]
  );

  const returnToSeatingMap = useCallback(() => {
    setCameraMode("overview");
    setActiveSectionId(null);
    setCameraSpec((prev) => ({
      ...PRESET_CAMERAS.overview,
      nonce: prev.nonce + 1,
    }));
  }, []);

  const setPresetView = (
    preset: "overview" | "perspective" | "top-down" | "stage"
  ) => {
    setActiveSectionId(null);
    setCameraMode(preset);
    setCameraSpec((prev) => ({
      ...PRESET_CAMERAS[preset],
      nonce: prev.nonce + 1,
    }));
  };

  const focusSection = (sectionId: string) => {
    if (!event) return;
    const sec = event.sections.find((s) => s.id === sectionId);
    if (!sec) return;
    setActiveSectionId(sectionId);
    setCameraMode("orbit");
    setCameraSpec((prev) => ({
      position: sec.focusPosition,
      target: sec.focusTarget,
      nonce: prev.nonce + 1,
    }));
  };

  const zoomToSeat = useCallback((seat: Seat) => {
    // Move orbit camera ~7m in front/above the chosen seat looking straight at it
    const [sx, sy, sz] = seat.position;
    const dirX = Math.sin(seat.rotationY);
    const dirZ = Math.cos(seat.rotationY);
    setActiveSectionId(seat.sectionId);
    setCameraMode("orbit");
    setCameraSpec((prev) => ({
      position: [sx + dirX * 7.5, sy + 5.0, sz + dirZ * 7.5],
      target: [sx, sy + 0.8, sz],
      nonce: prev.nonce + 1,
    }));
  }, []);

  const subtotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);
  const serviceFee = Math.round(subtotal * 0.12);
  const taxes = Math.round((subtotal + serviceFee) * 0.08);
  const total = subtotal + serviceFee + taxes;

  if (!event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#06070a] p-6 text-center">
        <h1 className="text-xl font-semibold text-white">Event Not Found</h1>
        <p className="mt-2 text-sm text-zinc-400">
          The requested event could not be located.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-full bg-white px-5 py-2 text-xs font-semibold text-zinc-950"
        >
          Back to Discover
        </Link>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#06080e] text-zinc-100">
      {/* Refined Event Information Header */}
      <header className="z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#070910]/92 px-4 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/events/${event.id}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Event Details</span>
          </Link>

          <div className="h-4 w-px shrink-0 bg-white/12" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-xs font-bold tracking-wide text-white sm:text-sm">
                {event.title}
              </h1>
              <span className="hidden shrink-0 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300 md:inline-block">
                {event.venueName}
              </span>
            </div>
            <div className="hidden items-center gap-3 text-[11px] text-zinc-400 sm:flex">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 text-zinc-500" />
                {event.date} · {event.time}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3 text-zinc-500" />
                {event.location}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={toggleLiveShow}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              liveShowActive
                ? "border border-orange-400/60 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-[0_0_24px_rgba(249,115,22,0.45)]"
                : "border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200 hover:bg-fuchsia-500/25"
            }`}
            title="Fill stadium with live crowd, performing bandstars, pyro fire, and music"
          >
            {liveShowActive ? (
              <>
                <Flame className="h-3.5 w-3.5 animate-pulse" />
                <span>Live Show ON</span>
              </>
            ) : (
              <>
                <Music className="h-3.5 w-3.5" />
                <span>Start Live Show</span>
              </>
            )}
          </button>

          {liveShowActive && (
            <>
              <div
                className="hidden items-center gap-0.5 rounded-full border border-white/12 bg-white/[0.04] p-0.5 text-[11px] sm:inline-flex"
                title="Crowd Density Preset"
              >
                {(
                  [
                    { id: "low", label: "Low" },
                    { id: "medium", label: "Med" },
                    { id: "full", label: "Full" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCrowdDensity(opt.id)}
                    className={`rounded-full px-2.5 py-1 font-medium transition ${
                      crowdDensity === opt.id
                        ? "bg-white text-zinc-950"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div
                className="hidden items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] p-0.5 text-[11px] lg:inline-flex"
                title="Live Concert Song"
              >
                <button
                  type="button"
                  onClick={() =>
                    handleTrackSwitch(
                      trackId === "punjabi-anthem" ? "desi-groove" : "punjabi-anthem"
                    )
                  }
                  className={`rounded-full px-2.5 py-1 font-medium transition ${
                    trackId !== "custom"
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-300 hover:text-white"
                  }`}
                  title="Switch live concert beat"
                >
                  {trackId === "desi-groove" ? "Desi Chill" : "Punjabi Dhol"}
                </button>
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition ${
                    trackId === "custom"
                      ? "bg-emerald-400 text-zinc-950"
                      : "text-zinc-300 hover:text-white"
                  }`}
                  title="Load any Karan Aujla or custom MP3/WAV song from your computer"
                >
                  <Upload className="h-3 w-3" />
                  <span>{customTrackName ?? "MP3"}</span>
                </button>
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleCustomAudioFile}
                  className="hidden"
                />
              </div>

              <button
                type="button"
                onClick={toggleAudioMute}
                className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.06] p-1.5 text-zinc-200 transition hover:bg-white/15"
                title={audioMuted ? "Unmute concert music" : "Mute concert music"}
              >
                {audioMuted ? (
                  <VolumeX className="h-3.5 w-3.5 text-zinc-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
                )}
              </button>
            </>
          )}

          {selectedSeats.length >= 2 && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 transition hover:bg-sky-500/20"
            >
              <GitCompare className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                Compare ({selectedSeats.length})
              </span>
            </button>
          )}

          {cameraMode !== "first-person" ? (
            <button
              type="button"
              onClick={() => enterFirstPersonPreview()}
              disabled={selectedSeats.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>PREVIEW YOUR VIEW</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={returnToSeatingMap}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Back to Map</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Split Workspace: Full-Screen 3D Arena + Responsive Booking Sidebar */}
      <div className="relative flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* 3D Canvas Viewport */}
        <div className="relative flex-1 overflow-hidden">
          <ArenaScene3D
            eventTitle={event.title}
            artistName={event.artist}
            accentColor={event.accentColor}
            seats={seats}
            selectedSeatIds={activeSelectionIds}
            hoveredSeatId={hoveredInfo?.seat.id ?? null}
            cameraMode={cameraMode}
            cameraSpec={cameraSpec}
            previewSeat={previewSeat}
            fpFov={fpFov}
            resetLookNonce={resetLookNonce}
            liveShowActive={liveShowActive}
            crowdDensity={crowdDensity}
            onFpFovChange={setFpFov}
            onHoverSeat={handleHoverSeat}
            onSelectSeat={handleSelectSeat}
          />

          {/* Orbit / Arena Controls Overlay */}
          {cameraMode !== "first-person" && (
            <>
              {/* Top-Left Camera Presets + Top-Right Refined Legend */}
              <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3">
                <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl border border-white/12 bg-[#080b12]/84 p-1.5 shadow-xl backdrop-blur-xl">
                  {(
                    [
                      { id: "overview", label: "Overview", icon: Maximize2 },
                      { id: "perspective", label: "Perspective", icon: Compass },
                      { id: "top-down", label: "Top-Down", icon: Layers },
                      { id: "stage", label: "Stage View", icon: Sparkles },
                    ] as const
                  ).map((preset) => {
                    const Icon = preset.icon;
                    const active =
                      cameraMode === preset.id && !activeSectionId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setPresetView(preset.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "bg-white text-zinc-950 shadow-sm"
                            : "text-zinc-300 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={selectedSeats.length === 0}
                    onClick={() => enterFirstPersonPreview()}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/15 disabled:cursor-not-allowed disabled:text-zinc-600"
                    title="Jump to First-Person Seat View"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Seat View</span>
                  </button>

                  <div className="mx-0.5 h-4 w-px bg-white/12" />

                  <button
                    type="button"
                    onClick={returnToSeatingMap}
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-zinc-300 transition hover:bg-white/10 hover:text-white"
                    title="Reset Camera"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Refined Architectural Category Legend */}
                <div className="pointer-events-auto hidden items-center gap-3 rounded-2xl border border-white/12 bg-[#080b12]/84 px-3.5 py-2 text-[11px] text-zinc-300 shadow-xl backdrop-blur-xl xl:flex">
                  {event.sections.map((sec) => (
                    <span key={sec.id} className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: CATEGORY_COLORS[sec.category],
                        }}
                      />
                      <span>{sec.shortName}</span>
                    </span>
                  ))}
                  <span className="h-3 w-px bg-white/15" />
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FFF7D6]" />
                    Selected
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#222631] ring-1 ring-white/20" />
                    Sold
                  </span>
                </div>
              </div>

              {/* Bottom-Left Section Focus Pills + Quick Pick Toggle */}
              <div className="pointer-events-auto absolute bottom-4 left-4 flex max-w-[calc(100%-2rem)] flex-wrap items-center gap-1.5 rounded-2xl border border-white/12 bg-[#080b12]/88 p-1.5 shadow-xl backdrop-blur-xl">
                <button
                  type="button"
                  onClick={() => setQuickPickOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition ${
                    quickPickOpen
                      ? "bg-amber-400 text-zinc-950"
                      : "border border-amber-400/35 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Quick Pick</span>
                </button>
                <div className="mx-0.5 h-4 w-px bg-white/12" />
                <span className="hidden px-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 sm:inline">
                  Zoom Tier:
                </span>
                {event.sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => focusSection(sec.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-medium transition ${
                      activeSectionId === sec.id
                        ? "bg-white/15 text-white ring-1 ring-white/25"
                        : "text-zinc-300 hover:bg-white/[0.08]"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: sec.color }}
                    />
                    <span>{sec.shortName}</span>
                    <span className="font-mono text-[10px] text-zinc-400">
                      ${sec.price}
                    </span>
                  </button>
                ))}
              </div>

              <QuickPickDrawer
                open={quickPickOpen}
                sections={event.sections}
                seats={seats}
                selectedSeatIds={activeSelectionIds}
                onClose={() => setQuickPickOpen(false)}
                onToggleSeat={handleSelectSeat}
                onZoomToSeat={zoomToSeat}
                onPreviewSeat={(s) => enterFirstPersonPreview(s)}
                onFocusSection={focusSection}
              />

              {/* Floating Preview Prompt when seats are selected */}
              {selectedSeats.length > 0 && (
                <div className="pointer-events-auto absolute bottom-16 left-4 sm:bottom-4 sm:left-auto sm:right-4">
                  <button
                    type="button"
                    onClick={() => enterFirstPersonPreview()}
                    className="group flex items-center gap-2.5 rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500 to-amber-400 px-5 py-3 text-xs font-bold tracking-wide text-zinc-950 shadow-[0_12px_40px_rgba(245,158,11,0.35)] transition hover:scale-[1.02]"
                  >
                    <Eye className="h-4 w-4" />
                    <span>PREVIEW YOUR VIEW</span>
                    <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                  </button>
                </div>
              )}
            </>
          )}

          {/* FIRST-PERSON SEAT PREVIEW HUD */}
          {cameraMode === "first-person" && previewSeat && (
            <FirstPersonHud
              seat={previewSeat}
              selectedSeats={selectedSeats}
              isSeatSelected={activeSelectionIds.includes(previewSeat.id)}
              fpFov={fpFov}
              onFpFovChange={setFpFov}
              onRecenterLook={() => setResetLookNonce((n) => n + 1)}
              onToggleSelectSeat={handleSelectSeat}
              onSwitchPreviewSeat={(s) => enterFirstPersonPreview(s)}
              onOpenCompare={() => setCompareOpen(true)}
              onReturnToMap={returnToSeatingMap}
            />
          )}

          {/* Viewport-Clamped Glass Seat Tooltip */}
          <SeatTooltip
            seat={cameraMode !== "first-person" ? hoveredInfo?.seat ?? null : null}
            x={hoveredInfo?.x ?? 0}
            y={hoveredInfo?.y ?? 0}
            isSelected={
              hoveredInfo
                ? activeSelectionIds.includes(hoveredInfo.seat.id)
                : false
            }
          />

          {/* Toast Feedback */}
          {feedbackToast && (
            <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-[#0d1018]/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md">
              {feedbackToast}
            </div>
          )}
        </div>

        {/* Desktop Sidebar / Mobile Collapsible Bottom Sheet */}
        <BookingSidebar
          event={event}
          selectedSeats={selectedSeats}
          hasHydrated={hasHydrated}
          remainingSec={remainingSec}
          cameraMode={cameraMode}
          previewSeatId={previewSeatId}
          subtotal={subtotal}
          serviceFee={serviceFee}
          taxes={taxes}
          total={total}
          onFocusSection={focusSection}
          onPreviewSeat={(seat) => enterFirstPersonPreview(seat)}
          onRemoveSeat={removeSelectedSeat}
          onClearSelection={clearSelection}
          onOpenCompare={() => setCompareOpen(true)}
          onCheckout={() => router.push("/checkout")}
        />
      </div>

      {/* Seat Comparison Modal */}
      <SeatComparisonModal
        open={compareOpen}
        seats={selectedSeats}
        activePreviewSeatId={
          cameraMode === "first-person" ? previewSeatId : null
        }
        onClose={() => setCompareOpen(false)}
        onPreviewSeat={(seat) => enterFirstPersonPreview(seat)}
        onRemoveSeat={(seatId) => removeSelectedSeat(seatId)}
      />
    </div>
  );
}
