-- GoldenHour Supabase / PostgreSQL Engine Functions
-- Migration: 02_engine_functions.sql
-- Description: Core atomic transaction procedures for hospital acceptance, task claiming, matching, and escalation

-- A. ATOMIC HOSPITAL ACCEPTANCE
-- Enforces Requirement #8: Only the first valid acceptance succeeds.
-- Simultaneous acceptances are arbitrated atomically by row lock and conditional update.
CREATE OR REPLACE FUNCTION public.atomic_accept_offer(
    p_offer_id UUID,
    p_hospital_id VARCHAR(64),
    p_staff_id VARCHAR(128)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_offer RECORD;
    v_request RECORD;
    v_rows_updated INT;
BEGIN
    -- 1. Lock and fetch offer row
    SELECT * INTO v_offer
    FROM public.hospital_offers
    WHERE id = p_offer_id AND hospital_id = p_hospital_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'code', 'OFFER_NOT_FOUND',
            'message', 'Emergency offer not found for this hospital.'
        );
    END IF;

    IF v_offer.status != 'pending' THEN
        RETURN jsonb_build_object(
            'success', false,
            'code', 'OFFER_ALREADY_RESOLVED',
            'status', v_offer.status,
            'message', 'Offer is no longer pending. It has been ' || v_offer.status || '.'
        );
    END IF;

    IF v_offer.expires_at < NOW() THEN
        UPDATE public.hospital_offers SET status = 'expired' WHERE id = p_offer_id;
        RETURN jsonb_build_object(
            'success', false,
            'code', 'OFFER_EXPIRED',
            'message', 'This emergency offer has expired.'
        );
    END IF;

    -- 2. Lock and check request state
    SELECT * INTO v_request
    FROM public.emergency_requests
    WHERE id = v_offer.request_id
    FOR UPDATE;

    IF v_request.status = 'confirmed' THEN
        -- Another hospital won the race!
        UPDATE public.hospital_offers 
        SET status = 'accepted_elsewhere', response_at = NOW() 
        WHERE id = p_offer_id;

        RETURN jsonb_build_object(
            'success', false,
            'code', 'ACCEPTED_ELSEWHERE',
            'message', 'Another nearby emergency centre has already accepted this request.'
        );
    END IF;

    IF v_request.status = 'cancelled' THEN
        UPDATE public.hospital_offers 
        SET status = 'declined', decline_reason = 'Cancelled by patient', response_at = NOW() 
        WHERE id = p_offer_id;

        RETURN jsonb_build_object(
            'success', false,
            'code', 'REQUEST_CANCELLED',
            'message', 'Patient has cancelled this emergency request.'
        );
    END IF;

    -- 3. Atomically Confirm: First Valid Acceptance Wins
    UPDATE public.emergency_requests
    SET 
        status = 'confirmed',
        confirmed_hospital_id = p_hospital_id,
        confirmed_at = NOW(),
        updated_at = NOW()
    WHERE id = v_offer.request_id AND status != 'confirmed';

    GET DIAGNOSTICS v_rows_updated = ROW_COUNT;
    IF v_rows_updated = 0 THEN
        -- Concurrency race lost at write time
        UPDATE public.hospital_offers 
        SET status = 'accepted_elsewhere', response_at = NOW() 
        WHERE id = p_offer_id;

        RETURN jsonb_build_object(
            'success', false,
            'code', 'ACCEPTED_ELSEWHERE',
            'message', 'Another hospital confirmed arrival milliseconds ahead.'
        );
    END IF;

    -- 4. Mark winning offer as accepted
    UPDATE public.hospital_offers
    SET status = 'accepted', response_at = NOW()
    WHERE id = p_offer_id;

    -- 5. Mark all competing offers as accepted_elsewhere
    UPDATE public.hospital_offers
    SET status = 'accepted_elsewhere', response_at = NOW()
    WHERE request_id = v_offer.request_id AND id != p_offer_id AND status = 'pending';

    -- 6. Seed Preparation Tasks for the confirmed hospital
    INSERT INTO public.preparation_tasks (request_id, hospital_id, title, description, category, role_required, deadline_at)
    VALUES
        (v_offer.request_id, p_hospital_id, 'Mobilize Emergency Receiving Team', 'Alert on-duty emergency physician and resus nurse for incoming ' || v_request.category, v_request.category, 'emergency_physician', NOW() + INTERVAL '2 minutes'),
        (v_offer.request_id, p_hospital_id, 'Allocate Resuscitation Bay', 'Prepare sterile emergency bay and monitor for immediate handover', v_request.category, 'triage_nurse', NOW() + INTERVAL '3 minutes'),
        (v_offer.request_id, p_hospital_id, 'Clear Ambulance Ramp & Elevator', 'Ensure dedicated entrance and transport gurney ready at bay entrance', v_request.category, 'paramedic', NOW() + INTERVAL '4 minutes');

    -- Special equipment based on category
    IF v_request.category = 'Chest Pain' THEN
        INSERT INTO public.preparation_tasks (request_id, hospital_id, title, description, category, role_required, deadline_at)
        VALUES (v_offer.request_id, p_hospital_id, 'Standby 12-Lead ECG & Cath Lab', 'Pre-alert interventional cardiology team and standby heparin protocol', v_request.category, 'emergency_physician', NOW() + INTERVAL '5 minutes');
    ELSIF v_request.category = 'Stroke Symptoms' THEN
        INSERT INTO public.preparation_tasks (request_id, hospital_id, title, description, category, role_required, deadline_at)
        VALUES (v_offer.request_id, p_hospital_id, 'Pre-Clear CT Scanner & Stroke Kit', 'Hold CT queue for emergent non-contrast brain scan and prep IV thrombolytics', v_request.category, 'emergency_physician', NOW() + INTERVAL '5 minutes');
    ELSIF v_request.category = 'Serious Bleeding' THEN
        INSERT INTO public.preparation_tasks (request_id, hospital_id, title, description, category, role_required, deadline_at)
        VALUES (v_offer.request_id, p_hospital_id, 'Rapid Infuser & O-Negative Blood', 'Prime blood warmer and uncrossmatched packed RBCs on standby', v_request.category, 'triage_nurse', NOW() + INTERVAL '4 minutes');
    ELSIF v_request.category = 'Severe Breathing' THEN
        INSERT INTO public.preparation_tasks (request_id, hospital_id, title, description, category, role_required, deadline_at)
        VALUES (v_offer.request_id, p_hospital_id, 'Ventilator & High-Flow Oxygen', 'Check suction, bag-valve-mask, and video laryngoscope at bedside', v_request.category, 'triage_nurse', NOW() + INTERVAL '3 minutes');
    END IF;

    -- 7. Audit log
    INSERT INTO public.audit_logs (event_type, actor_type, actor_id, request_id, hospital_id, outcome, details)
    VALUES ('OFFER_ACCEPTED', 'hospital_staff', p_staff_id, v_offer.request_id, p_hospital_id, 'success', jsonb_build_object('offer_id', p_offer_id));

    RETURN jsonb_build_object(
        'success', true,
        'code', 'CONFIRMED',
        'request_id', v_offer.request_id,
        'hospital_id', p_hospital_id,
        'message', 'Hospital confirmed. Emergency room pre-arrival preparations mobilized.'
    );
END;
$$;

-- B. ATOMIC PREPARATION TASK CLAIM
CREATE OR REPLACE FUNCTION public.claim_task(
    p_task_id UUID,
    p_hospital_id VARCHAR(64),
    p_staff_id VARCHAR(128)
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_task RECORD;
BEGIN
    SELECT * INTO v_task
    FROM public.preparation_tasks
    WHERE id = p_task_id AND hospital_id = p_hospital_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'code', 'TASK_NOT_FOUND', 'message', 'Task not found for this hospital.');
    END IF;

    IF v_task.status != 'pending' THEN
        RETURN jsonb_build_object('success', false, 'code', 'ALREADY_CLAIMED', 'message', 'Task already claimed by ' || COALESCE(v_task.claimed_by, 'another staff member') || '.');
    END IF;

    UPDATE public.preparation_tasks
    SET status = 'claimed', claimed_by = p_staff_id, claimed_at = NOW()
    WHERE id = p_task_id AND status = 'pending';

    INSERT INTO public.audit_logs (event_type, actor_type, actor_id, request_id, hospital_id, outcome, details)
    VALUES ('TASK_CLAIMED', 'hospital_staff', p_staff_id, v_task.request_id, p_hospital_id, 'success', jsonb_build_object('task_id', p_task_id));

    RETURN jsonb_build_object('success', true, 'code', 'CLAIMED', 'task_id', p_task_id, 'claimed_by', p_staff_id);
END;
$$;

-- C. IDEMPOTENT ESCALATION OF OVERDUE TASKS
CREATE OR REPLACE FUNCTION public.escalate_overdue()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_count INT := 0;
BEGIN
    WITH escalated AS (
        UPDATE public.preparation_tasks
        SET escalated_at = NOW()
        WHERE status = 'pending' 
          AND deadline_at < NOW() 
          AND escalated_at IS NULL
        RETURNING id, request_id, hospital_id, title
    )
    INSERT INTO public.audit_logs (event_type, actor_type, request_id, hospital_id, outcome, details)
    SELECT 'TASK_ESCALATED', 'system', request_id, hospital_id, 'escalated', jsonb_build_object('task_id', id, 'title', title)
    FROM escalated;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$;
