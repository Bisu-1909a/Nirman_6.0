# GoldenHour — Pre-Arrival Emergency Coordination Platform

GoldenHour is a zero-install, patient-first mobile web platform and secure emergency readiness coordination backend built with Next.js 15, TypeScript, Tailwind CSS, and Supabase / PostgreSQL.

> *"We are not an ambulance, not even a doctor. We are those 12 minutes just before the emergency."*

---

## Key Features

### Patient & Family Experience
- **5 Emergency Categories**: Acute Chest Pain, Stroke Signs (FAST), Trauma & Major Bleeding, Severe Respiratory Distress, and **Not Sure / Other Emergency** (with custom symptom description).
- **Live Hospital Availability**: Real-time readiness status (`Available` / `Not Available`) across emergency beds, ICU beds, ventilators, oxygen support, blood bank, and cardiac cath lab without misleading numeric bed counts.
- **3-Tap Pre-Arrival Intake (`/start`)**: Zero-login, zero-PII emergency intake with multilingual support (English, Odia, Hindi) and text-to-speech accessibility.
- **Live Case Tracking (`/track`)**: Real-time hospital preparation checklist, allocated bay updates, and direct hospital emergency contact.
- **Hospital Directory & Radar (`/hospitals`)**: Interactive Bhubaneswar emergency facility lookup and map view.

### Backend & Security Architecture
- **Guest Access Token Security**: 256-bit cryptographically secure token generated per emergency request. Stored exclusively as SHA-256 hash. Protected against timing attacks with `crypto.timingSafeEqual`.
- **Atomic Hospital Acceptance**: Multi-hospital dispatch where the first valid acceptance is confirmed atomically via database-level locking and conditional updates. Competing hospitals transition to `accepted_elsewhere` with HTTP 409.
- **Patient Contact Protection**: Patient phone numbers are masked in initial offers (`+91 ******3210`) and revealed strictly to the confirmed hospital.
- **PRD Section 9 Matching Engine**: 5-step matching filtering by capability (Cath Lab, CT, Trauma Bay, Ventilator), operational status (excluding divert), travel distance (Haversine + urban model), and freshness.
- **Structured Audit Logging**: Real-time operational logging with automatic redaction of tokens, passwords, and PII.
- **Sliding-Window Rate Limiting**: Anti-flooding and brute-force prevention on request submissions and polling.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS (60-30-10 High-Contrast Palette: `#FFF6F2`, `#3B62AB`, `#DAE9C6`)
- **Icons**: Lucide React
- **Backend / Platform**: Supabase + PostgreSQL
- **Testing**: Built-in Automated End-to-End Test Suite (`tests/backend.test.js`)

---

## API Endpoints

### Patient Endpoints
- `POST /api/requests`: Create emergency pre-arrival alert (returns `requestId` and `accessToken`).
- `GET /api/requests/:id`: Secure status polling (requires `x-request-token`).
- `POST /api/requests/:id/cancel`: Cancel emergency alert (requires `x-request-token`).
- `GET /api/hospitals`: List participating hospitals and facility availability.
- `GET /api/hospitals/:id`: Specific hospital capabilities.

### Hospital Endpoints
- `GET /api/offers`: Active emergency offers for authenticated hospital.
- `POST /api/offers/:id/accept`: Atomic acceptance (first valid hospital wins).
- `POST /api/offers/:id/decline`: Decline offer with reason.
- `POST /api/claims`: One-tap task claiming for hospital staff.

### System & Maintenance Endpoints
- `POST /api/engine/tick`: Background maintenance (expires stale offers, escalates overdue tasks).
- `GET /api/health`: Health probe and boundary check.

---

## Running the Project

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run tests**:
   ```bash
   npm test
   ```

3. **Run development server**:
   ```bash
   npm run dev
   ```

4. **Build & start production server**:
   ```bash
   npm run build
   npm run start
   ```

---

## Database Migrations (Supabase / PostgreSQL)

Migrations are located in `supabase/migrations/`:
- `01_core_schema.sql`: Core tables, indexes, and constraints.
- `02_engine_functions.sql`: Atomic acceptance, task claims, and escalation procedures.
- `03_seed_data.sql`: Bhubaneswar hospital capabilities, availability matrix, and staff.
