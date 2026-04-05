# SalonX — Features & roadmap

Single place to see **what’s done**, **what’s planned**, and **where detail lives**. Update this file when you ship or reprioritize.

---

## Related docs (detail)

| Document | Purpose |
|----------|---------|
| [TODO_CALENDAR_FEATURES.md](./TODO_CALENDAR_FEATURES.md) | Parked, waitlist, day/week view — checklist & optional items |
| [FEATURE_REQUESTS.md](./FEATURE_REQUESTS.md) | Boss / product tasks (rebook, modify, AI upsell, etc.) |
| [ENGINEERING_RULES.md](./ENGINEERING_RULES.md) | Engineering conventions |

Cursor rules: `.cursor/rules/engineering-rules.mdc`, `.cursor/rules/calendar-parked-waitlist-views.mdc`

---

## Completed (high level)

### App shell & config

- Expo Router stack (tabs, client, new appointment/service, preferences, etc.)
- **App config** from API (`GET /api/app-config`) — categories, work schedule, calendar colors, team
- **Config error UI** — friendly “can’t connect” screen with retry
- Theme, fonts (Lato), dark UI + neon accents

### API client & data

- **`EXPO_PUBLIC_API_URL`** / `extra.apiUrl` resolution; dev fallbacks for simulator/emulator
- **Events** — `GET /api/calendar/events`; **PATCH** appointment (move, resize, park) with refetch on success
- **Clients, services, products, retail catalog** — wired to Express API modules
- **Android** — `usesCleartextTraffic` for local HTTP in dev

### Calendar

- Day / week / month views; drag move, resize, park (day view); parked & waitlist UX
- See [TODO_CALENDAR_FEATURES.md](./TODO_CALENDAR_FEATURES.md) for granular ✅ items

### Client & booking

- Client profile, checkout, rebook flow — see [FEATURE_REQUESTS.md](./FEATURE_REQUESTS.md)
- New appointment, new service, assigned services, duration, personal/contact info flows

### Stylist — timers (current)

- **Service timers** + **stopwatch** on Stylist screen; timers persisted in **AsyncStorage** (`@stylist_service_timers_v2`, migrate from v1), stopwatch in `@stylist_stopwatch_card_v1` — see `sessionKV.ts` + `serviceTimersStorage.ts`
- **Identity:** `buildServiceTimerId` → `appointmentId::serviceStepId::clientKey` (StylistScreen)
- Purge on calendar moves; **CalendarScreen** calls `ensureServiceTimersMigrated()` before reading running timers

### Other

- Security, preferences, about/social, retail add-product flows

---

## Service timer (Set Timer) — roadmap

**Principle:** Timer is per **service step inside an appointment**, not per appointment only.  
**Identity:** `timerId = appointmentId + serviceStepId + clientKey` (stable, no ambiguous mapping).

### Phase 1 — Implement now (Boss priority)

- [x] **Service-level timer model** — one service line per card = one `serviceStepId` today; multi-step per appointment → Phase 2
- [x] **Timer identity standard** — `timerId` = `appointmentId::serviceStepId::clientKey` (`buildServiceTimerId`)
- [x] **Default behavior** — picker opens at `00:00` (no preset duration)
- [x] **Picker scope** — time wheel hour + minute; seconds cleared on change
- [x] **State machine** — `idle → running → paused → done`; `set` (Set button) → idle; start/stop/reset on card
- [x] **Persistence** — AsyncStorage via `sessionKV`; v1 → v2 migration (`ensureServiceTimersMigrated`)
- [x] **Time math** — remaining from epoch + `accumulatedMs` / `startedAtEpoch`
- [x] **UI flow** — picker → **Set** → countdown card → Start / Stop / Reset
- [x] **Validation / guards** — duration clamped to **24h max**; single canonical id per row (upsert, no duplicate keys)

### Phase 2 — Near future (polish)

- [ ] **Multiple timers per appointment** — distinct service steps from data model (not only one line per card)
- [ ] **Timer list / section** — separate views for active, paused, done
- [ ] **Background completion UX** — local notification / vibration / sound when timer completes
- [ ] **Restore UX** — on relaunch, auto-restore timers + correct remaining time
- [ ] **History / log** — basic event log (start, pause, reset, complete timestamps)

### Phase 3 — Future (scalability)

- [ ] **Backend sync** — multi-device continuity (event-based or debounced; not per-tick)
- [ ] **Smartwatch** — push/pull using stable `timerId`
- [ ] **Team workflow** — e.g. stylist A starts, stylist B monitors / stops
- [ ] **Analytics / reporting** — service processing time trends
- [ ] **Presets (optional, later)** — frequent service-step templates — **not Phase 1**

### Suggested execution order (quick wins)

1. Timer type + ID schema (`timerId` composition)
2. Reducer/store + `computeRemaining` (epoch-based)
3. AsyncStorage hydrate / persist pipeline
4. Set / Start / Stop / Reset UI wiring on timer card
5. Relaunch recovery tests
6. Local notification on complete (optional, can follow Phase 2)

---

## Future / backlog (other)

### Backend & sync (non-timer)

- [ ] **Waitlist** — persist `waitlistAddedAt` + ordering on API ([TODO_CALENDAR_FEATURES.md](./TODO_CALENDAR_FEATURES.md))
- [ ] **Calendar API contract** — parked/waitlist fields aligned with Prisma

### Calendar UX (optional)

- [ ] Park zone highlight colour configurable
- [ ] Scroll to current time on date change
- [ ] Week view: all-day row polish

### Product / boss list

- [ ] Modify → service menu (add/remove/change) — [FEATURE_REQUESTS.md](./FEATURE_REQUESTS.md)
- [ ] AI upsell; time-block preview; revenue themes — [FEATURE_REQUESTS.md](./FEATURE_REQUESTS.md)

### App polish

- [ ] Notify client on appointment time change (`CalendarScreen` TODO)
- [ ] About — persist bio

---

## API service (repo `api/`)

**Routers:** `health`, `app-config`, `clients`, `calendar` (events + patch), `services`, `products`, `retail-catalog`

**Future examples:** timer/stopwatch sync endpoints, push, WebSockets — document when designed.

---

## How to use this file

1. Ship a feature → move a bullet under **Completed** or tick items in **Service timer** phases.
2. Planning → add rows under the right phase; link GitHub issues if you use them.
3. Long checklists stay in [TODO_CALENDAR_FEATURES.md](./TODO_CALENDAR_FEATURES.md) and [FEATURE_REQUESTS.md](./FEATURE_REQUESTS.md).

*Last updated: includes Set Timer phased roadmap.*
