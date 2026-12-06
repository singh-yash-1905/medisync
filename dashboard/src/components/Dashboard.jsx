import React, { useCallback, useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Link } from "react-router-dom";
import api from "@shared/api";
import { toast } from "react-toastify";
import { formatDate, formatTime } from "@shared/format";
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
  LuChevronLeft,
  LuChevronRight,
  LuFileText,
} from "react-icons/lu";

const statusFilters = ["All", "Pending", "Accepted", "Completed", "No-show", "Rejected", "Cancelled"];
const PAGE_SIZE = 10;
const emptyStats = { total: 0, Pending: 0, Accepted: 0, Rejected: 0, Cancelled: 0, Completed: 0, today: 0 };

// Waits until the user stops typing for `delay` ms before returning the new value,
// so the search box sends one request instead of one per key press.
const useDebounced = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

const Dashboard = () => {
  const { user } = useContext(Context);
  const isDoctor = user.role === "Doctor";
  const isAdmin = user.role === "Admin";

  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState(emptyStats);
  const [doctorCount, setDoctorCount] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const debouncedSearch = useDebounced(search);

  // The server does the filtering, searching, paging and counting. The browser
  // only ever holds one page of rows, however big the hospital gets.
  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(isDoctor ? "/appointment/doctor/me" : "/appointment/getall", {
        params: {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          status: statusFilter === "All" ? undefined : statusFilter,
        },
      });
      setAppointments(data.appointments);
      setStats(data.stats);
      setPages(data.pages);
      setTotal(data.total);
    } catch (error) {
      setAppointments([]);
      toast.error(error.response?.data?.message || "Couldn't load appointments");
    } finally {
      setLoading(false);
    }
  }, [isDoctor, page, debouncedSearch, statusFilter]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  // A new search or filter starts again from page 1.
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    if (isDoctor) return;
    api
      .get("/user/doctors")
      .then(({ data }) => setDoctorCount(data.doctors.length))
      .catch(() => setDoctorCount(0));
  }, [isDoctor]);

  const handleUpdateStatus = async (appointmentId, status) => {
    try {
      const { data } = await api.put(`/appointment/update/${appointmentId}`, { status });
      toast.success(data.message);
      loadAppointments(); // reload so the counts and the current filter stay correct
    } catch (error) {
      toast.error(error.response?.data?.message || "Update failed");
    }
  };

  const handleDelete = async (appointment) => {
    const name = `${appointment.firstName} ${appointment.lastName}`;
    if (!window.confirm(`Delete the appointment for ${name}? This can't be undone.`)) return;
    try {
      const { data } = await api.delete(`/appointment/delete/${appointment._id}`);
      toast.success(data.message);
      // If that was the last row on this page, step back a page.
      if (appointments.length === 1 && page > 1) setPage(page - 1);
      else loadAppointments();
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };

  const statCards = [
    { label: isDoctor ? "My appointments" : "Total appointments", value: stats.total, icon: <LuCalendarDays />, tone: "tone-brand" },
    { label: "Pending review", value: stats.Pending, icon: <LuClock />, tone: "tone-amber" },
    { label: "Accepted", value: stats.Accepted, icon: <LuCheckCircle2 />, tone: "tone-green" },
    isDoctor
      ? { label: "Today", value: stats.today, icon: <LuSun />, tone: "tone-sky" }
      : { label: "Registered doctors", value: doctorCount, icon: <LuStethoscope />, tone: "tone-sky" },
  ];

  const firstRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastRow = Math.min(page * PAGE_SIZE, total);

  return (
    <main className="main">
      <section className="welcome">
        <div>
          <h2>Hello, {isDoctor ? `Dr. ${user.lastName}` : user.firstName} 👋</h2>
          <p>
            {`${stats.today} appointment(s) scheduled for today. `}
            {stats.Pending > 0
              ? `${stats.Pending} request(s) waiting for review.`
              : "All appointment requests have been reviewed."}
          </p>
          {!isDoctor && (
            <Link to="/appointment/new" className="btn btn-light">
              <LuCalendarPlus /> Book for a patient
            </Link>
          )}
        </div>
        <img src={`${import.meta.env.BASE_URL}doc.png`} alt="" />
      </section>

      <section className="stats">
        {statCards.map((stat) => (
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

        {appointments.length > 0 ? (
          <>
            <div className={`table-wrap${loading ? " is-loading" : ""}`}>
              <table>
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>When</th>
                    {!isDoctor && <th>Doctor</th>}
                    <th>Department</th>
                    <th>Status</th>
                    <th>Visited</th>
                    {(isAdmin || isDoctor) && <th></th>}
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((appointment) => (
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
                      <td>
                        <div className="when">
                          {formatDate(appointment.appointment_date)}
                          <small>{appointment.appointment_time ? formatTime(appointment.appointment_time) : "No time set"}</small>
                        </div>
                      </td>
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
                          {statusFilters.slice(1).map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        {appointment.hasVisited ? (
                          <span className="visited yes"><LuCheck /> Yes</span>
                        ) : (
                          <span className="visited no"><LuMinus /> No</span>
                        )}
                      </td>
                      {(isAdmin || isDoctor) && (
                        <td>
                          <div className="row-actions">
                            {/* Doctors write prescriptions for accepted visits; admins can read them. */}
                            {isDoctor && ["Accepted", "Completed"].includes(appointment.status) && (
                              <Link to={`/prescription/${appointment._id}`} className="rx-link">
                                <LuFileText /> {appointment.status === "Completed" ? "View Rx" : "Write Rx"}
                              </Link>
                            )}
                            {isAdmin && appointment.status === "Completed" && (
                              <Link to={`/prescription/${appointment._id}`} className="rx-link">
                                <LuFileText /> View Rx
                              </Link>
                            )}
                            {/* Only admins may delete (the backend checks this too) */}
                            {isAdmin && (
                              <button
                                className="icon-btn danger"
                                onClick={() => handleDelete(appointment)}
                                title="Delete appointment"
                                aria-label="Delete appointment"
                              >
                                <LuTrash2 />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                Showing {firstRow}–{lastRow} of {total}
              </span>
              <div>
                <button
                  className="icon-btn"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1 || loading}
                  aria-label="Previous page"
                >
                  <LuChevronLeft />
                </button>
                <span>
                  Page {page} of {pages}
                </span>
                <button
                  className="icon-btn"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= pages || loading}
                  aria-label="Next page"
                >
                  <LuChevronRight />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="empty">
            <LuInbox />
            <p>
              {loading
                ? "Loading appointments..."
                : stats.total
                ? "No appointments match your filters."
                : "No appointments yet."}
            </p>
          </div>
        )}
      </section>
    </main>
  );
};

export default Dashboard;
