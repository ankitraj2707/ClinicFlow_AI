const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess, sendError } = require("../utils/apiResponse");

// GET /api/integrations
const listIntegrations = async (req, res, next) => {
  try {
    const [
      { data: integrations, error },
      { data: clinic },
      { data: settings },
    ] = await Promise.all([
      supabaseAdmin
        .from("integrations")
        .select(
          "id, provider, is_connected, is_simulation_mode, last_synced_at, status_message, updated_at",
        )
        .eq("clinic_id", req.clinicId)
        .order("provider", { ascending: true }),
      supabaseAdmin.from("clinics").select("*").eq("id", req.clinicId).single(),
      supabaseAdmin
        .from("clinic_settings")
        .select("*")
        .eq("clinic_id", req.clinicId)
        .maybeSingle(),
    ]);

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, {
      integrations: integrations || [],
      clinic,
      settings,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/integrations/:provider
const updateIntegration = async (req, res, next) => {
  try {
    const { provider } = req.params;
    const {
      config: providerConfig,
      is_connected,
      is_simulation_mode,
    } = req.body;

    const { data: existing } = await supabaseAdmin
      .from("integrations")
      .select("*")
      .eq("clinic_id", req.clinicId)
      .eq("provider", provider)
      .single();

    if (!existing) return sendError(res, "Integration provider not found", 404);

    const mergedConfig = {
      ...(existing.config || {}),
      ...(providerConfig || {}),
    };
    const connected =
      is_connected !== undefined
        ? is_connected
        : Object.keys(mergedConfig).length > 0;
    const simMode =
      is_simulation_mode !== undefined ? is_simulation_mode : !connected;

    const { data: updated, error } = await supabaseAdmin
      .from("integrations")
      .update({
        config: mergedConfig,
        is_connected: connected,
        is_simulation_mode: simMode,
        last_synced_at: new Date().toISOString(),
        status_message: simMode
          ? "Development Simulation Mode active"
          : "Connected & Active",
      })
      .eq("id", existing.id)
      .select(
        "id, provider, is_connected, is_simulation_mode, last_synced_at, status_message",
      )
      .single();

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, updated, `${provider} integration updated`);
  } catch (err) {
    next(err);
  }
};

// PATCH /api/integrations/clinic/settings
const updateClinicAndSettings = async (req, res, next) => {
  try {
    const { clinic: clinicUpdates, settings: settingsUpdates } = req.body;

    if (clinicUpdates) {
      await supabaseAdmin
        .from("clinics")
        .update(clinicUpdates)
        .eq("id", req.clinicId);
    }
    if (settingsUpdates) {
      await supabaseAdmin
        .from("clinic_settings")
        .update(settingsUpdates)
        .eq("clinic_id", req.clinicId);
    }

    return sendSuccess(res, null, "Clinic settings saved successfully");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listIntegrations,
  updateIntegration,
  updateClinicAndSettings,
};
