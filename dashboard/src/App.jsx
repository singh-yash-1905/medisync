import React, { useContext, useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./components/Dashboard";
import Login from "./components/Login";
import AddNewDoctor from "./components/AddNewDoctor";
import AddStaff from "./components/AddStaff";
import BookAppointment from "./components/BookAppointment";
import Messages from "./components/Messages";
import Doctors from "./components/Doctors";
import Schedule from "./components/Schedule";
import PrescriptionEditor from "./components/PrescriptionEditor";
import DoctorToday from "./components/DoctorToday";
import Analytics from "./components/Analytics";
import RequireRole from "./components/RequireRole";
import { Context } from "./main";
import api from "@shared/api";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Sidebar from "./components/Sidebar";
import "./App.css";

const App = () => {
  const { isAuthenticated, setIsAuthenticated, user, setUser } =
    useContext(Context);
  // True until we know whether someone is logged in. Without this, every page
  // redirects to /login on refresh before the check below has finished.
  const [checkingLogin, setCheckingLogin] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get(
          "/user/staff/me",
          {
            withCredentials: true,
          }
        );
        setIsAuthenticated(true);
        setUser(response.data.user);
      } catch (error) {
        setIsAuthenticated(false);
        setUser({});
      } finally {
        setCheckingLogin(false);
      }
    };
    fetchUser();
  }, [isAuthenticated]);

  if (checkingLogin) {
    return null;
  }

  return (
    // basename: "/admin" in production, "" in development (from vite.config.js "base").
    <Router basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      {/* The sidebar only shows once a staff member is logged in */}
      <div className={isAuthenticated ? "shell with-sidebar" : "shell"}>
        {isAuthenticated && <Sidebar />}
        <Routes>
          <Route path="/login" element={<Login />} />
          {/* Doctors start on their day plan; everyone else on the appointments overview. */}
          <Route
            path="/"
            element={
              <RequireRole>
                {/* Wait until we know the role, so a doctor never briefly loads the admin overview */}
                {!user?.role ? null : user.role === "Doctor" ? <DoctorToday /> : <Dashboard />}
              </RequireRole>
            }
          />
          <Route path="/appointments" element={<RequireRole><Dashboard /></RequireRole>} />
          <Route path="/analytics" element={<RequireRole roles={["Admin"]}><Analytics /></RequireRole>} />
          <Route
            path="/appointment/new"
            element={<RequireRole roles={["Admin", "Receptionist"]}><BookAppointment /></RequireRole>}
          />
          <Route
            path="/doctors"
            element={<RequireRole roles={["Admin", "Receptionist"]}><Doctors /></RequireRole>}
          />
          <Route
            path="/prescription/:appointmentId"
            element={<RequireRole roles={["Doctor", "Admin"]}><PrescriptionEditor /></RequireRole>}
          />
          <Route
            path="/schedule"
            element={<RequireRole roles={["Admin", "Doctor"]}><Schedule /></RequireRole>}
          />
          <Route
            path="/messages"
            element={<RequireRole roles={["Admin", "Receptionist"]}><Messages /></RequireRole>}
          />
          <Route
            path="/doctor/addnew"
            element={<RequireRole roles={["Admin"]}><AddNewDoctor /></RequireRole>}
          />
          <Route
            path="/staff/addnew"
            element={<RequireRole roles={["Admin"]}><AddStaff /></RequireRole>}
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
      <ToastContainer position="top-right" theme="light" />
    </Router>
  );
};

export default App;
