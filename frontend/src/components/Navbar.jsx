import React, { useContext, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LuMenu, LuX, LuLogOut } from "react-icons/lu";
import api from "@shared/api";
import { toast } from "react-toastify";
import { Context } from "../main";
import Logo from "@shared/Logo";

const Navbar = () => {
  const [show, setShow] = useState(false);
  const { isAuthenticated, setIsAuthenticated, user } = useContext(Context);
  const navigateTo = useNavigate();

  const closeMenu = () => setShow(false);

  const handleLogout = async () => {
    await api
      .get("/user/patient/logout", {
        withCredentials: true,
      })
      .then((res) => {
        toast.success(res.data.message);
        setIsAuthenticated(false);
        closeMenu();
        navigateTo("/");
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Logout failed");
      });
  };

  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`;

  return (
    <header className="navbar">
      <div className="container">
        <Link to="/" onClick={closeMenu} aria-label="MediSync home">
          <Logo />
        </Link>

        <nav className={show ? "nav-menu open" : "nav-menu"}>
          <div className="nav-links">
            <NavLink to="/" end onClick={closeMenu}>
              Home
            </NavLink>
            <NavLink to="/appointment" onClick={closeMenu}>
              Appointment
            </NavLink>
            <NavLink to="/about" onClick={closeMenu}>
              About Us
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/my-appointments" onClick={closeMenu}>
                My Appointments
              </NavLink>
            )}
          </div>
          <div className="nav-actions">
            {isAuthenticated ? (
              <>
                <span className="nav-user">
                  <span className="avatar">{initials}</span>
                  {user?.firstName}
                </span>
                <button className="btn btn-ghost" onClick={handleLogout}>
                  <LuLogOut /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost" onClick={closeMenu}>
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary" onClick={closeMenu}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </nav>

        <button
          className="nav-toggle"
          onClick={() => setShow(!show)}
          aria-label={show ? "Close menu" : "Open menu"}
          aria-expanded={show}
        >
          {show ? <LuX /> : <LuMenu />}
        </button>
      </div>
    </header>
  );
};

export default Navbar;
