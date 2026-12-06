import React, { useContext, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LuLogIn, LuCalendarCheck, LuStethoscope, LuClipboardList } from "react-icons/lu";
import { Context } from "../main";
import api from "@shared/api";
import Logo from "@shared/Logo";
import DemoLogin from "./DemoLogin";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { isAuthenticated, setIsAuthenticated, setUser } = useContext(Context);

  const navigateTo = useNavigate();

  // One login for all staff. The backend reads the role from the account.
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api
        .post(
          "/user/staff/login",
          { email, password },
          {
            withCredentials: true,
            headers: { "Content-Type": "application/json" },
          }
        )
        .then((res) => {
          toast.success(res.data.message);
          setUser(res.data.user);
          setIsAuthenticated(true);
          navigateTo("/");
          setEmail("");
          setPassword("");
        });
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) {
    return <Navigate to={"/"} />;
  }

  return (
    <div className="login">
      <div className="login-side">
        <Logo light />
        <div>
          <h2>One workspace for the whole hospital team.</h2>
          <ul>
            <li><LuCalendarCheck /> Admins manage doctors, staff and bookings</li>
            <li><LuClipboardList /> Receptionists book walk-in patients</li>
            <li><LuStethoscope /> Doctors review their own appointments</li>
          </ul>
        </div>
        <small>MediSync Staff · Authorized personnel only</small>
      </div>

      <div className="login-form">
        <form onSubmit={handleLogin}>
          <div>
            <h1>Staff sign in</h1>
          </div>
          <p className="muted">For admins, doctors and receptionists.</p>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
            <LuLogIn /> {loading ? "Signing in..." : "Sign in"}
          </button>
          <DemoLogin />
        </form>
      </div>
    </div>
  );
};

export default Login;
