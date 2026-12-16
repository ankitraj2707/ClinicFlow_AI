const {
  supabaseAdmin,
  supabasePublic,
  createScopedSupabaseClient,
} = require("../config/supabase");
const config = require("../config/env");
const { sendSuccess, sendError } = require("../utils/apiResponse");
const { logActivity } = require("../utils/logger");

const slugify = (text) =>
  `${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

// POST /api/auth/register — Registers Clinic Admin + Creates Clinic + Seeds Defaults
const registerAdmin = async (req, res, next) => {
  try {
    const {
      full_name,
      email,
      password,
      phone,
      clinic_name,
      clinic_phone,
      clinic_address,
      clinic_city,
      clinic_state,
    } = req.body;

    // 1. Create Supabase Auth User (auto-confirmed for immediate SaaS onboarding)
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name, phone },
      });

    if (authError) {
      return sendError(res, authError.message, 400);
    }

    const userId = authData.user.id;

    // Ensure profile row exists
    await supabaseAdmin.from("profiles").upsert({
      id: userId,
      full_name,
      email,
      phone: phone || null,
    });

    // 2. Create Clinic
    const { data: clinic, error: clinicError } = await supabaseAdmin
      .from("clinics")
      .insert({
        name: clinic_name,
        slug: slugify(clinic_name),
        email,
        phone: clinic_phone || phone || null,
        address: clinic_address || null,
        city: clinic_city || null,
        state: clinic_state || null,
        created_by: userId,
      })
      .select()
      .single();

    if (clinicError) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return sendError(
        res,
        `Failed to initialize clinic: ${clinicError.message}`,
        500,
      );
    }

    // 3. Assign user as super_admin in clinic_members
    const { error: memberError } = await supabaseAdmin
      .from("clinic_members")
      .insert({
        clinic_id: clinic.id,
        profile_id: userId,
        role: "super_admin",
        is_active: true,
      });

    if (memberError) {
      return sendError(
        res,
        `Failed to assign admin role: ${memberError.message}`,
        500,
      );
    }

    // 4. Initialize default settings, workflows, templates, and integrations
    await supabaseAdmin.rpc("initialize_clinic_defaults", {
      target_clinic_id: clinic.id,
    });

    // 5. Sign in to return session tokens immediately
    const { data: sessionData, error: signInError } =
      await supabasePublic.auth.signInWithPassword({
        email,
        password,
      });

    await logActivity({
      clinicId: clinic.id,
      actorId: userId,
      action: "clinic.registered",
      entityType: "clinic",
      entityId: clinic.id,
      description: `Clinic "${clinic.name}" created by ${full_name}`,
    });

    return sendSuccess(
      res,
      {
        user: authData.user,
        session: signInError ? null : sessionData.session,
        clinic,
        role: "super_admin",
      },
      "Clinic and Super Admin account created successfully",
      201,
    );
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await supabasePublic.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return sendError(res, "Invalid email or password", 401);
    }

    // Fetch profile & clinic memberships
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    const { data: memberships } = await supabaseAdmin
      .from("clinic_members")
      .select(
        "id, clinic_id, role, is_active, clinics(id, name, slug, currency, timezone)",
      )
      .eq("profile_id", data.user.id)
      .eq("is_active", true);

    if (!memberships || memberships.length === 0) {
      return sendError(
        res,
        "Your account is not linked to any active clinic.",
        403,
      );
    }

    return sendSuccess(
      res,
      {
        session: data.session,
        user: data.user,
        profile,
        memberships,
        active_clinic: memberships[0].clinics,
        role: memberships[0].role,
      },
      "Login successful",
    );
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const getCurrentUser = async (req, res, next) => {
  try {
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", req.user.id)
      .single();

    const { data: memberships } = await supabaseAdmin
      .from("clinic_members")
      .select("id, clinic_id, role, is_active, clinics(*)")
      .eq("profile_id", req.user.id)
      .eq("is_active", true);

    return sendSuccess(res, {
      user: req.user,
      profile,
      memberships,
      active_clinic: req.clinic,
      role: req.role,
      doctor_record: req.doctorRecord,
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const { full_name, phone } = req.body;

    const { data: updated, error } = await supabaseAdmin
      .from("profiles")
      .update({
        ...(full_name && { full_name }),
        ...(phone !== undefined && { phone }),
      })
      .eq("id", req.user.id)
      .select()
      .single();

    if (error) return sendError(res, error.message, 400);

    return sendSuccess(res, updated, "Profile updated successfully");
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const { error } = await supabasePublic.auth.resetPasswordForEmail(email, {
      redirectTo: `${config.frontendUrl}/reset-password`,
    });

    if (error) return sendError(res, error.message, 400);

    return sendSuccess(
      res,
      null,
      "If an account exists with that email, a password reset link has been sent.",
    );
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { access_token, new_password } = req.body;
    const scopedClient = createScopedSupabaseClient(access_token);

    const { data: userData, error: userError } =
      await scopedClient.auth.getUser();
    if (userError || !userData?.user) {
      return sendError(res, "Invalid or expired password reset token", 401);
    }

    const { error } = await supabaseAdmin.auth.admin.updateUserById(
      userData.user.id,
      {
        password: new_password,
      },
    );

    if (error) return sendError(res, error.message, 400);

    return sendSuccess(
      res,
      null,
      "Password updated successfully. You can now log in.",
    );
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/staff — Admin creates Doctor / Receptionist / Clinic Admin account
const createStaffMember = async (req, res, next) => {
  try {
    const {
      full_name,
      email,
      password,
      phone,
      role,
      specialization,
      consultation_fee,
    } = req.body;

    // Create or locate auth user
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name, phone },
      });

    if (authError) {
      return sendError(res, authError.message, 400);
    }

    const staffUserId = authData.user.id;

    await supabaseAdmin.from("profiles").upsert({
      id: staffUserId,
      full_name,
      email,
      phone: phone || null,
    });

    const { data: membership, error: memberError } = await supabaseAdmin
      .from("clinic_members")
      .insert({
        clinic_id: req.clinicId,
        profile_id: staffUserId,
        role,
        is_active: true,
      })
      .select()
      .single();

    if (memberError) {
      return sendError(res, memberError.message, 400);
    }

    // If role is doctor, create corresponding doctor profile
    let doctorProfile = null;
    if (role === "doctor") {
      const { data: docData } = await supabaseAdmin
        .from("doctors")
        .insert({
          clinic_id: req.clinicId,
          profile_id: staffUserId,
          full_name,
          email,
          phone: phone || null,
          specialization: specialization || "General Physician",
          consultation_fee: consultation_fee ?? 500,
        })
        .select()
        .single();
      doctorProfile = docData;
    }

    await logActivity({
      clinicId: req.clinicId,
      actorId: req.user.id,
      action: "staff.created",
      entityType: "clinic_member",
      entityId: membership.id,
      description: `Added ${full_name} as ${role}`,
    });

    return sendSuccess(
      res,
      { membership, doctor: doctorProfile },
      "Staff member created successfully",
      201,
    );
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/staff — List all clinic staff members
const listStaffMembers = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("clinic_members")
      .select(
        "id, role, is_active, created_at, profiles(id, full_name, email, phone, avatar_url)",
      )
      .eq("clinic_id", req.clinicId)
      .order("created_at", { ascending: false });

    if (error) return sendError(res, error.message, 400);

    return sendSuccess(res, data);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerAdmin,
  login,
  getCurrentUser,
  updateProfile,
  forgotPassword,
  resetPassword,
  createStaffMember,
  listStaffMembers,
};
