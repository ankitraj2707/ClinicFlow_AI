const { supabaseAdmin } = require("../config/supabase");
const { sendSuccess } = require("../utils/apiResponse");

const getDashboardOverview = async (req, res, next) => {
  try {
    const clinicId = req.clinicId;
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];

    // 7 days ago for weekly appointment stats
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 6);
    const sevenDaysAgoStr = sevenDaysAgo.toISOString().split("T")[0];

    // 6 months ago for revenue/patient growth
    const sixMonthsAgo = new Date(
      now.getFullYear(),
      now.getMonth() - 5,
      1,
    ).toISOString();

    const [
      { count: totalPatients },
      { count: newPatientsMonth },
      { data: allAppointments },
      { data: allPayments },
      { data: recentPatients },
      { data: recentActivities },
      { data: workflows },
      { data: recentNotifications },
    ] = await Promise.all([
      supabaseAdmin
        .from("patients")
        .select("*", { count: "exact", head: true })
        .eq("clinic_id", clinicId),
      supabaseAdmin
        .from("patients")
        .select("*", { count: "exact", head: true })
        .eq("clinic_id", clinicId)
        .gte("registration_date", firstDayOfMonth),
      supabaseAdmin
        .from("appointments")
        .select(
          "id, appointment_date, start_time, end_time, status, reason, patients(id, full_name, patient_code, phone), doctors(id, full_name, specialization)",
        )
        .eq("clinic_id", clinicId)
        .order("appointment_date", { ascending: true })
        .order("start_time", { ascending: true }),
      supabaseAdmin
        .from("payments")
        .select("id, amount, paid_amount, status, created_at")
        .eq("clinic_id", clinicId)
        .gte("created_at", sixMonthsAgo),
      supabaseAdmin
        .from("patients")
        .select(
          "id, patient_code, full_name, age, gender, phone, registration_date",
        )
        .eq("clinic_id", clinicId)
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin
        .from("activity_logs")
        .select("id, action, description, created_at")
        .eq("clinic_id", clinicId)
        .order("created_at", { ascending: false })
        .limit(8),
      supabaseAdmin
        .from("automation_workflows")
        .select(
          "id, name, is_active, success_count, failure_count, last_executed_at",
        )
        .eq("clinic_id", clinicId),
      supabaseAdmin
        .from("notification_logs")
        .select("id, status, is_simulated, created_at")
        .eq("clinic_id", clinicId)
        .eq("channel", "whatsapp")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const appts = allAppointments || [];
    const pays = allPayments || [];

    // KPI Metrics
    const todaysAppointments = appts.filter(
      (a) => a.appointment_date === todayStr,
    );
    const completedAppointments = appts.filter(
      (a) => a.status === "completed",
    ).length;
    const pendingAppointments = appts.filter(
      (a) => a.status === "pending",
    ).length;
    const cancelledAppointments = appts.filter(
      (a) => a.status === "cancelled",
    ).length;
    const confirmedAppointments = appts.filter(
      (a) => a.status === "confirmed",
    ).length;
    const noShowAppointments = appts.filter(
      (a) => a.status === "no_show",
    ).length;

    const totalRevenue = pays
      .filter((p) => p.status !== "refunded")
      .reduce((sum, p) => sum + Number(p.paid_amount || 0), 0);

    const monthlyRevenue = pays
      .filter(
        (p) =>
          p.status !== "refunded" &&
          p.created_at.slice(0, 10) >= firstDayOfMonth,
      )
      .reduce((sum, p) => sum + Number(p.paid_amount || 0), 0);

    // Chart 1: Weekly Appointment Statistics (last 7 days)
    const weeklyAppointments = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dateKey = d.toISOString().split("T")[0];
      const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });
      const dayAppts = appts.filter((a) => a.appointment_date === dateKey);
      weeklyAppointments.push({
        date: dateKey,
        day: dayLabel,
        total: dayAppts.length,
        completed: dayAppts.filter((a) => a.status === "completed").length,
        cancelled: dayAppts.filter((a) => a.status === "cancelled").length,
      });
    }

    // Chart 2 & 3: Monthly Revenue & Patient Growth (last 6 months)
    const { data: patientsForGrowth } = await supabaseAdmin
      .from("patients")
      .select("registration_date")
      .eq("clinic_id", clinicId)
      .gte("registration_date", sixMonthsAgo.slice(0, 10));

    const monthlyGrowth = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
      });

      const rev = pays
        .filter((p) => p.status !== "refunded" && p.created_at.startsWith(ym))
        .reduce((sum, p) => sum + Number(p.paid_amount || 0), 0);

      const newPts = (patientsForGrowth || []).filter((pt) =>
        pt.registration_date?.startsWith(ym),
      ).length;

      monthlyGrowth.push({
        month: label,
        revenue: rev,
        patients: newPts,
      });
    }

    // Chart 4: Appointment Status Distribution
    const statusDistribution = [
      { name: "Completed", value: completedAppointments, color: "#10b981" },
      { name: "Confirmed", value: confirmedAppointments, color: "#059669" },
      { name: "Pending", value: pendingAppointments, color: "#f59e0b" },
      { name: "Cancelled", value: cancelledAppointments, color: "#ef4444" },
      { name: "No Show", value: noShowAppointments, color: "#6b7280" },
    ];

    // Upcoming Appointments (from today forward)
    const upcomingAppointments = appts
      .filter(
        (a) =>
          a.appointment_date >= todayStr &&
          ["pending", "confirmed"].includes(a.status),
      )
      .slice(0, 6);

    // WhatsApp Status Summary
    const notifs = recentNotifications || [];
    const whatsappStats = {
      sent: notifs.filter((n) =>
        ["sent", "delivered", "read"].includes(n.status),
      ).length,
      simulated: notifs.filter((n) => n.status === "simulated").length,
      failed: notifs.filter((n) => n.status === "failed").length,
    };

    const wfList = workflows || [];
    const automationStats = {
      active: wfList.filter((w) => w.is_active).length,
      total: wfList.length,
      totalExecutions: wfList.reduce(
        (acc, w) => acc + (w.success_count || 0),
        0,
      ),
    };

    return sendSuccess(res, {
      kpis: {
        totalPatients: totalPatients || 0,
        todaysAppointments: todaysAppointments.length,
        completedAppointments,
        pendingAppointments,
        cancelledAppointments,
        totalRevenue,
        monthlyRevenue,
        newPatients: newPatientsMonth || 0,
      },
      charts: {
        weeklyAppointments,
        monthlyGrowth,
        statusDistribution,
      },
      widgets: {
        todaysSchedule: todaysAppointments,
        upcomingAppointments,
        recentPatients: recentPatients || [],
        recentActivities: recentActivities || [],
        automationStats,
        whatsappStats,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getDashboardOverview };
