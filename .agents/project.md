# PROJECT: IMMERSIVE 3D EVENT TICKET BOOKING PLATFORM

## 1. PROJECT VISION

Build a premium, fully interactive, immersive event ticket-purchasing platform where users can explore an event venue in 3D, select individual seats, and preview the actual stage view from their chosen seats before purchasing tickets.

The primary goal is to eliminate the uncertainty of traditional ticket booking.

Traditional ticket-booking platforms provide flat 2D seating charts, basic seat categories, and static images. We want to go significantly further.

Users should be able to:
- Explore the entire event venue through an interactive 3D environment.
- Rotate, zoom, pan, and navigate around the venue.
- Select individual seats directly from a 3D seating layout.
- Preview the actual stage perspective from the selected seat.
- Switch between an overhead seating view and a realistic first-person seat view.
- Compare different seating positions before making a decision.
- See live seat availability and dynamic ticket pricing.
- Complete a seamless ticket-booking and checkout experience.

This should feel like a combination of an advanced 3D architectural visualization, an immersive gaming experience, and a professional ticket-booking platform.

**Do not build a basic ticket-booking website. Build an immersive event discovery and seat-selection experience.**

---

## 2. DESIGN DIRECTION

Create a premium, modern, cinematic interface.

Visual inspiration:
- Apple: minimalism, typography, refined interactions.
- Figma: intuitive controls and interaction patterns.
- Unreal Engine: realistic 3D environment and spatial experience.
- Airbnb: polished discovery and booking experience.
- Premium concert and event websites: cinematic imagery and atmosphere.

Design requirements:
- Dark premium interface.
- Deep black and charcoal backgrounds.
- Subtle gradients and atmospheric lighting.
- High-quality typography.
- Smooth transitions and animations.
- Glassmorphism used selectively.
- Clean spacing and consistent alignment.
- Clear visual hierarchy.
- Responsive design for desktop, tablet, and mobile.

Avoid:
- Generic AI-generated website designs.
- Excessive gradients.
- Unnecessary cards everywhere.
- Overloaded dashboards.
- Cartoon-like 3D environments.
- Excessive animations that affect usability.

The experience must look like a professionally designed commercial product.

---

## 3. CORE APPLICATION STRUCTURE

Create the following pages and experiences.

### A. Landing Page

Build a cinematic event discovery homepage.

Include:
- Premium hero section with an immersive event background.
- Headline: "Don't Just Choose Your Seat. Experience It."
- Supporting text explaining the 3D seat-preview technology.
- Explore Events CTA.
- Featured upcoming concerts, sports events, theatre performances, and live shows.
- Event categories.
- Popular venues.
- How the immersive seat-selection experience works.
- Featured events with date, location, venue, and starting price.
- Responsive navigation and footer.

Add subtle entrance animations and interactive hover effects.

### B. Event Details Page

When users select an event, display:

- Event name and promotional artwork.
- Artist, performer, or event information.
- Date and time.
- Venue name and location.
- Event description.
- Available ticket categories.
- Ticket price ranges.
- Event policies.
- Explore 3D Venue button.

The primary CTA should launch the immersive seating experience.

### C. Immersive 3D Venue Experience

THIS IS THE MOST IMPORTANT PART OF THE APPLICATION.

Build a fully interactive 3D event venue using Three.js with React Three Fiber.

Do not use a static image as a substitute for the 3D environment.

The 3D venue should contain:

- A realistic stage.
- Large LED screens.
- Stage lighting.
- Speakers and performance equipment.
- Seating sections.
- Individual seat objects.
- Aisles and walkways.
- Venue floor.
- Upper and lower seating levels where appropriate.
- Clearly defined VIP, premium, standard, and general admission areas.

The venue should resemble a real concert or event arena.

#### Camera Controls

Allow users to:
- Rotate the camera around the venue.
- Zoom in and out.
- Pan across the seating sections.
- Reset the camera position.
- Switch between top-down and perspective views.
- Focus on a selected seating section.

Use smooth camera transitions.

Prevent the camera from entering restricted areas or getting stuck inside the geometry.

#### Interactive Seating

Every individual seat must be interactive.

Implement the following seat states:

- Available: green or neutral.
- Selected: bright blue or accent color.
- Reserved: amber.
- Sold: muted grey.
- Unavailable: disabled.

When users hover over a seat:
- Highlight the seat.
- Display a tooltip.
- Show the section name.
- Show row and seat number.
- Display ticket price.
- Show availability.

When users click a seat:
- Select it.
- Highlight it visually.
- Update the booking summary.
- Show its exact position within the venue.

Support selecting multiple seats, subject to event booking rules.

Add a section navigation panel to quickly jump between seating zones.

### D. REALISTIC FIRST-PERSON SEAT VIEW

This is the platform's most important differentiating feature.

When a user selects a seat, provide an option:

"Preview Your View"

When clicked:

1. Transition the camera smoothly to the selected seat's exact coordinates.
2. Position the camera at realistic seated eye height.
3. Orient the camera toward the stage.
4. Render the stage from that exact perspective.
5. Show realistic distances, viewing angles, and potential obstructions.
6. Allow users to look around from the selected position.
7. Provide a return-to-seating-map action.

The first-person preview must use the actual 3D venue geometry and camera position, not a generic image.

Implement:
- Realistic seated camera height.
- Correct camera orientation.
- Stage visibility.
- Approximate distance-to-stage indicator.
- Left/right viewing angle.
- Optional field-of-view adjustment.
- Smooth transition between overhead and first-person modes.

If a seat has a restricted view, visually communicate that.

Important: Do not claim physically accurate real-world views unless the venue geometry and seat coordinates have been calibrated using actual venue data. For demo venues, use clearly labeled simulated geometry.

### E. Seating Comparison

Allow users to compare two or more seats.

Display:
- Seat section.
- Row and seat number.
- Ticket price.
- Distance from stage.
- Viewing angle.
- First-person preview.

Make it easy to switch between selected seats and compare their perspectives.

### F. Booking Summary

Create a persistent booking summary panel.

Display:
- Event name.
- Selected seats.
- Seat categories.
- Individual ticket prices.
- Quantity.
- Subtotal.
- Applicable taxes and fees.
- Final total.

Update everything immediately when seats are selected or removed.

Include a clear Continue to Checkout CTA.

### G. Checkout

Build a professional checkout flow.

Include:
- Customer details.
- Email and phone number.
- Selected event information.
- Selected seats.
- Price breakdown.
- Payment method selection.
- Order confirmation.

Implement a payment-provider abstraction so Razorpay or Stripe can be integrated later.

For development, provide a simulated payment flow without charging real money.

After successful demo checkout:
- Generate a unique booking reference.
- Mark seats as booked.
- Display booking confirmation.
- Provide a downloadable ticket with a QR code.

Do not mark seats as sold until the booking is successfully confirmed.

---

## 4. ADMIN DASHBOARD

Build an admin interface for managing the platform.

Features:
- Create and manage events.
- Add venues.
- Configure seating sections.
- Define seat rows and individual seat positions.
- Set ticket prices.
- Update seat availability.
- View bookings.
- View revenue analytics.
- Manage customers.
- Configure event dates and booking limits.

For the initial implementation, support at least one fully configured sample venue.

---

## 5. TECHNICAL ARCHITECTURE

Use a modern, maintainable full-stack architecture.

### Frontend
- Next.js with React.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Three.js.
- React Three Fiber.
- @react-three/drei.
- Framer Motion.
- Zustand for application state.

### Backend
- Next.js API routes or a dedicated Node.js backend.
- TypeScript.
- PostgreSQL.
- Prisma ORM.
- REST APIs for events, venues, seats, bookings, and payments.

### Supporting Libraries
- React Three Fiber for 3D rendering.
- Drei for camera controls and 3D utilities.
- QR code generation for tickets.
- Zod for validation.

Use modular architecture and reusable components.

---

## 6. DATABASE DESIGN

Create the following entities:

### Users
- id
- name
- email
- phone
- passwordHash
- role
- createdAt

### Events
- id
- name
- description
- category
- eventDate
- startTime
- venueId
- bannerImage
- status

### Venues
- id
- name
- location
- capacity
- 3dModelUrl
- configuration

### SeatingSections
- id
- venueId
- name
- category
- price
- configuration

### Seats
- id
- sectionId
- rowNumber
- seatNumber
- positionX
- positionY
- positionZ
- rotation
- status

### Bookings
- id
- userId
- eventId
- bookingReference
- totalAmount
- paymentStatus
- bookingStatus
- createdAt

### BookingSeats
- id
- bookingId
- seatId
- price

### Payments
- id
- bookingId
- provider
- transactionReference
- amount
- status

Use proper relationships, indexes, constraints, and transaction handling.

A seat must not be booked by two customers simultaneously.

Implement temporary seat reservations with expiration and atomic booking confirmation.

---

## 7. REAL-TIME FUNCTIONALITY

Implement real-time seat availability.

If one customer selects and temporarily reserves a seat:
- Other users should see that seat as temporarily reserved.
- The seat should become unavailable for other bookings.
- If the reservation expires, release the seat.
- When a booking is confirmed, mark the seat as sold.

Use WebSockets or Socket.IO for real-time updates.

Implement server-side validation to prevent double bookings.

---

## 8. 3D IMPLEMENTATION DETAILS

The 3D experience must be functional, not decorative.

Important implementation requirements:

1. Create the venue using reusable 3D components.
2. Represent each seat using an individual mesh or an efficient instanced mesh with individual seat interaction.
3. Maintain a mapping between 3D seat objects and database seat IDs.
4. Store accurate 3D coordinates for every seat.
5. Derive the first-person camera position from the selected seat's coordinates and orientation.
6. Use raycasting for seat selection.
7. Optimize rendering for large seating capacities.
8. Use shadows, materials, lighting, and realistic stage geometry.
9. Implement loading states and error boundaries.
10. Dynamically load the 3D experience to avoid server-side rendering issues.

Use InstancedMesh where appropriate to support thousands of seats without degrading performance.

Provide realistic demo geometry if actual venue CAD or 3D models are unavailable.

Do not make fake claims about exact real-world seating views.

---

## 9. USER EXPERIENCE DETAILS

Pay special attention to the interaction flow.

Example:

User opens the platform
→ Explores upcoming events
→ Selects a concert
→ Opens event details
→ Clicks Explore 3D Venue
→ Enters immersive 3D environment
→ Rotates and explores the venue
→ Selects a seating section
→ Chooses individual seats
→ Clicks Preview Your View
→ Experiences the stage from the selected seat
→ Compares another seat
→ Confirms preferred seats
→ Proceeds to checkout
→ Completes payment simulation
→ Receives a digital ticket with QR code.

Every interaction should work.

Do not create buttons that are only decorative.

---

## 10. PERFORMANCE AND RESPONSIVENESS

The application should:
- Load the 3D environment efficiently.
- Use optimized geometry and materials.
- Support lazy loading.
- Use efficient rendering and instancing.
- Avoid unnecessary React re-renders.
- Work on modern desktop browsers.
- Provide an adapted experience on mobile.
- Display meaningful loading indicators.
- Handle unavailable or expired seats gracefully.

For mobile devices, provide touch-based orbit controls and an optimized seat-selection interface.

---

## 11. SAMPLE DEMO DATA

Create a complete sample event to demonstrate the experience.

Event: THE ULTIMATE LIVE CONCERT

Venue: Immersive Arena

Include:
- Main stage.
- VIP seating.
- Premium seating.
- Standard seating.
- General admission floor.
- Multiple seating rows.
- Individual seats with unique IDs.
- Different pricing tiers.
- A mixture of available and sold seats.

The sample venue must be fully interactive.

Use plausible stage and seat dimensions to create a believable simulated environment.

---

## 12. DEVELOPMENT EXECUTION PLAN

Work through the project in the following order.

Phase 1: Foundation
- Set up the project.
- Configure the frontend and backend.
- Create the database schema.
- Build the application shell and navigation.

Phase 2: 3D Venue
- Create the venue geometry.
- Add seating sections.
- Generate individual seats.
- Implement camera controls.
- Implement seat selection and hover states.

Phase 3: Immersive Preview
- Implement first-person camera positioning.
- Add realistic stage perspectives.
- Build the seat preview interaction.
- Implement seat comparison.

Phase 4: Booking
- Build the booking summary.
- Implement seat reservations.
- Add checkout.
- Implement simulated payments.
- Generate QR tickets.

Phase 5: Admin
- Build event management.
- Build venue and seat configuration.
- Add booking management.

Phase 6: Testing and Refinement
- Test the entire booking flow.
- Test seat reservation conflicts.
- Test first-person camera positioning.
- Test different screen sizes.
- Optimize 3D performance.
- Fix all functional and visual issues.

---

## 13. IMPORTANT INSTRUCTIONS FOR THE AI CODING AGENT

You are acting as a senior full-stack engineer, 3D graphics engineer, product designer, and software architect.

Do not simply generate a landing page or a static prototype.

Build the actual application.

Before implementation:
1. Analyze the project requirements.
2. Design the application architecture.
3. Define the folder structure.
4. Identify the major components and data flows.
5. Plan the 3D rendering and seat-selection architecture.

Then start implementing.

Work directly inside the project workspace.

Create all required files and install the necessary dependencies.

Do not stop after creating the initial UI.

Run the application, inspect it in the browser, test the major user journeys, and fix issues.

If a feature cannot be implemented fully because an external service or credential is unavailable, create a working local implementation or mock service with a clear integration boundary.

Prioritize the actual 3D seat-selection and first-person viewing functionality over decorative features.

The final result should be a polished, working, end-to-end immersive ticket-booking platform that can be demonstrated to real users.

**FINAL SUCCESS CRITERION: A user must be able to select an individual seat in a 3D venue, transition into a realistic first-person perspective from that exact seat, see the stage from that position, and purchase that seat through a functioning booking workflow.**