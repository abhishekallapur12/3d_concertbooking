"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Booking,
  BookingSeatSnapshot,
  CustomerDetails,
  EventItem,
  PaymentMethod,
  Seat,
  SeatingSection,
  Venue,
} from "@/types";
import { SEED_EVENTS, SEED_VENUES } from "@/lib/seedData";
import {
  computeSeatViewMetrics,
  generateArenaSeats,
  getDefaultSections,
} from "@/lib/venueGenerator";

export type SeatOverride = {
  status: Seat["status"];
  reservedUntil?: number;
};

interface BookingStoreState {
  events: EventItem[];
  venues: Venue[];
  /** Lightweight per-event seat status overrides persisted to localStorage */
  seatOverrides: Record<string, Record<string, SeatOverride>>;
  /** Currently active event in the 3D explorer / checkout */
  activeEventId: string;
  /** Selected seat IDs for the active event */
  selectedSeatIds: string[];
  /** Reservation expiry timestamp (epoch ms) for current hold */
  holdExpiresAt: number | null;
  /** Confirmed & cancelled bookings */
  bookings: Booking[];
  /** Hydration flag */
  hasHydrated: boolean;

  setHasHydrated: (v: boolean) => void;
  setActiveEvent: (eventId: string) => void;
  getEventById: (eventId: string) => EventItem | undefined;
  getSeatsForEvent: (eventId: string) => Seat[];

  toggleSeatSelection: (eventId: string, seatId: string) => void;
  clearSelection: () => void;
  removeSelectedSeat: (seatId: string) => void;
  expireStaleReservations: (eventId: string) => void;

  /** Atomic local confirmation with double-booking prevention */
  confirmBooking: (params: {
    eventId: string;
    customer: CustomerDetails;
    paymentMethod: PaymentMethod;
    provider: Booking["paymentProvider"];
  }) => { ok: true; booking: Booking } | { ok: false; error: string };

  /** Admin operations */
  createEvent: (
    input: Omit<EventItem, "id" | "slug" | "sections" | "priceRange"> & {
      priceMultiplier?: number;
    }
  ) => EventItem;
  updateSectionPrice: (
    eventId: string,
    sectionId: string,
    newPrice: number
  ) => void;
  setSeatStatusAdmin: (
    eventId: string,
    seatId: string,
    status: Seat["status"]
  ) => void;
  cancelBookingAdmin: (bookingId: string) => void;
  resetDemoData: () => void;
}

const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes hold

// In-memory cache of base generated seats per eventId + seedOffset
const baseSeatCache = new Map<string, Seat[]>();

function buildSeatsWithOverrides(
  event: EventItem,
  overrides: Record<string, SeatOverride> | undefined,
  eventIndex: number
): Seat[] {
  let base = baseSeatCache.get(event.id);
  if (!base) {
    base = generateArenaSeats(event.id, event.sections, eventIndex + 1);
    baseSeatCache.set(event.id, base);
  }
  const sectionPriceMap = new Map(event.sections.map((s) => [s.id, s.price]));
  const now = Date.now();

  return base.map((seat) => {
    const ov = overrides?.[seat.id];
    const currentPrice = sectionPriceMap.get(seat.sectionId) ?? seat.price;
    let status = ov ? ov.status : seat.status;
    let reservedUntil = ov?.reservedUntil;

    if (status === "reserved" && reservedUntil && reservedUntil < now) {
      status = "available";
      reservedUntil = undefined;
    }

    return {
      ...seat,
      price: currentPrice,
      status,
      reservedUntil,
    };
  });
}

export const useBookingStore = create<BookingStoreState>()(
  persist(
    (set, get) => ({
      events: SEED_EVENTS,
      venues: SEED_VENUES,
      seatOverrides: {},
      activeEventId: SEED_EVENTS[0].id,
      selectedSeatIds: [],
      holdExpiresAt: null,
      bookings: [],
      hasHydrated: false,

      setHasHydrated: (v) => set({ hasHydrated: v }),

      setActiveEvent: (eventId) => {
        const current = get().activeEventId;
        if (current !== eventId) {
          set({
            activeEventId: eventId,
            selectedSeatIds: [],
            holdExpiresAt: null,
          });
        }
      },

      getEventById: (eventId) =>
        get().events.find((e) => e.id === eventId || e.slug === eventId),

      getSeatsForEvent: (eventId) => {
        const state = get();
        const idx = state.events.findIndex((e) => e.id === eventId);
        if (idx === -1) return [];
        return buildSeatsWithOverrides(
          state.events[idx],
          state.seatOverrides[eventId],
          idx
        );
      },

      toggleSeatSelection: (eventId, seatId) => {
        const state = get();
        const seats = state.getSeatsForEvent(eventId);
        const seat = seats.find((s) => s.id === seatId);
        if (!seat) return;

        // Only available seats can be newly selected; already-selected seats can be deselected
        const isAlreadySelected =
          state.activeEventId === eventId &&
          state.selectedSeatIds.includes(seatId);

        if (isAlreadySelected) {
          const next = state.selectedSeatIds.filter((id) => id !== seatId);
          set({
            selectedSeatIds: next,
            holdExpiresAt: next.length > 0 ? state.holdExpiresAt : null,
          });
          return;
        }

        if (seat.status !== "available") return;

        const baseSelected =
          state.activeEventId === eventId ? state.selectedSeatIds : [];
        if (baseSelected.length >= 8) {
          // Cap single transaction at 8 seats for clean demo ergonomics
          return;
        }

        const nextSelected = [...baseSelected, seatId];
        set({
          activeEventId: eventId,
          selectedSeatIds: nextSelected,
          holdExpiresAt: Date.now() + HOLD_DURATION_MS,
        });
      },

      removeSelectedSeat: (seatId) => {
        const next = get().selectedSeatIds.filter((id) => id !== seatId);
        set({
          selectedSeatIds: next,
          holdExpiresAt: next.length > 0 ? get().holdExpiresAt : null,
        });
      },

      clearSelection: () => set({ selectedSeatIds: [], holdExpiresAt: null }),

      expireStaleReservations: (eventId) => {
        const state = get();
        const eventOv = state.seatOverrides[eventId];
        if (!eventOv) return;
        const now = Date.now();
        let changed = false;
        const updated: Record<string, SeatOverride> = {};
        for (const [sid, ov] of Object.entries(eventOv)) {
          if (
            ov.status === "reserved" &&
            ov.reservedUntil &&
            ov.reservedUntil < now
          ) {
            updated[sid] = { status: "available" };
            changed = true;
          } else {
            updated[sid] = ov;
          }
        }
        if (changed) {
          set({
            seatOverrides: {
              ...state.seatOverrides,
              [eventId]: updated,
            },
          });
        }
      },

      confirmBooking: ({ eventId, customer, paymentMethod, provider }) => {
        const state = get();
        const event = state.getEventById(eventId);
        if (!event) {
          return { ok: false, error: "Event not found." };
        }
        const selectedIds = state.selectedSeatIds;
        if (selectedIds.length === 0) {
          return { ok: false, error: "No seats selected." };
        }

        const seats = state.getSeatsForEvent(event.id);
        const seatMap = new Map(seats.map((s) => [s.id, s]));

        // Atomic double-booking check
        const chosenSeats: Seat[] = [];
        for (const id of selectedIds) {
          const s = seatMap.get(id);
          if (!s) {
            return { ok: false, error: `Seat ${id} no longer exists.` };
          }
          if (s.status !== "available") {
            return {
              ok: false,
              error: `Seat ${s.label} is no longer available (${s.status}). Please choose another seat.`,
            };
          }
          chosenSeats.push(s);
        }

        const subtotal = chosenSeats.reduce((sum, s) => sum + s.price, 0);
        const serviceFee = Math.round(subtotal * 0.12);
        const taxes = Math.round((subtotal + serviceFee) * 0.08);
        const total = subtotal + serviceFee + taxes;

        const bookingId = `VNT-${Math.random()
          .toString(36)
          .slice(2, 8)
          .toUpperCase()}`;

        const seatSnapshots: BookingSeatSnapshot[] = chosenSeats.map((s) => {
          const m = computeSeatViewMetrics(s);
          return {
            seatId: s.id,
            label: s.label,
            sectionId: s.sectionId,
            sectionName: s.sectionName,
            category: s.category,
            row: s.row,
            number: s.number,
            price: s.price,
            distanceMeters: m.distanceMeters,
            horizontalAngleDeg: m.horizontalAngleDeg,
          };
        });

        const qrPayload = JSON.stringify({
          bookingId,
          eventId: event.id,
          event: event.title,
          venue: event.venueName,
          date: event.date,
          holder: customer.fullName,
          seats: seatSnapshots.map((s) => s.label),
          verified: true,
        });

        const booking: Booking = {
          id: bookingId,
          eventId: event.id,
          eventTitle: event.title,
          artist: event.artist,
          venueName: event.venueName,
          eventDate: event.date,
          eventTime: event.time,
          customer,
          paymentMethod,
          paymentProvider: provider,
          seats: seatSnapshots,
          subtotal,
          serviceFee,
          taxes,
          total,
          status: "confirmed",
          createdAt: new Date().toISOString(),
          qrPayload,
        };

        const currentOverrides = state.seatOverrides[event.id] ?? {};
        const nextEventOverrides: Record<string, SeatOverride> = {
          ...currentOverrides,
        };
        for (const s of chosenSeats) {
          nextEventOverrides[s.id] = { status: "sold" };
        }

        set({
          seatOverrides: {
            ...state.seatOverrides,
            [event.id]: nextEventOverrides,
          },
          bookings: [booking, ...state.bookings],
          selectedSeatIds: [],
          holdExpiresAt: null,
        });

        return { ok: true, booking };
      },

      createEvent: (input) => {
        const slugBase = input.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        const id = `${slugBase || "event"}-${Date.now().toString(36).slice(-4)}`;
        const sections: SeatingSection[] = getDefaultSections(
          input.priceMultiplier ?? 1
        );
        const prices = sections.map((s) => s.price);
        const newEvent: EventItem = {
          id,
          slug: id,
          title: input.title,
          subtitle: input.subtitle,
          artist: input.artist,
          category: input.category,
          date: input.date,
          time: input.time,
          venueId: input.venueId,
          venueName: input.venueName,
          location: input.location,
          description: input.description,
          highlights: input.highlights,
          bannerGradient: input.bannerGradient,
          accentColor: input.accentColor,
          featured: input.featured,
          sections,
          priceRange: {
            min: Math.min(...prices),
            max: Math.max(...prices),
          },
        };
        set((state) => ({
          events: [newEvent, ...state.events],
        }));
        return newEvent;
      },

      updateSectionPrice: (eventId, sectionId, newPrice) => {
        const sanitized = Math.max(10, Math.round(newPrice));
        set((state) => ({
          events: state.events.map((ev) => {
            if (ev.id !== eventId) return ev;
            const sections = ev.sections.map((sec) =>
              sec.id === sectionId ? { ...sec, price: sanitized } : sec
            );
            const prices = sections.map((s) => s.price);
            return {
              ...ev,
              sections,
              priceRange: {
                min: Math.min(...prices),
                max: Math.max(...prices),
              },
            };
          }),
        }));
      },

      setSeatStatusAdmin: (eventId, seatId, status) => {
        set((state) => {
          const prev = state.seatOverrides[eventId] ?? {};
          const nextOverrides: Record<string, SeatOverride> = {
            ...prev,
            [seatId]: {
              status,
              reservedUntil:
                status === "reserved"
                  ? Date.now() + HOLD_DURATION_MS
                  : undefined,
            },
          };
          const filteredSelection =
            status !== "available" && state.activeEventId === eventId
              ? state.selectedSeatIds.filter((id) => id !== seatId)
              : state.selectedSeatIds;
          return {
            seatOverrides: {
              ...state.seatOverrides,
              [eventId]: nextOverrides,
            },
            selectedSeatIds: filteredSelection,
          };
        });
      },

      cancelBookingAdmin: (bookingId) => {
        const state = get();
        const booking = state.bookings.find((b) => b.id === bookingId);
        if (!booking || booking.status === "cancelled") return;

        const prevOv = state.seatOverrides[booking.eventId] ?? {};
        const nextOv = { ...prevOv };
        for (const s of booking.seats) {
          nextOv[s.seatId] = { status: "available" };
        }

        set({
          seatOverrides: {
            ...state.seatOverrides,
            [booking.eventId]: nextOv,
          },
          bookings: state.bookings.map((b) =>
            b.id === bookingId ? { ...b, status: "cancelled" } : b
          ),
        });
      },

      resetDemoData: () => {
        baseSeatCache.clear();
        set({
          events: SEED_EVENTS,
          venues: SEED_VENUES,
          seatOverrides: {},
          activeEventId: SEED_EVENTS[0].id,
          selectedSeatIds: [],
          holdExpiresAt: null,
          bookings: [],
        });
      },
    }),
    {
      name: "vantage-3d-tickets-storage-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        events: state.events,
        seatOverrides: state.seatOverrides,
        activeEventId: state.activeEventId,
        selectedSeatIds: state.selectedSeatIds,
        holdExpiresAt: state.holdExpiresAt,
        bookings: state.bookings,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
