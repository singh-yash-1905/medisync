import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LuShieldCheck, LuStethoscope, LuClipboardList } from "react-icons/lu";
import api from "@shared/api";
import { Context } from "../main";

const ROLES = [
  { role: "Doctor", icon: <LuStethoscope />, hint: "Today's queue, history, prescriptions" },
  { role: "Receptionist", icon: <LuClipboardList />, hint: "Bookings and walk-ins" },
  { role: "Admin", icon: <LuShieldCheck />, hint: "Analytics, doctors, schedules" },
];

// Public demo only (DEMO_MODE=true on the server): one-click logins so visitors
// such as recruiters can explore every role without asking for a password.
const DemoLogin = () => {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState("");
  const { setIsAuthenticated, setUser } = useContext(Context);
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/demo").then(({ data }) => setEnabled(data.enabled)).catch(() => {});
  }, []);

  if (!enabled) return null;

  const loginAs = async (role) => {
    setBusy(role);
    try {
      const { data } = await api.post("/demo/login", { role });
      toast.success(data.message);
      setUser(data.user);
      setIsAuthenticated(true);
      navigate("/");
    } catch (error) {
      toast.error(error.response?.data?.message || "Demo login failed");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="demo-login">
      <p>
        <strong>Exploring the demo?</strong> Sign in with one click:
      </p>
      <div className="demo-roles">
        {ROLES.map(({ role, icon, hint }) => (
          <button key={role} type="button" onClick={() => loginAs(role)} disabled={!!busy}>
            {icon}
            <span>
              <strong>{busy === role ? "Signing in..." : `Try as ${role}`}</strong>
              <small>{hint}</small>
            </span>
          </button>
        ))}
      </div>
      <small className="muted">Demo data resets automatically. Deleting records and adding staff are turned off.</small>
    </div>
  );
};

export default DemoLogin;
