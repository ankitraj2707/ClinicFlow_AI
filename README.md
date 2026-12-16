# ClinicFlow AI — Smart Clinic Management & Automation Platform

ClinicFlow AI is a multi-tenant, production-oriented SaaS healthcare operations platform built with **React, Vite, Tailwind CSS, Node.js, Express, and Supabase PostgreSQL**. It combines patient lifecycle management, conflict-free appointment scheduling, INR billing, automated WhatsApp notifications, Google Workspace syncing, n8n workflow triggers, and a Gemini-powered operational AI assistant.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, Helmet, Express Rate Limit, Morgan
- **Database & Auth:** Supabase PostgreSQL, Supabase Auth, Row Level Security (RLS)
- **Integrations:** WhatsApp Cloud API, Google Calendar API, Google Sheets API, Gmail API, n8n Webhooks, Google Gemini API

---

## Prerequisites

1. **Node.js** v18+ and **npm** v9+
2. A **Supabase** project (URL, Anon Key, and Service Role Key)
3. _(Optional)_ API keys for Gemini, Meta WhatsApp Cloud API, Google OAuth2 (Calendar/Sheets/Gmail), and n8n webhooks. All external integrations include a built-in **Development Simulation Mode** when credentials are omitted.

---

## Quick Start Setup

### 1. Database Setup (Supabase)

1. Open your Supabase project dashboard and navigate to **SQL Editor**.
2. Copy the contents of `supabase/migrations/001_initial_schema.sql` and execute it.
3. Verify that all 16 tables and RLS policies appear under **Table Editor** and **Authentication > Policies**.

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, and GEMINI_API_KEY
npm run dev
```
