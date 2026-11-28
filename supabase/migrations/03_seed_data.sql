-- GoldenHour Supabase / PostgreSQL Seed Data
-- Migration: 03_seed_data.sql
-- Description: Bhubaneswar emergency centres, capabilities, availability matrix, and staff

INSERT INTO public.hospitals (id, name, short_name, address, district, landmark, latitude, longitude, emergency_phone, status, level)
VALUES
    ('hosp-aiims-bbsr', 'AIIMS Bhubaneswar — Apex Trauma & Emergency Centre', 'AIIMS Bhubaneswar', 'NH-16, Sijua, Patrapada, Bhubaneswar, Odisha 751019', 'Bhubaneswar Urban', 'Near Patrapada Flyover / Gate 3', 20.2312, 85.7725, '0674-2476789', 'accepting', 'Level 1 Apex Emergency & Trauma'),
    ('hosp-kims-bbsr', 'KIMS Super Speciality Hospital — Emergency Department', 'KIMS Emergency', 'Kushabhadra Campus 5, KIIT University, Patia, Bhubaneswar 751024', 'Bhubaneswar North', 'KIIT Square / Big Bazaar Patia Road', 20.3541, 85.8192, '0674-7105300', 'accepting', 'Tertiary Multi-Speciality Emergency'),
    ('hosp-sum-medicare', 'SUM Ultimate Medicare — Acute Emergency Care', 'SUM Ultimate', 'K-8, Kalinga Nagar, Ghatikia, Bhubaneswar 751003', 'Bhubaneswar West', 'Opposite CET Campus, Ghatikia', 20.2785, 85.7654, '0674-3500500', 'accepting', 'Tertiary Multi-Speciality Emergency'),
    ('hosp-apollo-bbsr', 'Apollo Hospitals Bhubaneswar — Emergency Resuscitation Unit', 'Apollo Bhubaneswar', 'Plot 251, Sainik School Rd, Unit 15, Bhubaneswar 751005', 'Bhubaneswar Central', 'Near Sainik School / Doordarshan Kendra', 20.3087, 85.8321, '0674-6661066', 'accepting', 'Tertiary Multi-Speciality Emergency')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    emergency_phone = EXCLUDED.emergency_phone,
    status = EXCLUDED.status;

INSERT INTO public.hospital_capabilities (hospital_id, supported_categories, has_cath_lab, has_stroke_ct, has_trauma_bay, has_blood_bank, has_icu, has_oxygen, has_ventilator)
VALUES
    ('hosp-aiims-bbsr', ARRAY['Chest Pain', 'Stroke Symptoms', 'Serious Bleeding', 'Severe Breathing', 'Not Sure / Other Emergency'], true, true, true, true, true, true, true),
    ('hosp-kims-bbsr', ARRAY['Chest Pain', 'Stroke Symptoms', 'Serious Bleeding', 'Severe Breathing', 'Not Sure / Other Emergency'], true, true, true, true, true, true, true),
    ('hosp-sum-medicare', ARRAY['Stroke Symptoms', 'Serious Bleeding', 'Severe Breathing', 'Not Sure / Other Emergency'], false, true, true, true, true, true, true), -- Cath lab maintenance
    ('hosp-apollo-bbsr', ARRAY['Chest Pain', 'Stroke Symptoms', 'Serious Bleeding', 'Severe Breathing', 'Not Sure / Other Emergency'], true, true, true, true, true, true, true)
ON CONFLICT (hospital_id) DO UPDATE SET
    supported_categories = EXCLUDED.supported_categories,
    has_cath_lab = EXCLUDED.has_cath_lab;

INSERT INTO public.hospital_availability (hospital_id, emergency_beds_available, icu_beds_available, ventilators_available, oxygen_available, blood_bank_available, cath_lab_available, stroke_ct_available, trauma_bay_available)
VALUES
    ('hosp-aiims-bbsr', true, true, true, true, true, true, true, true),
    ('hosp-kims-bbsr', true, true, true, true, true, true, true, true),
    ('hosp-sum-medicare', true, true, true, true, true, false, true, true),
    ('hosp-apollo-bbsr', true, true, true, true, true, true, true, true)
ON CONFLICT (hospital_id) DO UPDATE SET
    emergency_beds_available = EXCLUDED.emergency_beds_available,
    cath_lab_available = EXCLUDED.cath_lab_available,
    last_verified_at = NOW();
