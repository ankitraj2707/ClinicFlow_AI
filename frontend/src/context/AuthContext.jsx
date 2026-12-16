import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [role, setRole] = useState(null);
  const [doctorRecord, setDoctorRecord] = useState(null);
  const [loading, setLoading] = useState(
    () => !!localStorage.getItem("clinicflow_token"),
  );

  const fetchSessionUser = useCallback(async () => {
    const token = localStorage.getItem("clinicflow_token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const { data } = await api.get("/auth/me");
      const payload = data.data;
      setUser(payload.user);
      setProfile(payload.profile);
      setMemberships(payload.memberships || []);
      setClinic(payload.active_clinic);
      setRole(payload.role);
      setDoctorRecord(payload.doctor_record || null);
      if (payload.active_clinic?.id) {
        localStorage.setItem("clinicflow_clinic_id", payload.active_clinic.id);
      }
    } catch {
      localStorage.removeItem("clinicflow_token");
      localStorage.removeItem("clinicflow_clinic_id");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("clinicflow_token");
    if (!token) return;

    let active = true;
    (async () => {
      try {
        const { data } = await api.get("/auth/me");
        if (!active) return;
        const payload = data.data;
        setUser(payload.user);
        setProfile(payload.profile);
        setMemberships(payload.memberships || []);
        setClinic(payload.active_clinic);
        setRole(payload.role);
        setDoctorRecord(payload.doctor_record || null);
        if (payload.active_clinic?.id) {
          localStorage.setItem(
            "clinicflow_clinic_id",
            payload.active_clinic.id,
          );
        }
      } catch {
        if (!active) return;
        localStorage.removeItem("clinicflow_token");
        localStorage.removeItem("clinicflow_clinic_id");
        setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    const payload = data.data;
    localStorage.setItem("clinicflow_token", payload.session.access_token);
    if (payload.active_clinic?.id) {
      localStorage.setItem("clinicflow_clinic_id", payload.active_clinic.id);
    }
    setUser(payload.user);
    setProfile(payload.profile);
    setMemberships(payload.memberships || []);
    setClinic(payload.active_clinic);
    setRole(payload.role);
    return payload;
  };

  const registerAdmin = async (formData) => {
    const { data } = await api.post("/auth/register", formData);
    const payload = data.data;
    if (payload.session?.access_token) {
      localStorage.setItem("clinicflow_token", payload.session.access_token);
    }
    if (payload.clinic?.id) {
      localStorage.setItem("clinicflow_clinic_id", payload.clinic.id);
    }
    await fetchSessionUser();
    return payload;
  };

  const switchClinic = async (clinicId) => {
    localStorage.setItem("clinicflow_clinic_id", clinicId);
    setLoading(true);
    await fetchSessionUser();
  };

  const logout = () => {
    localStorage.removeItem("clinicflow_token");
    localStorage.removeItem("clinicflow_clinic_id");
    setUser(null);
    setProfile(null);
    setClinic(null);
    setMemberships([]);
    setRole(null);
    setDoctorRecord(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        clinic,
        memberships,
        role,
        doctorRecord,
        loading,
        isAuthenticated: !!user,
        login,
        registerAdmin,
        switchClinic,
        logout,
        refreshUser: fetchSessionUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
