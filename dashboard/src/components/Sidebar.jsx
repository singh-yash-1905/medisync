import React, { useContext, useState } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  LuLayoutDashboard,
  LuCalendarPlus,
  LuStethoscope,
  LuUserPlus,
  LuUsers,
  LuMail,
  LuLogOut,
  LuMenu,
  LuCalendarClock,
  LuSun,
  LuList,
  LuBarChart3,
} from "react-icons/lu";
import api from "@shared/api";
import { toast } from "react-toastify";
import { Context } from "../main";
import Logo from "@shared/Logo";

// Each link lists the roles that may see it. The backend enforces the same rules.
const links = [
  { to: "/", label: "Overview", icon: <LuLayoutDashboard />, end: true, roles: ["Admin", "Receptionist"] },
  { to: "/", label: "Today", icon: <LuSun />, end: true, roles: ["Doctor"] },
  { to: "/appointments", label: "All appointments", icon: <LuList />, roles: ["Doctor"] },
  { to: "/analytics", label: "Analytics", icon: <LuBarChart3 />, roles: ["Admin"] },
  { to: "/appointment/new", label: "Book appointment", icon: <LuCalendarPlus />, roles: ["Admin", "Receptionist"] },
  { to: "/doctors", label: "Doctors", icon: <LuStethoscope />, roles: ["Admin", "Receptionist"] },
  { to: "/schedule", label: "My schedule", icon: <LuCalendarClock />, roles: ["Doctor"] },
  { to: "/schedule", label: "Doctor schedules", icon: <LuCalendarClock />, roles: ["Admin"] },
  { to: "/messages", label: "Messages", icon: <LuMail />, roles: ["Admin", "Receptionist"] },
  { to: "/doctor/addnew", label: "Add doctor", icon: <LuUserPlus />, roles: ["Admin"] },
  { to: "/staff/addnew", label: "Add staff", icon: <LuUsers />, roles: ["Admin"] },
];

const Sidebar = () => {
  const [show, setShow] = useState(false);
  const { setIsAuthenticated, user } = useContext(Context);

  const handleLogout = async () => {
    await api
      .get("/user/staff/logout", {
        withCredentials: true,
      })
      .then((res) => {
        toast.success(res.data.message);
        setIsAuthenticated(false);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Logout failed");
      });
  };

  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`;
  const visibleLinks = links.filter((link) => link.roles.includes(user?.role));

  return (
    <>
      {/* Top bar with a menu button, only on small screens */}
      <div className="mobile-bar">
        <Link to="/">
          <Logo size={32} />
        </Link>
        <button onClick={() => setShow(true)} aria-label="Open menu">
          <LuMenu />
        </button>
      </div>
      <div className={show ? "backdrop open" : "backdrop"} onClick={() => setShow(false)} />

      <aside className={show ? "sidebar open" : "sidebar"}>
        <Logo light />
        <p className="sidebar-label">Menu</p>
        <nav>
          {visibleLinks.map((link) => (
            <NavLink key={link.label} to={link.to} end={link.end} onClick={() => setShow(false)}>
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <span className="avatar">{initials}</span>
          <div>
            <strong>
              {user?.role === "Doctor" ? "Dr. " : ""}
              {user?.firstName} {user?.lastName}
            </strong>
            <span className={`role-badge role-${user?.role}`}>{user?.role}</span>
          </div>
          <button onClick={handleLogout} title="Log out" aria-label="Log out">
            <LuLogOut />
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
