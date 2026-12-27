"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, CheckCircle2, MapPin, Calendar, Eye, Printer } from "lucide-react";
import type { Booking } from "@/types";
import { CATEGORY_COLORS } from "@/lib/venueGenerator";

export function QrTicketCard({ booking }: { booking: Booking }) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(booking.qrPayload, {
      width: 240,
      margin: 2,
      color: {
        dark: "#09090b",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [booking.qrPayload]);

  const handleDownloadTicket = async () => {
    if (!qrDataUrl) return;
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 620;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Dark obsidian ticket background
      const grad = ctx.createLinearGradient(0, 0, 1080, 620);
      grad.addColorStop(0, "#090b10");
      grad.addColorStop(0.55, "#111522");
      grad.addColorStop(1, "#090b10");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 620);

      // Subtle border
      ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, 1040, 580);

      // Top accent strip
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(20, 20, 1040, 8);

      // Brand
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("VANTAGE  //  VERIFIED DIGITAL PASS", 56, 78);

      ctx.fillStyle = "#a1a1aa";
      ctx.font = "18px monospace";
      ctx.fillText(`BOOKING ID: ${booking.id}`, 56, 112);

      // Event Title
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px sans-serif";
      ctx.fillText(booking.eventTitle.slice(0, 34), 56, 178);

      ctx.fillStyle = "#e4e4e7";
      ctx.font = "24px sans-serif";
      ctx.fillText(booking.artist, 56, 218);

      // Event details
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "20px sans-serif";
      ctx.fillText(`${booking.venueName}  •  ${booking.eventDate}  •  ${booking.eventTime}`, 56, 266);

      // Divider
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(56, 300);
      ctx.lineTo(720, 300);
      ctx.stroke();

      // Seats
      ctx.fillStyle = "#f59e0b";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`SEATS (${booking.seats.length})`, 56, 340);

      booking.seats.slice(0, 4).forEach((s, idx) => {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 22px monospace";
        ctx.fillText(
          `${s.label}  —  ${s.sectionName} (${s.distanceMeters}m to stage)`,
          56,
          380 + idx * 36
        );
      });
      if (booking.seats.length > 4) {
        ctx.fillStyle = "#a1a1aa";
        ctx.font = "18px sans-serif";
        ctx.fillText(`+ ${booking.seats.length - 4} additional seats`, 56, 526);
      }

      // Holder & Total
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "18px sans-serif";
      ctx.fillText(
        `Holder: ${booking.customer.fullName}   |   Total Paid: $${booking.total}`,
        56,
        564
      );

      // QR Panel on right
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(770, 120, 250, 250);

      const img = new Image();
      img.src = qrDataUrl;
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
      });
      ctx.drawImage(img, 780, 130, 230, 230);

      ctx.fillStyle = "#d4d4d8";
      ctx.font = "16px monospace";
      ctx.fillText("SCAN AT VENUE GATE", 795, 405);
      ctx.fillStyle = "#71717a";
      ctx.font = "14px sans-serif";
      ctx.fillText("Simulated Demo Ticket", 820, 432);

      const link = document.createElement("a");
      link.download = `VANTAGE-${booking.id}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  const isCancelled = booking.status === "cancelled";

  return (
    <div
      className={`overflow-hidden rounded-3xl border bg-[#0c0e15] shadow-2xl ${
        isCancelled
          ? "border-red-500/30 opacity-75"
          : "border-white/10"
      }`}
    >
      <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-cyan-400 to-violet-400" />
      <div className="grid gap-6 p-6 md:grid-cols-[1fr_220px] md:p-8">
        <div className="flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isCancelled
                    ? "bg-red-500/15 text-red-300"
                    : "bg-emerald-500/15 text-emerald-300"
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {isCancelled ? "CANCELLED & RELEASED" : "CONFIRMED PASS"}
              </span>
              <span className="font-mono text-xs text-zinc-400">
                #{booking.id}
              </span>
            </div>
            <h3 className="text-2xl font-bold tracking-tight text-white">
              {booking.eventTitle}
            </h3>
            <p className="text-sm font-medium text-amber-300/90">
              {booking.artist}
            </p>
          </div>

          <div className="grid gap-3 text-xs text-zinc-300 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-zinc-400" />
              <span>{booking.venueName}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-zinc-400" />
              <span>
                {booking.eventDate} · {booking.eventTime}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Reserved Seats ({booking.seats.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {booking.seats.map((seat) => (
                <div
                  key={seat.seatId}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[seat.category] }}
                  />
                  <span className="font-mono font-semibold text-white">
                    {seat.label}
                  </span>
                  <span className="text-zinc-400">
                    Row {seat.row} · #{seat.number}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-cyan-300">
                    <Eye className="h-3 w-3" />
                    {seat.distanceMeters}m
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-4 text-xs text-zinc-400">
            <div>
              <span>Ticket Holder: </span>
              <span className="font-medium text-zinc-100">
                {booking.customer.fullName}
              </span>
              <span className="mx-2 text-zinc-600">|</span>
              <span>Total Paid: </span>
              <span className="font-mono font-semibold text-white">
                ${booking.total}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTicket}
                disabled={downloading || !qrDataUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {downloading ? "Exporting..." : "Download Ticket PNG"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>
        </div>

        {/* Right QR Code Stub */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center">
          {qrDataUrl ? (
            <div className="rounded-xl bg-white p-2.5 shadow-lg">
              <img
                src={qrDataUrl}
                alt={`QR Code for ${booking.id}`}
                className="h-36 w-36"
              />
            </div>
          ) : (
            <div className="flex h-40 w-40 items-center justify-center rounded-xl bg-zinc-900 text-xs text-zinc-500">
              Generating QR...
            </div>
          )}
          <span className="mt-3 font-mono text-xs font-semibold tracking-wider text-white">
            {booking.id}
          </span>
          <span className="mt-1 text-[10px] uppercase tracking-widest text-zinc-500">
            Scan at Arena Gate
          </span>
        </div>
      </div>
    </div>
  );
}
