# SalonX — Remaining TODOs (Canonical)

This file is the **canonical remaining list** derived from the "SalonX – COMPLETE FINAL TODO LIST".

Rule:
- **Only one source of truth:** keep unfinished work here until it’s truly done.
- When done, move the exact bullet(s) to `TODOS_COMPLETED.md`.

---

## 🔥 Phase 1 (Finish Now) — Boss priority

### 1) Core card workflow

- [ ] Card expand → popup workspace open (from appointment card everywhere, consistent)
- [ ] Popup workspace is **single active** across the app (calendar + stylist + client screens unified)

### 2) Pricing system

- [ ] Click any price → edit
- [ ] Confirmation popup before update
- [ ] Instant UI update after change

### 3) Timer system (CRITICAL)

- [ ] Start / pause / stop timer (full UX, not only storage/state)
- [ ] Backend async timer (server-side model + endpoints + persistence)
- [ ] App close/restart → timer resume (verify + polish across all timer types)
- [ ] Timer list UI:
  - [ ] active
  - [ ] paused
  - [ ] completed
- [ ] Timer notification (sound / vibration)

### 4) Services system

- [ ] Show scheduled services (day-wise)
- [ ] “Enhance results” suggestion (end-to-end: UI + data)
- [ ] Set timer from service (service-step → timer binding)

### 5) Products system

- [ ] Add multiple products (confirm UX + persistence end-to-end)
- [ ] Delete product
- [ ] Product image support

### 6) Thumbnail system (NEW)

- [ ] Appointment card corner thumbnail
- [ ] Content priority:
  - [ ] Client photo
  - [ ] Service indicator
  - [ ] Event image (future)
  - [ ] Default avatar
- [ ] Rules:
  - [ ] Optional
  - [ ] Lightweight
  - [ ] Clean UI
  - [ ] Quick visual identification

- [ ] Client create: tap image → upload to Cloudinary → save URL for thumbnails

### 7) Connectivity troubleshooting prompts (NEW)

- [ ] When the app can't connect to the API, show clear prompts:
  - [ ] Check Wi‑Fi / internet connection
  - [ ] Close the app/program and reopen it
  - [ ] Retry button / refresh action

---

## 🥈 Phase 2

### 7) Consultation + Notes

- [ ] New consultation flow (create/save, not only UI text box)
- [ ] Add notes (persist + history)
- [ ] Color match feature

#### AI features

- [ ] Client history suggestion
- [ ] Upsell suggestion
- [ ] Service recommendation
- [ ] Consultation guidance

### 8) Notes & Formulas

- [ ] Personal notes (structured + saved + reusable)
- [ ] Formula storage
- [ ] Voice input support (real implementation)
- [ ] Chronological history
- [ ] Categorization:
  - [ ] lifestyle
  - [ ] service
  - [ ] both

### 9) Client indicators

- [ ] New client badge
- [ ] Returning client badge
- [ ] Show in:
  - [ ] appointment card
  - [ ] calendar
  - [ ] client profile

### 11) UI / UX polish

- [ ] Improve font readability
- [ ] Better contrast
- [ ] Clean minimal design
- [ ] Remove heavy colors

### 12) Buttons & interaction

- [ ] Press states
- [ ] Haptic feedback (standardized)
- [ ] Smooth transitions

---

## 🥉 Phase 3 (Advanced / Future)

### 13) Analytics & data system

- [ ] KPI / charts UI ready
- [ ] Data structure planning
- [ ] (Future) Business analytics
- [ ] (Future) Performance tracking

### 14) AI system (Advanced)

- [ ] Consultation intelligence system
- [ ] YouTube learning ingestion
- [ ] Strategy DB
- [ ] Smart recommendation engine

### 15) Backend & architecture

- [ ] Scalable backend system
- [ ] Multi-tenant architecture:
  - [ ] brands
  - [ ] salons
  - [ ] stylists
  - [ ] clients
- [ ] (Future) Microservices
- [ ] (Future) Load balancing

### 16) Offline mode (Future)

- [ ] Offline checkout
- [ ] Sync later when online

