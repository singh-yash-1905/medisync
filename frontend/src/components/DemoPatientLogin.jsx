import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LuUser, LuShieldCheck } from "react-icons/lu";
import api from "@shared/api";
import { Context } from "../main";
import { DASHBOARD_URL } from "../utils/links";

// Public demo only: one-click login as the demo patient, plus a link to try the
// staff dashboard. Hidden unless the server runs with DEMO_MODE=true.
const DemoPatientLogin = ({ redirectTo = "/my-appointments" }) => {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const { setIsAuthenticated } = useContext(Context);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/demo").then(({ data }) => setEnabled(data.enabled)).catch(() => {});
  }, []);

  if (!enabled) return null;

  const loginAsPatient = async () => {
    setBusy(true);
    try {
      const { data } = await api.post("/demo/login", { role: "Patient" });
      toast.success(data.message);
      setIsAuthenticated(true);
      navigate(redirectTo);
    } catch (error) {
      toast.error(error.response?.data?.message || "Demo login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="demo-box">
      <strong>Exploring the demo?</strong>
      <button type="button" className="btn btn-soft btn-block" onClick={loginAsPatient} disabled={busy}>
        <LuUser /> {busy ? "Signing in..." : "Try as a demo patient"}
      </button>
      <a href={DASHBOARD_URL} className="btn btn-ghost btn-block">
        <LuShieldCheck /> Try the staff dashboard (doctor, reception, admin)
      </a>
      <small className="muted">Demo data resets automatically.</small>
    </div>
  );
};

export default DemoPatientLogin;
