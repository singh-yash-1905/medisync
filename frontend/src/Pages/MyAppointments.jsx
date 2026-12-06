import React, { useContext, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LuCalendarDays, LuCalendarPlus, LuFileText, LuStethoscope, LuX } from "react-icons/lu";
import api from "@shared/api";
import { Context } from "../main";
import PageHeader from "../components/PageHeader";
import { formatDate, formatTime } from "@shared/format";

const today = new Date().toISOString().slice(0, 10);

// Lets a patient see every booking linked to their account (made on the website
// or by the front desk with the same email) and cancel upcoming ones.
const MyAppointments = () => {
  const { isAuthenticated } = useContext(Context);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get("/appointment/patient/me")
      .then(({ data }) => setAppointments(data.appointments))
      .catch((error) => toast.error(error.response?.data?.message || "Couldn't load appointments"))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Navigate to="/login" />;

  const handleCancel = async (appointment) => {
    if (!window.confirm(`Cancel your ${appointment.department} appointment on ${formatDate(appointment.appointment_date)}${appointment.appointment_time ? ` at ${formatTime(appointment.appointment_time)}` : ""}?`)) {
      return;
    }
    try {
      const { data } = await api.put(`/appointment/patient/cancel/${appointment._id}`);
      setAppointments((list) => list.map((a) => (a._id === appointment._id ? data.appointment : a)));
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't cancel");
    }
  };

  // Soonest first for upcoming visits; most recent first for past ones.
  const upcoming = appointments
    .filter((a) => a.appointment_date >= today)
    .sort((a, b) => a.appointment_date.localeCompare(b.appointment_date));
  const past = appointments.filter((a) => a.appointment_date < today);

  const renderList = (list) => (
    <div className="my-appointments">
      {list.map((a) => (
        <article className="card appointment-card" key={a._id}>
          <div className="appointment-date">
            <LuCalendarDays />
            <div>
              <strong>{formatDate(a.appointment_date)}</strong>
              {a.appointment_time && <small>{formatTime(a.appointment_time)}</small>}
            </div>
          </div>
          <div className="appointment-info">
            <h3>{a.department}</h3>
            <p>
              <LuStethoscope /> Dr. {a.doctor.firstName} {a.doctor.lastName}
            </p>
          </div>
          <span className={`pill pill-${a.status}`}>{a.status}</span>
          {a.hasPrescription && (
            <Link to={`/prescription/${a._id}`} className="btn btn-soft btn-sm">
              <LuFileText /> Prescription
            </Link>
          )}
          {["Pending", "Accepted"].includes(a.status) && a.appointment_date >= today && (
            <button className="btn btn-ghost btn-sm" onClick={() => handleCancel(a)}>
              <LuX /> Cancel
            </button>
          )}
        </article>
      ))}
    </div>
  );

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title="My appointments"
        text="Track the status of your bookings. Pending requests are confirmed by our team."
      />
      <section className="section section-tight">
        <div className="container">
          {loading ? (
            <p className="muted">Loading...</p>
          ) : appointments.length === 0 ? (
            <div className="card empty-state">
              <p>You haven't booked any appointments yet.</p>
              <Link to="/appointment" className="btn btn-primary">
                <LuCalendarPlus /> Book an appointment
              </Link>
            </div>
          ) : (
            <>
              <h2 className="list-title">Upcoming ({upcoming.length})</h2>
              {upcoming.length ? renderList(upcoming) : <p className="muted">No upcoming appointments.</p>}
              {past.length > 0 && (
                <>
                  <h2 className="list-title">Past ({past.length})</h2>
                  {renderList(past)}
                </>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
};

export default MyAppointments;
