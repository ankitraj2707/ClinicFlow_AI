const { supabaseAdmin } = require("../config/supabase");

const logActivity = async ({
  clinicId,
  actorId,
  action,
  entityType,
  entityId = null,
  description,
  metadata = {},
}) => {
  try {
    await supabaseAdmin.from("activity_logs").insert({
      clinic_id: clinicId,
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      description,
      metadata,
    });
  } catch (err) {
    console.error("[ActivityLog Error]:", err.message);
  }
};

module.exports = { logActivity };
