# GoldenHour — Hospital Emergency Dashboard

**"Tell the emergency room what is coming — before the patient arrives."**

Built strictly in accordance with:
- **GoldenHour Product Requirements Document (PRD v1.0)** — Sections 7 (Hospital Dashboard), 8 (Alert & Escalation), 10, 11, 14
- **GoldenHour Technical Blueprint (v1.0)** — Next.js App Router + TypeScript + Tailwind CSS + Supabase/PostgreSQL schema architecture

---

## 🏥 What Was Built (Hospital Scope - Member B)

### 1. Main Dashboard & Incoming Emergencies Queue (`/hospital/inbox`)
- **Real-Time Incoming Queue (H-01, H-02, H-03):** Displays newly received emergency requests in real time without manual page refresh.
- **Emergency Cards:** Displays Emergency Category (Chest Pain, Stroke, Serious Bleeding, Severe Breathing Difficulty), Request ID (e.g. `#GH-8942`), time received, origin address, distance in km, and real-time Estimated Arrival Time (ETA).
- **Escalation Rules & Visual Indicators (PRD Section 8, H-07, H-08):**
  - **0s - 39s:** Normal alert (Blue/neutral badge)
  - **40s:** Action reminder for unclaimed tasks
  - **90s:** Amber escalation — Duty Lead notification triggered with audio chime
  - **180s+:** Red urgent attention required with urgent buzzer alert
- **4 Preparation Tasks Tracker (H-04):** Visual multi-segment progress bar reflecting the status of the 4 clinical/operational preparation tasks.
- **One-Tap Actions:**
  - **Prepare & Claim Tasks:** Navigates directly into the preparation workspace.
  - **Mark Patient Arrived (H-10):** Advances state to `ARRIVED` upon patient arrival at trauma bay.
  - **Reject Request (H-09):** Opens mandatory reason modal (e.g., "ED at 100% capacity", "Cath Lab Offline") and notifies dispatch/patient.
- **Recently Closed Emergencies (H-12):** Table of completed cases with arrival, closure timestamps, and outcome.
- **Daily Emergency Statistics (H-13):** Active emergencies, cases today, average claim speed (<90s target), and escalated counts.

### 2. Emergency Preparation & Task Workspace (`/hospital/alert/[id]`)
- **4 Configurable Preparation Tasks per Category (Section 7.4):**
  - **Chest Pain:** Physician STEMI Protocol, Resuscitation Bay & 12-lead ECG, Troponin Kit & Defibrillator, Red Zone Entry & Cath Standby.
  - **Stroke Symptoms:** Stroke Code Activation, IV Access & Blood Glucose, Priority Non-Contrast Head CT, Fast-Track Stroke Stretcher.
  - **Serious Bleeding:** Trauma Lead & Blood Bank Crossmatch, Major Hemorrhage Pack, Bedside eFAST Ultrasound, Trauma Bay Gurney Access.
  - **Severe Breathing Difficulty:** Emergency Airway Assessment, High-Flow Oxygen & Nebulizer, Video Laryngoscope & Suction, Negative Pressure Bay.
- **One-Tap Task Claiming (H-05, H-06):** Staff can claim tasks with one click. Shows staff name, role, and exact claim timestamp.
- **Staff Persona Switcher:** Switch seamlessly between Doctor, Nurse, Equipment/Imaging Tech, and Reception Coordinator to test multi-user claiming.
- **Status Progression & Audit Trail (H-11):** Transition state from `NOTIFIED` -> `PREPARING` -> `ARRIVED` -> `CLOSED`. Includes complete immutable audit trail of timestamps and actions.

### 3. 3-Metre ED Wall Board Display (`/hospital/counter`)
- Designed specifically for ED wall televisions and large monitors (PRD Section 7.1).
- High contrast, massive typography readable from 3+ metres.
- Prominent elapsed escalation timer countdown, urgent flashing border indicators, audible alarm chime toggle, and full-screen mode toggle.

### 4. Case Records & Audit History (`/hospital/record/[id]`)
- Permanent historical record for closed or rejected emergency cases.
- Comprehensive duration telemetry, clinical handover notes, preparation checklist audit, and immutable audit logs.

---

## 🚀 Running the Project

```bash
# 1. Start development server
npm run dev

# 2. Or run production build
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) in your browser. It automatically routes to `/hospital/inbox`.
Use the **"Simulate Alert"** button in the header to trigger live incoming emergencies and observe real-time escalation and audio alerts!
