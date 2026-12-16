const { supabaseAdmin } = require("../config/supabase");
const config = require("../config/env");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { triggerAutomation } = require("../services/automation.service");

// GET /api/automations
const listWorkflows = async (req, res, next) => {
  try {
    const [{ data: workflows, error }, { data: logs }] = await Promise.all([
      supabaseAdmin
        .from("automation_workflows")
        .select("*")
        .eq("clinic_id", req.clinicId)
        .order("created_at", { ascending: true }),
      supabaseAdmin
        .from("automation_logs")
        .select("*, automation_workflows(name, workflow_key)")
        .eq("clinic_id", req.clinicId)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, {
      workflows: workflows || [],
      logs: logs || [],
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/automations/:id
const updateWorkflow = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_active, n8n_webhook_url } = req.body;

    const { data, error } = await supabaseAdmin
      .from("automation_workflows")
      .update({
        ...(is_active !== undefined && { is_active }),
        ...(n8n_webhook_url !== undefined && { n8n_webhook_url }),
      })
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .select()
      .single();

    if (error) return sendError(res, error.message, 400);
    return sendSuccess(res, data, "Workflow configuration updated");
  } catch (err) {
    next(err);
  }
};

// POST /api/automations/:id/test
const testWorkflow = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { data: workflow } = await supabaseAdmin
      .from("automation_workflows")
      .select("*")
      .eq("clinic_id", req.clinicId)
      .eq("id", id)
      .single();

    if (!workflow) return sendError(res, "Workflow not found", 404);

    const result = await triggerAutomation({
      clinicId: req.clinicId,
      event: workflow.trigger_event,
      payload: {
        test_run: true,
        clinic: req.clinic,
        triggered_by: req.user.email,
      },
    });

    return sendSuccess(res, result, "Test workflow execution completed");
  } catch (err) {
    next(err);
  }
};

// POST /api/automations/n8n/webhook — Secure inbound webhook from n8n
const handleInboundN8nWebhook = async (req, res, next) => {
  try {
    const providedSecret = req.headers["x-n8n-secret"];
    if (providedSecret !== config.n8n.webhookSecret) {
      return sendError(res, "Unauthorized n8n webhook secret", 401);
    }

    const { clinic_id, action, payload } = req.body;
    if (!clinic_id || !action) {
      return sendError(res, "clinic_id and action are required", 400);
    }

    await supabaseAdmin.from("activity_logs").insert({
      clinic_id,
      action: `n8n.${action}`,
      entity_type: "automation",
      description: `Inbound n8n webhook executed action: ${action}`,
      metadata: payload || {},
    });

    return sendSuccess(res, { received: true }, "n8n webhook processed");
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listWorkflows,
  updateWorkflow,
  testWorkflow,
  handleInboundN8nWebhook,
};
