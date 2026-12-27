export type EventCategory = "concerts" | "sports" | "theatre" | "live";

export type SeatCategoryId = "vip" | "premium" | "standard" | "upper" | "floor";

export type SeatStatus = "available" | "selected" | "reserved" | "sold" | "unavailable";

export interface SeatingSection {
  id: string;
  name: string;
  shortName: string;
  category: SeatCategoryId;
  price: number;
  color: string;
  description: string;
  elevationLabel: string;
  focusPosition: [number, number, number];
  focusTarget: [number, number, number];
}

export interface Seat {
  id: string;
  eventId: string;
  sectionId: string;
  sectionName: string;
  category: SeatCategoryId;
  row: string;
  number: number;
  label: string; // e.g. "VIP-A-12"
  price: number;
  status: Exclude<SeatStatus, "selected">;
  /** World coordinates of the seat base in the 3D arena */
  position: [number, number, number];
  /** Y-axis rotation (radians) so seat faces the stage */
  rotationY: number;
  /** Eye height offset above seat position (seated ~1.15m, standing ~1.65m) */
  eyeOffsetY: number;
  /** Optional reservation expiry epoch ms */
  reservedUntil?: number;
}

export interface SeatViewMetrics {
  distanceMeters: number;
  distanceFeet: number;
  horizontalAngleDeg: number;
  verticalAngleDeg: number;
  visibilityScore: number;
  sightlineSummary: string;
  obstructionNote: string;
  eyePosition: [number, number, number];
  lookAtTarget: [number, number, number];
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  country: string;
  capacity: number;
  tagline: string;
  description: string;
  imageGradient: string;
  stageTheme: "concert" | "arena-show" | "symphony" | "championship";
  accentColor: string;
}

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  artist: string;
  category: EventCategory;
  date: string;
  time: string;
  venueId: string;
  venueName: string;
  location: string;
  description: string;
  highlights: string[];
  bannerGradient: string;
  accentColor: string;
  featured: boolean;
  priceRange: { min: number; max: number };
  sections: SeatingSection[];
}

export interface CustomerDetails {
  fullName: string;
  email: string;
  phone: string;
}

export type PaymentMethod = "card" | "upi" | "apple_pay";

export interface BookingSeatSnapshot {
  seatId: string;
  label: string;
  sectionId: string;
  sectionName: string;
  category: SeatCategoryId;
  row: string;
  number: number;
  price: number;
  distanceMeters: number;
  horizontalAngleDeg: number;
}

export interface Booking {
  id: string; // e.g. VNT-8F3A21
  eventId: string;
  eventTitle: string;
  artist: string;
  venueName: string;
  eventDate: string;
  eventTime: string;
  customer: CustomerDetails;
  paymentMethod: PaymentMethod;
  paymentProvider: "demo_stripe" | "demo_razorpay" | "demo_wallet";
  seats: BookingSeatSnapshot[];
  subtotal: number;
  serviceFee: number;
  taxes: number;
  total: number;
  status: "confirmed" | "cancelled";
  createdAt: string;
  qrPayload: string;
}

export type CameraMode =
  | "orbit"
  | "overview"
  | "perspective"
  | "top-down"
  | "stage"
  | "first-person";
