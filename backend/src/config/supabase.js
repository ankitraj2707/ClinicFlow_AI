const { createClient } = require("@supabase/supabase-js");
const config = require("./env");

// Admin client bypasses RLS (use strictly for onboarding, triggers, and verified system operations)
const supabaseAdmin = createClient(
  config.supabase.url,
  config.supabase.serviceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

// Public anon client for auth flows
const supabasePublic = createClient(
  config.supabase.url,
  config.supabase.anonKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);

// Scoped client that forwards the user's JWT so Supabase enforces Row Level Security (RLS)
const createScopedSupabaseClient = (accessToken) => {
  return createClient(config.supabase.url, config.supabase.anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
};

module.exports = {
  supabaseAdmin,
  supabasePublic,
  createScopedSupabaseClient,
};
