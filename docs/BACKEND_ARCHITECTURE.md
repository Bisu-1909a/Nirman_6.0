# GoldenHour — Backend Architecture & API Contract
**Version**: 1.0.0  
**Author / Role**: Member A (Technical Lead & Backend Architecture)  
**Project**: GoldenHour — Emergency Healthcare Readiness Coordination  
**Tech Stack**: Next.js 15 App Router + TypeScript + Supabase / PostgreSQL  

---

## 1. Executive Summary & Boundaries

GoldenHour coordinates hospital readiness **before** an emergency patient arrives.

### Product Boundary Guarantee:
- **GoldenHour is**: An emergency coordination layer that matches patients with ready hospitals and prepares emergency rooms in advance.
- **GoldenHour is NOT**: An ambulance service, a clinical diagnosis system, a doctor replacement, or a guarantee of hospital admission.
- *"We are not an ambulance, not even a doctor. We are those 12 minutes just before the emergency."*

---

## 2. System Architecture

```
[ Patient / Family Browser ]             [ Hospital ER Consoles ]
             │                                       │
             ▼                                       ▼
    Next.js App Router                      Next.js App Router
    (/start, /track, /hospitals)            (/hospital/inbox, /record)
             │                                       │
             └───────────────┬───────────────────────┘
                             ▼
              [ API Layer: Route Handlers ]
              - POST /api/requests
              - GET  /api/requests/:id
              - POST /api/requests/:id/cancel
              - GET  /api/hospitals
              - GET  /api/offers
              - POST /api/offers/:id/accept
              - POST /api/offers/:id/decline
              - POST /api/claims
              - POST /api/engine/tick
              - GET  /api/health
                             │
                             ▼
              [ Service & Security Layer ]
              - requestValidation.ts
              - rateLimiter.ts (Sliding window)
              - tokens.ts (256-bit crypto token, SHA-256 hash, timingSafeEqual)
              - hospitalAuth.ts (Role & Multi-tenant boundary check)
              - matchingService.ts (5-step PRD Section 9 engine)
              - offerService.ts (Atomic conditional update)
              - auditLogger.ts (PII-stripped structured audit logs)
                             │
                             ▼
              [ Database Repository / Supabase ]
              - PostgreSQL Schema (01_core_schema.sql)
              - Atomic Engine Functions (02_engine_functions.sql)
              - Seed Data (03_seed_data.sql)
```

---

## 3. Emergency Request Lifecycle State Machine

```
              [ CREATED ]
                   │
                   ▼
         [ OFFERS_DISPATCHED ]  ──(No hospitals available)──> [ NO_HOSPITAL_AVAILABLE ]
                   │
         ┌─────────┴─────────┐
         │                   │
         ▼                   ▼
    [ CONFIRMED ]       [ CANCELLED ] (by patient)
         │                   │
         ▼                   ▼
     [ ARRIVED ]         [ EXPIRED ] (120s offer timeout)
         │
         ▼
     [ COMPLETED ]
```

### Permitted State Transitions:
1. `submitted` -> `matching` -> `offers_dispatched`
2. `offers_dispatched` -> `confirmed` (upon first valid hospital acceptance)
3. `offers_dispatched` -> `no_hospital_available` (if zero hospitals eligible)
4. `offers_dispatched` -> `cancelled` (if patient cancels prior to arrival)
5. `offers_dispatched` -> `expired` (if offer window closes with no responses)
6. `confirmed` -> `cancelled` (if patient explicitly redirects)
7. `confirmed` -> `arrived` -> `completed`

---

## 4. Patient Security & Privacy Model

### Guest Access Token Architecture:
- Emergency requests require **zero registration** or patient login.
- Upon `POST /api/requests`, a 32-byte (256-bit) cryptographically secure random token is generated via `crypto.randomBytes(32).toString('hex')`.
- The **raw token is returned to the client ONLY ONCE** upon creation and stored in local browser storage.
- The database stores **only the SHA-256 hash** (`access_token_hash`).
- Request lookups (`GET /api/requests/:id`) and cancellation (`POST /api/requests/:id/cancel`) require the token via header `x-request-token` or query parameter `token`.
- Verification uses `crypto.timingSafeEqual` to prevent side-channel timing attacks.
- Predictable request IDs (e.g. `GH-2026-X84`) cannot be enumerated to inspect other patients' requests.

### Sensitive Data Masking:
- Patient contact numbers and custom descriptions are **masked** in initial hospital offers:
  - Example: `+91 98765 43210` -> `+91 ******3210`
- The unmasked phone number is disclosed **ONLY to the single confirmed hospital** that won acceptance.
- All tokens, passwords, and sensitive coordinates are excluded from structured audit logs.

---

## 5. Atomic Hospital Acceptance Protocol (Requirement #8)

When an emergency request is dispatched, multiple eligible hospitals receive pending offers simultaneously.

### Guarantee:
- **Exactly ONE hospital can confirm arrival**.
- The win is arbitrated at the database level via row-level locking (`FOR UPDATE`) and conditional atomic updates:
  ```sql
  UPDATE emergency_requests
  SET status = 'confirmed', confirmed_hospital_id = :hospital_id, confirmed_at = NOW()
  WHERE id = :request_id AND status != 'confirmed';
  ```
- If Hospital A and Hospital B click accept simultaneously:
  - Hospital A acquires lock -> confirms request -> offer marked `accepted`.
  - Competing offers for that request are immediately updated to `accepted_elsewhere`.
  - Hospital B enters lock -> detects request already confirmed -> returns HTTP 409 `ACCEPTED_ELSEWHERE`.
  - Hospital B's ER dashboard informs staff: *"Another nearby hospital has already confirmed this emergency alert."*

---

## 6. PRD Section 9 Matching Engine

1. **Capability Filter**:
   - `Chest Pain` requires Cardiac Cath Lab.
   - `Stroke Symptoms` requires CT Scanner & Stroke Unit.
   - `Serious Bleeding` requires Trauma Bay & Blood Bank.
   - `Severe Breathing` requires Ventilators & High-Flow Oxygen.
2. **Availability Filter**:
   - Hospitals with `divert` status or `emergencyBeds: "Not Available"` are excluded.
3. **Distance & Travel ETA**:
   - Haversine distance from patient coordinates/landmark.
   - Travel time calculated with realistic Bhubaneswar traffic model.
4. **Transparent Scoring**:
   - Zero commercial bias or paid ranking. Prioritized strictly by clinical readiness and travel time.

---

## 7. API Endpoint Reference

### 7.1 Patient Endpoints
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/requests` | None (Rate-limited) | Submit pre-arrival alert; returns `requestId` and `accessToken`. |
| `GET` | `/api/requests/:id` | Token (`x-request-token`) | Get live preparation updates & confirmed hospital details. |
| `POST` | `/api/requests/:id/cancel` | Token (`x-request-token`) | Cancel active emergency request. |
| `GET` | `/api/hospitals` | None | List participating hospitals & real-time readiness. |
| `GET` | `/api/hospitals/:id` | None | Get specific hospital capabilities. |

### 7.2 Hospital Endpoints
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/offers` | Hospital Identity | List incoming pre-arrival offers for hospital. |
| `POST` | `/api/offers/:id/accept` | Hospital Identity | Atomically accept offer (first wins). |
| `POST` | `/api/offers/:id/decline` | Hospital Identity | Decline offer with reason. |
| `POST` | `/api/claims` | Hospital Staff | One-tap preparation task claim. |

### 7.3 System & Maintenance Endpoints
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/engine/tick` | System / Cron | Periodic maintenance (expires stale offers, escalates overdue tasks). |
| `GET` | `/api/health` | None | Health probe & service scope boundary check. |

---

## 8. Coordination Items for Member E (Database Lead)

1. Review and apply migrations in order:
   - `supabase/migrations/01_core_schema.sql`
   - `supabase/migrations/02_engine_functions.sql`
   - `supabase/migrations/03_seed_data.sql`
2. Configure Supabase Realtime replication on tables:
   - `emergency_requests`
   - `hospital_offers`
   - `preparation_tasks`
3. Generate TypeScript DB types using `supabase gen types typescript` to sync with `lib/supabase/types.ts`.
4. Verify RLS policies:
   - Public/Anon can insert `emergency_requests`.
   - Authenticated hospital staff can read/update only their own `hospital_offers` and `preparation_tasks`.
