-- GoldenHour Supabase / PostgreSQL Core Schema
-- Migration: 01_core_schema.sql
-- Description: Core tables, relationships, constraints, and audit logging

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. HOSPITALS TABLE
CREATE TABLE IF NOT EXISTS public.hospitals (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    short_name VARCHAR(64) NOT NULL,
    address TEXT NOT NULL,
    district VARCHAR(100) NOT NULL,
    landmark VARCHAR(255) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    emergency_phone VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'accepting' CHECK (status IN ('accepting', 'limited', 'divert')),
    status_reason TEXT,
    level VARCHAR(100) NOT NULL DEFAULT 'Tertiary Multi-Speciality Emergency',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. HOSPITAL CAPABILITIES TABLE
CREATE TABLE IF NOT EXISTS public.hospital_capabilities (
    hospital_id VARCHAR(64) PRIMARY KEY REFERENCES public.hospitals(id) ON DELETE CASCADE,
    supported_categories TEXT[] NOT NULL DEFAULT ARRAY['Chest Pain', 'Stroke Symptoms', 'Serious Bleeding', 'Severe Breathing', 'Not Sure / Other Emergency'],
    has_cath_lab BOOLEAN NOT NULL DEFAULT true,
    has_stroke_ct BOOLEAN NOT NULL DEFAULT true,
    has_trauma_bay BOOLEAN NOT NULL DEFAULT true,
    has_blood_bank BOOLEAN NOT NULL DEFAULT true,
    has_icu BOOLEAN NOT NULL DEFAULT true,
    has_oxygen BOOLEAN NOT NULL DEFAULT true,
    has_ventilator BOOLEAN NOT NULL DEFAULT true,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. HOSPITAL AVAILABILITY TABLE (Patient-facing: Available / Not Available)
CREATE TABLE IF NOT EXISTS public.hospital_availability (
    hospital_id VARCHAR(64) PRIMARY KEY REFERENCES public.hospitals(id) ON DELETE CASCADE,
    emergency_beds_available BOOLEAN NOT NULL DEFAULT true,
    icu_beds_available BOOLEAN NOT NULL DEFAULT true,
    ventilators_available BOOLEAN NOT NULL DEFAULT true,
    oxygen_available BOOLEAN NOT NULL DEFAULT true,
    blood_bank_available BOOLEAN NOT NULL DEFAULT true,
    cath_lab_available BOOLEAN NOT NULL DEFAULT true,
    stroke_ct_available BOOLEAN NOT NULL DEFAULT true,
    trauma_bay_available BOOLEAN NOT NULL DEFAULT true,
    last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. EMERGENCY REQUESTS TABLE
CREATE TABLE IF NOT EXISTS public.emergency_requests (
    id VARCHAR(32) PRIMARY KEY, -- e.g. GH-2026-X84
    access_token_hash VARCHAR(64) NOT NULL, -- SHA-256 hash of patient access token
    category VARCHAR(64) NOT NULL CHECK (category IN (
        'Chest Pain', 
        'Stroke Symptoms', 
        'Serious Bleeding', 
        'Severe Breathing', 
        'Not Sure / Other Emergency'
    )),
    custom_description TEXT,
    patient_contact_phone VARCHAR(32), -- Protected: revealed ONLY to confirmed hospital
    patient_location_name VARCHAR(255) NOT NULL,
    patient_latitude DOUBLE PRECISION,
    patient_longitude DOUBLE PRECISION,
    status VARCHAR(32) NOT NULL DEFAULT 'submitted' CHECK (status IN (
        'submitted',
        'matching',
        'offers_dispatched',
        'confirmed',
        'cancelled',
        'expired',
        'no_hospital_available'
    )),
    confirmed_hospital_id VARCHAR(64) REFERENCES public.hospitals(id),
    confirmed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    cancelled_by VARCHAR(32) CHECK (cancelled_by IN ('patient', 'operator', 'system', 'hospital')),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_requests_status ON public.emergency_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_token_hash ON public.emergency_requests(access_token_hash);
CREATE INDEX IF NOT EXISTS idx_requests_created_at ON public.emergency_requests(created_at DESC);

-- 5. HOSPITAL OFFERS TABLE
CREATE TABLE IF NOT EXISTS public.hospital_offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id VARCHAR(32) NOT NULL REFERENCES public.emergency_requests(id) ON DELETE CASCADE,
    hospital_id VARCHAR(64) NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
    status VARCHAR(32) NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending',
        'accepted',
        'accepted_elsewhere',
        'declined',
        'expired'
    )),
    travel_distance_km DOUBLE PRECISION NOT NULL,
    eta_minutes VARCHAR(32) NOT NULL,
    response_at TIMESTAMPTZ,
    decline_reason TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_request_hospital UNIQUE (request_id, hospital_id)
);

CREATE INDEX IF NOT EXISTS idx_offers_request_id ON public.hospital_offers(request_id);
CREATE INDEX IF NOT EXISTS idx_offers_hospital_status ON public.hospital_offers(hospital_id, status);

-- 6. PREPARATION TASKS TABLE
CREATE TABLE IF NOT EXISTS public.preparation_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id VARCHAR(32) NOT NULL REFERENCES public.emergency_requests(id) ON DELETE CASCADE,
    hospital_id VARCHAR(64) NOT NULL REFERENCES public.hospitals(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(64) NOT NULL,
    role_required VARCHAR(64) NOT NULL DEFAULT 'triage_nurse',
    status VARCHAR(32) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'claimed', 'completed')),
    claimed_by VARCHAR(128),
    claimed_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    deadline_at TIMESTAMPTZ NOT NULL,
    escalated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_request_hospital ON public.preparation_tasks(request_id, hospital_id);

-- 7. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(64) NOT NULL,
    actor_type VARCHAR(32) NOT NULL CHECK (actor_type IN ('patient', 'hospital_staff', 'system', 'operator')),
    actor_id VARCHAR(128),
    request_id VARCHAR(32),
    hospital_id VARCHAR(64),
    outcome VARCHAR(32) NOT NULL CHECK (outcome IN ('success', 'failure', 'rejected', 'escalated')),
    details JSONB DEFAULT '{}'::jsonb,
    ip_hash VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_request ON public.audit_logs(request_id);
CREATE INDEX IF NOT EXISTS idx_audit_event_time ON public.audit_logs(event_type, created_at DESC);
