import api from "@shared/api";
import React, { useContext, useState } from "react";
import { toast } from "react-toastify";
import { Context } from "../main";
import { Link, useNavigate, Navigate, useSearchParams } from "react-router-dom";
import { LuLogIn } from "react-icons/lu";
import DemoPatientLogin from "../components/DemoPatientLogin";

const Login = () => {
  const { isAuthenticated, setIsAuthenticated } = useContext(Context);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const navigateTo = useNavigate();
  // Where to go after logging in, e.g. back to the booking form. Only paths on this
  // site are allowed ("/..." but not "//evil.com"), so the link can't be abused to
  // send people to another website (an "open redirect").
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("redirect") || "/";
  const redirectTo = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/";

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api
        .post(
          "/user/login",
          { email, password, role: "Patient" },
          {
            withCredentials: true,
            headers: { "Content-Type": "application/json" },
          }
        )
        .then((res) => {
          toast.success(res.data.message);
          setIsAuthenticated(true);
          navigateTo(redirectTo);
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
    return <Navigate to={redirectTo} />;
  }

  return (
    <div className="container">
      <div className="card auth">
        <div className="auth-side">
          <div>
            <h2>Welcome back</h2>
            <p>Log in to book appointments and manage your visits.</p>
          </div>
          <img src="/signin.png" alt="" />
        </div>
        <div className="auth-form">
          <h1>Log in</h1>
          <p className="muted">Use the email and password you registered with.</p>
          <form onSubmit={handleLogin}>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input id="login-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              <LuLogIn /> {loading ? "Logging in..." : "Log in"}
            </button>
            <p className="muted">
              New to MediSync? <Link to="/register" className="link">Create an account</Link>
            </p>
          </form>
          <DemoPatientLogin redirectTo={redirectTo === "/" ? "/my-appointments" : redirectTo} />
        </div>
      </div>
    </div>
  );
};

export default Login;
