import React, { useContext, useEffect, useState } from "react";
import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./Pages/Home";
import Appointment from "./Pages/Appointment";
import AboutUs from "./Pages/AboutUs";
import Register from "./Pages/Register";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import api from "@shared/api";
import { Context } from "./main";
import Login from "./Pages/Login";
import NotFound from "./Pages/NotFound";
import MyAppointments from "./Pages/MyAppointments";
import PrescriptionView from "./Pages/PrescriptionView";

const App = () => {
  const { isAuthenticated, setIsAuthenticated, setUser } =
    useContext(Context);
  // True until we know whether the visitor is logged in. Pages that need a login
  // wait for this, so refreshing /my-appointments doesn't bounce to /login.
  const [checkingLogin, setCheckingLogin] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await api.get("/user/patient/me");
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

  if (checkingLogin) return null;

  return (
    <>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/appointment" element={<Appointment />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/my-appointments" element={<MyAppointments />} />
          <Route path="/prescription/:appointmentId" element={<PrescriptionView />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Footer />
        <ToastContainer position="top-center" theme="light" />
      </Router>
    </>
  );
};

export default App;
