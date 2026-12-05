import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import {
  LuCalendarDays,
  LuClock,
  LuCheckCircle2,
  LuStethoscope,
  LuSearch,
  LuTrash2,
  LuCheck,
  LuMinus,
  LuInbox,
  LuCalendarPlus,
  LuSun,
} from "react-icons/lu";

const statusFilters = ["All", "Pending", "Accepted", "Rejected"];
const today = new Date().toISOString().split("T")[0];

const Dashboard = () => {
  const { user } = useContext(Context);
  const isDoctor = user.role === "Doctor";
  const isAdmin = user.role === "Admin";

  const [appointments, setAppointments] = useState([]);
  const [doctorCount, setDoctorCount] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Doctors only get their own appointments; admins and receptionists get all.
        const appointmentUrl = isDoctor
          ? "http://localhost:4000/api/v1/appointment/doctor/me"
          : "http://localhost:4000/api/v1/appointment/getall";
        const { data } = await axios.get(appointmentUrl, { withCredentials: true });
        setAppointments(data.appointments);
        if (!isDoctor) {
          const doctorRes = await axios.get("http://localhost:4000/api/v1/user/doctors", { withCredentials: true });
          setDoctorCount(doctorRes.data.doctors.length);
        }
      } catch (error) {
        setAppointments([]);
      }
    };
    fetchData();
  }, [isDoctor]);

  const handleUpdateStatus = async (appointmentId, status) => {
    try {
      const { data } = await axios.put(
        `http://localhost:4000/api/v1/appointment/update/${appointmentId}`,
        { status },
        { withCredentials: true }
      );
      setAppointments((prevAppointments) =>
        prevAppointments.map((appointment) =>
          appointment._id === appointmentId
            ? { ...appointment, status }
            : appointment
        )
      );
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Update failed");
    }
  };

  const handleDelete = async (appointment) => {
    const name = `${appointment.firstName} ${appointment.lastName}`;
    if (!window.confirm(`Delete the appointment for ${name}? This can't be undone.`)) return;
    try {
      const { data } = await axios.delete(
        `http://localhost:4000/api/v1/appointment/delete/${appointment._id}`,
        { withCredentials: true }
      );
      setAppointments((prev) => prev.filter((a) => a._id !== appointment._id));
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };

  // Real numbers, calculated from the data instead of hard-coded.
  const countByStatus = (status) =>
    appointments.filter((a) => a.status === status).length;
  const todayCount = appointments.filter((a) => a.appointment_date.startsWith(today)).length;
  const stats = [
    { label: isDoctor ? "My appointments" : "Total appointments", value: appointments.length, icon: <LuCalendarDays />, tone: "tone-brand" },
    { label: "Pending review", value: countByStatus("Pending"), icon: <LuClock />, tone: "tone-amber" },
    { label: "Accepted", value: countByStatus("Accepted"), icon: <LuCheckCircle2 />, tone: "tone-green" },
    isDoctor
      ? { label: "Today", value: todayCount, icon: <LuSun />, tone: "tone-sky" }
      : { label: "Registered doctors", value: doctorCount, icon: <LuStethoscope />, tone: "tone-sky" },
  ];

  const query = search.trim().toLowerCase();
  const visibleAppointments = appointments.filter((a) => {
    const matchesStatus = statusFilter === "All" || a.status === statusFilter;
    const text = `${a.firstName} ${a.lastName} ${a.doctor.firstName} ${a.doctor.lastName} ${a.department}`.toLowerCase();
    return matchesStatus && text.includes(query);
  });

  return (
    <main className="main">
      <section className="welcome">
        <div>
          <h2>Hello, {isDoctor ? `Dr. ${user.lastName}` : user.firstName} 👋</h2>
          <p>
            {isDoctor && `You have ${todayCount} appointment(s) today. `}
            {countByStatus("Pending") > 0
              ? `${countByStatus("Pending")} appointment request(s) waiting for review.`
              : "All appointment requests have been reviewed."}
          </p>
          {!isDoctor && (
            <Link to="/appointment/new" className="btn btn-light">
              <LuCalendarPlus /> Book for a patient
            </Link>
          )}
        </div>
        <img src="/doc.png" alt="" />
      </section>

      <section className="stats">
        {stats.map((stat) => (
          <div className="card stat" key={stat.label}>
            <span className={`icon ${stat.tone}`}>{stat.icon}</span>
            <div>
              <p>{stat.label}</p>
              <strong>{stat.value}</strong>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="panel-head">
          <h3>{isDoctor ? "My appointments" : "Appointments"}</h3>
          <div className="toolbar">
            <label className="search">
              <LuSearch />
              <input
                type="search"
                placeholder="Search patient, doctor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <div className="tabs">
              {statusFilters.map((status) => (
                <button
                  key={status}
                  className={statusFilter === status ? "active" : ""}
                  onClick={() => setStatusFilter(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visibleAppointments.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Date</th>
                  {!isDoctor && <th>Doctor</th>}
                  <th>Department</th>
                  <th>Status</th>
                  <th>Visited</th>
                  {isAdmin && <th></th>}
                </tr>
              </thead>
              <tbody>
                {visibleAppointments.map((appointment) => (
                  <tr key={appointment._id}>
                    <td>
                      <div className="person">
                        <span className="avatar">
                          {appointment.firstName[0]}
                          {appointment.lastName[0]}
                        </span>
                        <div>
                          {appointment.firstName} {appointment.lastName}
                          <small>{appointment.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{appointment.appointment_date.substring(0, 10)}</td>
                    {!isDoctor && (
                      <td>Dr. {appointment.doctor.firstName} {appointment.doctor.lastName}</td>
                    )}
                    <td>{appointment.department}</td>
                    <td>
                      <select
                        className={`status-select status-${appointment.status}`}
                        value={appointment.status}
                        onChange={(e) => handleUpdateStatus(appointment._id, e.target.value)}
                        aria-label="Appointment status"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </td>
                    <td>
                      {appointment.hasVisited ? (
                        <span className="visited yes"><LuCheck /> Yes</span>
                      ) : (
                        <span className="visited no"><LuMinus /> No</span>
                      )}
                    </td>
                    {/* Only admins may delete (the backend checks this too) */}
                    {isAdmin && (
                      <td>
                        <button
                          className="icon-btn danger"
                          onClick={() => handleDelete(appointment)}
                          title="Delete appointment"
                          aria-label="Delete appointment"
                        >
                          <LuTrash2 />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">
            <LuInbox />
            <p>{appointments.length ? "No appointments match your filters." : "No appointments yet."}</p>
          </div>
        )}
      </section>
    </main>
  );
};

export default Dashboard;
