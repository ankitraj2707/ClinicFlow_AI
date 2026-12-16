const {
  supabaseAdmin,
  createScopedSupabaseClient,
} = require("../config/supabase");
const { sendError } = require("../utils/apiResponse");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return sendError(res, "Missing or invalid Authorization header", 401);
    }

    const token = authHeader.split(" ")[1];
    const {
      data: { user },
      error,
    } = await supabaseAdmin.auth.getUser(token);

    if (error || !user) {
      return sendError(res, "Invalid or expired authentication token", 401);
    }

    // Fetch active clinic membership and role
    const requestedClinicId = req.headers["x-clinic-id"];
    let membershipQuery = supabaseAdmin
      .from("clinic_members")
      .select(
        "id, clinic_id, role, is_active, clinics(id, name, slug, currency, timezone)",
      )
      .eq("profile_id", user.id)
      .eq("is_active", true);

    if (requestedClinicId) {
      membershipQuery = membershipQuery.eq("clinic_id", requestedClinicId);
    }

    const { data: memberships, error: memberError } = await membershipQuery;

    if (memberError || !memberships || memberships.length === 0) {
      return sendError(
        res,
        "User is not associated with any active clinic",
        403,
      );
    }

    const activeMembership = memberships[0];

    // If user is a doctor, resolve their doctor record ID if linked
    let doctorRecord = null;
    if (activeMembership.role === "doctor") {
      const { data: doc } = await supabaseAdmin
        .from("doctors")
        .select("id, full_name, specialization")
        .eq("clinic_id", activeMembership.clinic_id)
        .eq("profile_id", user.id)
        .maybeSingle();
      doctorRecord = doc;
    }

    req.user = user;
    req.accessToken = token;
    req.clinicId = activeMembership.clinic_id;
    req.clinic = activeMembership.clinics;
    req.role = activeMembership.role;
    req.doctorRecord = doctorRecord;
    req.supabase = createScopedSupabaseClient(token);

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate };
