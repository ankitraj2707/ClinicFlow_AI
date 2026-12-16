-- ============================================================================
-- CLINICFLOW AI — COMPLETE SUPABASE POSTGRESQL SCHEMA & RLS POLICIES
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUMS & CUSTOM TYPES
-- ============================================================================
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('super_admin', 'clinic_admin', 'doctor', 'receptionist');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE gender_type AS ENUM ('Male', 'Female', 'Other', 'Prefer not to say');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE appointment_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('paid', 'pending', 'partially_paid', 'refunded');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE payment_method AS ENUM ('cash', 'upi', 'card', 'bank_transfer', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE notification_status AS ENUM ('queued', 'sent', 'delivered', 'read', 'failed', 'simulated');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE execution_status AS ENUM ('success', 'failed', 'simulated', 'skipped');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ============================================================================
-- 2. CORE TABLES
-- ============================================================================

-- 2.1 Profiles (Mirrors auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.2 Clinics (Multi-tenant root entity)
CREATE TABLE IF NOT EXISTS public.clinics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    email TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    country TEXT NOT NULL DEFAULT 'India',
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    currency TEXT NOT NULL DEFAULT 'INR',
    logo_url TEXT,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.3 Clinic Members (RBAC & Tenant Membership)
CREATE TABLE IF NOT EXISTS public.clinic_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'receptionist',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, profile_id)
);

-- 2.4 Clinic Settings
CREATE TABLE IF NOT EXISTS public.clinic_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID UNIQUE NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    working_days JSONB NOT NULL DEFAULT '["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]'::jsonb,
    open_time TIME NOT NULL DEFAULT '09:00:00',
    close_time TIME NOT NULL DEFAULT '19:00:00',
    slot_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (slot_duration_minutes BETWEEN 10 AND 120),
    auto_confirm_appointments BOOLEAN NOT NULL DEFAULT FALSE,
    whatsapp_reminders_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_hours_before INTEGER NOT NULL DEFAULT 24,
    tax_percentage NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    invoice_prefix TEXT NOT NULL DEFAULT 'INV',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.5 Doctors
CREATE TABLE IF NOT EXISTS public.doctors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    specialization TEXT NOT NULL,
    qualification TEXT,
    experience_years INTEGER DEFAULT 0,
    consultation_fee NUMERIC(10,2) NOT NULL DEFAULT 500.00 CHECK (consultation_fee >= 0),
    available_days JSONB NOT NULL DEFAULT '["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]'::jsonb,
    start_time TIME NOT NULL DEFAULT '09:00:00',
    end_time TIME NOT NULL DEFAULT '17:00:00',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.6 Patients
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_code TEXT NOT NULL,
    full_name TEXT NOT NULL,
    age INTEGER CHECK (age >= 0 AND age <= 150),
    gender gender_type NOT NULL DEFAULT 'Other',
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    blood_group TEXT,
    medical_history TEXT,
    allergies TEXT,
    notes TEXT,
    registration_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, patient_code)
);

-- 2.7 Appointments
CREATE TABLE IF NOT EXISTS public.appointments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status appointment_status NOT NULL DEFAULT 'pending',
    reason TEXT,
    notes TEXT,
    google_calendar_event_id TEXT,
    calendar_sync_status TEXT NOT NULL DEFAULT 'not_synced',
    reminder_sent BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT valid_appointment_time CHECK (end_time > start_time)
);

-- Prevent double-booking the same doctor at the same date & start_time for active appointments
CREATE UNIQUE INDEX IF NOT EXISTS idx_prevent_doctor_double_booking
ON public.appointments (doctor_id, appointment_date, start_time)
WHERE status IN ('pending', 'confirmed');

-- 2.8 Medical Records
CREATE TABLE IF NOT EXISTS public.medical_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    chief_complaint TEXT NOT NULL,
    vitals JSONB DEFAULT '{}'::jsonb,
    diagnosis TEXT,
    treatment_plan TEXT,
    clinical_notes TEXT,
    follow_up_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.9 Prescriptions
CREATE TABLE IF NOT EXISTS public.prescriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    medications JSONB NOT NULL DEFAULT '[]'::jsonb,
    instructions TEXT,
    issued_date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.10 Payments
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE SET NULL,
    invoice_number TEXT NOT NULL,
    amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0),
    paid_amount NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    currency TEXT NOT NULL DEFAULT 'INR',
    status payment_status NOT NULL DEFAULT 'pending',
    payment_method payment_method DEFAULT 'cash',
    transaction_reference TEXT,
    notes TEXT,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, invoice_number)
);

-- 2.11 Message Templates (WhatsApp & Email)
CREATE TABLE IF NOT EXISTS public.message_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    channel TEXT NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp', 'email')),
    meta_template_name TEXT,
    language_code TEXT NOT NULL DEFAULT 'en',
    body TEXT NOT NULL,
    variables JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, slug)
);

-- 2.12 Notification Logs
CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES public.patients(id) ON DELETE SET NULL,
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    template_id UUID REFERENCES public.message_templates(id) ON DELETE SET NULL,
    channel TEXT NOT NULL DEFAULT 'whatsapp' CHECK (channel IN ('whatsapp', 'email')),
    recipient TEXT NOT NULL,
    message_body TEXT NOT NULL,
    status notification_status NOT NULL DEFAULT 'queued',
    provider_message_id TEXT,
    error_message TEXT,
    is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
    retry_count INTEGER NOT NULL DEFAULT 0,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.13 Integrations (OAuth tokens & API credentials per clinic)
CREATE TABLE IF NOT EXISTS public.integrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('whatsapp', 'google_calendar', 'google_sheets', 'gmail', 'n8n', 'gemini')),
    is_connected BOOLEAN NOT NULL DEFAULT FALSE,
    is_simulation_mode BOOLEAN NOT NULL DEFAULT TRUE,
    config JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_synced_at TIMESTAMPTZ,
    status_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, provider)
);

-- 2.14 Automation Workflows
CREATE TABLE IF NOT EXISTS public.automation_workflows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    workflow_key TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    trigger_event TEXT NOT NULL,
    n8n_webhook_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_executed_at TIMESTAMPTZ,
    success_count INTEGER NOT NULL DEFAULT 0,
    failure_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (clinic_id, workflow_key)
);

-- 2.15 Automation Logs
CREATE TABLE IF NOT EXISTS public.automation_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    workflow_id UUID REFERENCES public.automation_workflows(id) ON DELETE CASCADE,
    trigger_event TEXT NOT NULL,
    status execution_status NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    response_data JSONB DEFAULT '{}'::jsonb,
    error_message TEXT,
    execution_time_ms INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.16 Activity Logs (Audit Trail)
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    description TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. PERFORMANCE INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_clinic_members_profile ON public.clinic_members(profile_id);
CREATE INDEX IF NOT EXISTS idx_clinic_members_clinic ON public.clinic_members(clinic_id);
CREATE INDEX IF NOT EXISTS idx_doctors_clinic ON public.doctors(clinic_id);
CREATE INDEX IF NOT EXISTS idx_patients_clinic_name ON public.patients(clinic_id, full_name);
CREATE INDEX IF NOT EXISTS idx_patients_clinic_phone ON public.patients(clinic_id, phone);
CREATE INDEX IF NOT EXISTS idx_appointments_clinic_date ON public.appointments(clinic_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_date ON public.appointments(doctor_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_payments_clinic_status ON public.payments(clinic_id, status);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON public.payments(clinic_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notification_logs_clinic ON public.notification_logs(clinic_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_logs_workflow ON public.automation_logs(workflow_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_clinic ON public.activity_logs(clinic_id, created_at DESC);

-- ============================================================================
-- 4. TRIGGERS (UPDATED_AT & NEW USER PROFILE SYNC)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN
        SELECT table_name FROM information_schema.columns
        WHERE table_schema = 'public' AND column_name = 'updated_at'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at ON public.%I;', t);
        EXECUTE format('CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();', t);
    END LOOP;
END $$;

-- Automatically create profile on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, email, phone)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'phone'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- 5. SEED DEFAULT CLINIC WORKFLOWS & TEMPLATES HELPER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.initialize_clinic_defaults(target_clinic_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Default Clinic Settings
    INSERT INTO public.clinic_settings (clinic_id)
    VALUES (target_clinic_id)
    ON CONFLICT (clinic_id) DO NOTHING;

    -- Default 8 Automation Workflows
    INSERT INTO public.automation_workflows (clinic_id, workflow_key, name, description, trigger_event, is_active)
    VALUES
        (target_clinic_id, 'new_patient_registration', 'New Patient Registration', 'Sends welcome WhatsApp message and syncs new patient record to Google Sheets.', 'patient.created', TRUE),
        (target_clinic_id, 'appointment_confirmation', 'Appointment Confirmation', 'Dispatches instant WhatsApp confirmation when an appointment is confirmed.', 'appointment.confirmed', TRUE),
        (target_clinic_id, 'whatsapp_appointment_reminder', 'WhatsApp Appointment Reminder', 'Sends automated appointment reminder 24 hours prior to visit.', 'appointment.reminder', TRUE),
        (target_clinic_id, 'appointment_cancellation', 'Appointment Cancellation', 'Notifies patient via WhatsApp and removes slot from Google Calendar.', 'appointment.cancelled', TRUE),
        (target_clinic_id, 'google_calendar_sync', 'Google Calendar Synchronization', 'Creates, updates, or deletes doctor calendar events in real time.', 'appointment.calendar_sync', TRUE),
        (target_clinic_id, 'daily_clinic_report', 'Daily Clinic Report', 'Generates end-of-day appointment and revenue summary via Gmail & Sheets.', 'report.daily', TRUE),
        (target_clinic_id, 'patient_follow_up', 'Patient Follow-up', 'Sends post-consultation care check-in message 48 hours after completion.', 'appointment.completed', TRUE),
        (target_clinic_id, 'payment_reminder', 'Payment Reminder', 'Sends polite invoice reminder for pending or partially paid bills.', 'payment.pending', TRUE)
    ON CONFLICT (clinic_id, workflow_key) DO NOTHING;

    -- Default WhatsApp Message Templates
    INSERT INTO public.message_templates (clinic_id, name, slug, channel, meta_template_name, body, variables)
    VALUES
        (target_clinic_id, 'Appointment Confirmation', 'appointment_confirmed', 'whatsapp', 'clinic_appointment_confirmed',
         'Hello {{patient_name}}, your appointment with Dr. {{doctor_name}} at {{clinic_name}} is confirmed for {{appointment_date}} at {{appointment_time}}.',
         '["patient_name","doctor_name","clinic_name","appointment_date","appointment_time"]'::jsonb),
        (target_clinic_id, 'Appointment Reminder', 'appointment_reminder', 'whatsapp', 'clinic_appointment_reminder',
         'Reminder: Hello {{patient_name}}, you have an upcoming appointment with Dr. {{doctor_name}} tomorrow ({{appointment_date}}) at {{appointment_time}}.',
         '["patient_name","doctor_name","appointment_date","appointment_time"]'::jsonb),
        (target_clinic_id, 'Appointment Rescheduled', 'appointment_rescheduled', 'whatsapp', 'clinic_appointment_rescheduled',
         'Hello {{patient_name}}, your appointment with Dr. {{doctor_name}} has been rescheduled to {{appointment_date}} at {{appointment_time}}.',
         '["patient_name","doctor_name","appointment_date","appointment_time"]'::jsonb),
        (target_clinic_id, 'Appointment Cancelled', 'appointment_cancelled', 'whatsapp', 'clinic_appointment_cancelled',
         'Hello {{patient_name}}, your appointment with Dr. {{doctor_name}} scheduled for {{appointment_date}} at {{appointment_time}} has been cancelled. Reply to rebook.',
         '["patient_name","doctor_name","appointment_date","appointment_time"]'::jsonb),
        (target_clinic_id, 'Post-Visit Follow-up', 'patient_followup', 'whatsapp', 'clinic_patient_followup',
         'Hello {{patient_name}}, thank you for visiting {{clinic_name}}. We hope you are feeling better after your consultation with Dr. {{doctor_name}}.',
         '["patient_name","clinic_name","doctor_name"]'::jsonb),
        (target_clinic_id, 'Payment Reminder', 'payment_reminder', 'whatsapp', 'clinic_payment_reminder',
         'Hello {{patient_name}}, a gentle reminder that invoice {{invoice_number}} of INR {{amount}} at {{clinic_name}} is currently pending.',
         '["patient_name","invoice_number","amount","clinic_name"]'::jsonb)
    ON CONFLICT (clinic_id, slug) DO NOTHING;

    -- Default Integration Entries
    INSERT INTO public.integrations (clinic_id, provider, is_connected, is_simulation_mode, status_message)
    VALUES
        (target_clinic_id, 'whatsapp', FALSE, TRUE, 'Running in Development Simulation Mode'),
        (target_clinic_id, 'google_calendar', FALSE, TRUE, 'OAuth not connected — Simulation Mode active'),
        (target_clinic_id, 'google_sheets', FALSE, TRUE, 'Not connected — Simulation Mode active'),
        (target_clinic_id, 'gmail', FALSE, TRUE, 'Not connected — Simulation Mode active'),
        (target_clinic_id, 'n8n', FALSE, TRUE, 'Webhook URL not configured — Simulation Mode active'),
        (target_clinic_id, 'gemini', TRUE, FALSE, 'Configured via backend environment')
    ON CONFLICT (clinic_id, provider) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Helper functions for RLS evaluation
CREATE OR REPLACE FUNCTION public.is_clinic_member(check_clinic_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.clinic_members
        WHERE clinic_id = check_clinic_id
          AND profile_id = auth.uid()
          AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.has_clinic_role(check_clinic_id UUID, allowed_roles user_role[])
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.clinic_members
        WHERE clinic_id = check_clinic_id
          AND profile_id = auth.uid()
          AND is_active = TRUE
          AND role = ANY(allowed_roles)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Users can view own profile or fellow clinic members"
    ON public.profiles FOR SELECT
    USING (
        id = auth.uid() OR EXISTS (
            SELECT 1 FROM public.clinic_members cm1
            JOIN public.clinic_members cm2 ON cm1.clinic_id = cm2.clinic_id
            WHERE cm1.profile_id = auth.uid() AND cm2.profile_id = profiles.id
        )
    );

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (id = auth.uid());

-- Clinics Policies
CREATE POLICY "Members can view their clinics"
    ON public.clinics FOR SELECT
    USING (public.is_clinic_member(id) OR created_by = auth.uid());

CREATE POLICY "Authenticated users can create a clinic"
    ON public.clinics FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can update their clinic"
    ON public.clinics FOR UPDATE
    USING (public.has_clinic_role(id, ARRAY['super_admin','clinic_admin']::user_role[]));

-- Clinic Members Policies
CREATE POLICY "Members can view clinic roster"
    ON public.clinic_members FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins can manage clinic members"
    ON public.clinic_members FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

-- Clinic Settings Policies
CREATE POLICY "Members can view clinic settings"
    ON public.clinic_settings FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins can update clinic settings"
    ON public.clinic_settings FOR UPDATE
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

-- Doctors Policies
CREATE POLICY "Members can view clinic doctors"
    ON public.doctors FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins can manage doctors"
    ON public.doctors FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

-- Patients Policies
CREATE POLICY "Clinic staff can view patients"
    ON public.patients FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Clinic staff can insert and update patients"
    ON public.patients FOR INSERT
    WITH CHECK (public.is_clinic_member(clinic_id));

CREATE POLICY "Clinic staff can update patients"
    ON public.patients FOR UPDATE
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Only admins can delete patients"
    ON public.patients FOR DELETE
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

-- Appointments Policies
CREATE POLICY "Clinic staff can view appointments"
    ON public.appointments FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Clinic staff can create and update appointments"
    ON public.appointments FOR INSERT
    WITH CHECK (public.is_clinic_member(clinic_id));

CREATE POLICY "Clinic staff can modify appointments"
    ON public.appointments FOR UPDATE
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins can delete appointments"
    ON public.appointments FOR DELETE
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

-- Medical Records & Prescriptions (Clinical Access)
CREATE POLICY "Clinic members can read medical records"
    ON public.medical_records FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Doctors and Admins can write medical records"
    ON public.medical_records FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin','doctor']::user_role[]));

CREATE POLICY "Clinic members can read prescriptions"
    ON public.prescriptions FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Doctors and Admins can write prescriptions"
    ON public.prescriptions FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin','doctor']::user_role[]));

-- Payments Policies
CREATE POLICY "Clinic staff can view payments"
    ON public.payments FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins and Receptionists can manage payments"
    ON public.payments FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin','receptionist']::user_role[]));

-- Templates, Notifications, Automations, Integrations, Activity Logs
CREATE POLICY "Clinic members can view templates"
    ON public.message_templates FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins can manage templates"
    ON public.message_templates FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

CREATE POLICY "Clinic members can view notification logs"
    ON public.notification_logs FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Clinic members can insert notification logs"
    ON public.notification_logs FOR INSERT
    WITH CHECK (public.is_clinic_member(clinic_id));

CREATE POLICY "Clinic members can view integrations"
    ON public.integrations FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins can manage integrations"
    ON public.integrations FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

CREATE POLICY "Clinic members can view workflows"
    ON public.automation_workflows FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Admins can manage workflows"
    ON public.automation_workflows FOR ALL
    USING (public.has_clinic_role(clinic_id, ARRAY['super_admin','clinic_admin']::user_role[]));

CREATE POLICY "Clinic members can view automation logs"
    ON public.automation_logs FOR SELECT
    USING (public.is_clinic_member(clinic_id));

CREATE POLICY "Clinic members can view activity logs"
    ON public.activity_logs FOR SELECT
    USING (public.is_clinic_member(clinic_id));