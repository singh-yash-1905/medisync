import React, { useCallback, useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  LuAlertTriangle,
  LuCalendarCheck,
  LuCheck,
  LuChevronLeft,
  LuChevronRight,
  LuClock,
  LuFileText,
  LuPhone,
  LuRepeat,
  LuStethoscope,
  LuUserCheck,
  LuUserX,
  LuUsers,
} from "react-icons/lu";
import api from "@shared/api";
import { Context } from "../main";
import { formatDate, formatTime } from "@shared/format";

const localToday = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const shiftDay = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

// The doctor's home screen. Built around what a doctor actually asks during a
// clinic day: who's next, what do I know about them, who still needs to come back?
const DoctorToday = () => {
  const { user } = useContext(Context);
  const [date, setDate] = useState(localToday());
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState("");

  const load = useCallback(() => {
    api
      .get("/appointment/doctor/today", { params: { date } })
      .then(({ data }) => setData(data))
      .catch((err) => toast.error(err.response?.data?.message || "Couldn't load your day"));
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (appointment, status) => {
    setBusy(appointment._id);
    try {
      await api.put(`/appointment/update/${appointment._id}`, { status });
      toast.success(`${appointment.firstName} marked ${status.toLowerCase()}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    } finally {
      setBusy("");
    }
  };

  if (!data) {
    return (
      <main className="main">
        <p className="muted">Loading your day...</p>
      </main>
    );
  }

  const isToday = date === localToday();
  // "Next patient": the first confirmed visit that hasn't been seen yet.
  const next = data.patients.find((p) => p.status === "Accepted");
  const tiles = [
    { label: "Patients", value: data.stats.total, icon: <LuUsers />, tone: "tone-brand" },
    { label: "Seen", value: data.stats.seen, icon: <LuUserCheck />, tone: "tone-green" },
    { label: "Waiting", value: data.stats.waiting, icon: <LuClock />, tone: "tone-sky" },
    { label: "To confirm", value: data.stats.toConfirm, icon: <LuCalendarCheck />, tone: "tone-amber" },
  ];

  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>
            {isToday ? `${greeting()}, Dr. ${user.lastName}` : `Dr. ${user.lastName}'s day`}
          </h1>
          <p>{formatDate(date)}</p>
        </div>
        <div className="day-nav" role="group" aria-label="Change day">
          <button className="icon-btn" onClick={() => setDate(shiftDay(date, -1))} aria-label="Previous day">
            <LuChevronLeft />
          </button>
          <button className="btn btn-light-outline" onClick={() => setDate(localToday())} disabled={isToday}>
            Today
          </button>
          <button className="icon-btn" onClick={() => setDate(shiftDay(date, 1))} aria-label="Next day">
            <LuChevronRight />
          </button>
        </div>
      </div>

      <section className="stats">
        {tiles.map((t) => (
          <div className="card stat" key={t.label}>
            <span className={`icon ${t.tone}`}>{t.icon}</span>
            <div>
              <p>{t.label}</p>
              <strong>{t.value}</strong>
            </div>
          </div>
        ))}
      </section>

      {next && isToday && (
        <section className="card next-patient" aria-label="Next patient">
          <div className="next-main">
            <span className="next-label">Next patient · {formatTime(next.appointment_time)}</span>
            <h2>
              {next.firstName} {next.lastName}
            </h2>
            <p className="muted">
              {next.age != null && `${next.age} yrs`} {next.gender && `· ${next.gender}`} ·{" "}
              {next.previousVisits ? `${next.previousVisits} earlier visit${next.previousVisits > 1 ? "s" : ""}` : "First visit"}
            </p>
            {next.allergies && (
              <p className="allergy">
                <LuAlertTriangle /> Allergies: {next.allergies}
              </p>
            )}
            {next.lastVisit && (
              <p className="last-visit">
                <strong>Last visit {formatDate(next.lastVisit.date)}:</strong> {next.lastVisit.diagnosis}
              </p>
            )}
          </div>
          <div className="next-actions">
            <Link to={`/prescription/${next._id}`} className="btn btn-primary">
              <LuStethoscope /> Start visit
            </Link>
            <button className="btn btn-light-outline" onClick={() => setStatus(next, "No-show")} disabled={busy === next._id}>
              <LuUserX /> Didn't come
            </button>
          </div>
        </section>
      )}

      <div className="today-grid">
        <section className="card">
          <div className="panel-head">
            <h3>Schedule</h3>
          </div>
          {data.patients.length === 0 ? (
            <p className="empty">No appointments on this day.</p>
          ) : (
            <ol className="queue">
              {data.patients.map((p) => {
                const passed = isToday && p.appointment_time && p.appointment_time < nowHHMM();
                return (
                  <li key={p._id} className={`queue-item status-row-${p.status}${next?._id === p._id ? " is-next" : ""}`}>
                    <span className="queue-time">{p.appointment_time ? formatTime(p.appointment_time) : "—"}</span>
                    <div className="queue-body">
                      <div className="queue-name">
                        <strong>
                          {p.firstName} {p.lastName}
                        </strong>
                        <span className="muted">
                          {p.age != null && `${p.age}`}
                          {p.gender && ` ${p.gender[0]}`}
                        </span>
                        {p.previousVisits ? (
                          <span className="tag tag-returning">
                            <LuRepeat /> {p.previousVisits} visit{p.previousVisits > 1 ? "s" : ""}
                          </span>
                        ) : (
                          <span className="tag tag-new">New</span>
                        )}
                        {p.allergies && (
                          <span className="tag tag-allergy" title={`Allergies: ${p.allergies}`}>
                            <LuAlertTriangle /> {p.allergies}
                          </span>
                        )}
                      </div>
                      {p.lastVisit && (
                        <p className="queue-last">
                          Last: {p.lastVisit.diagnosis} ({formatDate(p.lastVisit.date)})
                        </p>
                      )}
                    </div>
                    <div className="queue-actions">
                      {p.status === "Pending" && (
                        <button className="btn btn-sm btn-light-outline" disabled={busy === p._id}
                          onClick={() => setStatus(p, "Accepted")}>
                          <LuCheck /> Confirm
                        </button>
                      )}
                      {p.status === "Accepted" && (
                        <>
                          <Link to={`/prescription/${p._id}`} className="rx-link">
                            <LuStethoscope /> Start
                          </Link>
                          {passed && (
                            <button className="icon-btn" title="Didn't come" aria-label="Mark as no-show"
                              disabled={busy === p._id} onClick={() => setStatus(p, "No-show")}>
                              <LuUserX />
                            </button>
                          )}
                        </>
                      )}
                      {p.status === "Completed" && (
                        <Link to={`/prescription/${p._id}`} className="rx-link">
                          <LuFileText /> Rx
                        </Link>
                      )}
                      {p.status === "No-show" && <span className="tag tag-noshow">No-show</span>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="card followups">
          <div className="panel-head">
            <h3>Follow-ups due</h3>
          </div>
          <p className="muted small">Patients you asked to come back this week who haven't booked yet.</p>
          {data.followUps.length === 0 ? (
            <p className="empty">Nobody to chase up.</p>
          ) : (
            <ul>
              {data.followUps.map((f) => (
                <li key={f.prescriptionId}>
                  <div>
                    <strong>{f.name}</strong>
                    <small>{f.diagnosis}</small>
                    <span className={`tag ${f.overdue ? "tag-allergy" : "tag-returning"}`}>
                      {f.overdue ? "Overdue" : "Due"} {formatDate(f.followUpDate)}
                    </span>
                  </div>
                  {f.phone && (
                    <a className="icon-btn" href={`tel:${f.phone}`} title={`Call ${f.phone}`} aria-label={`Call ${f.name}`}>
                      <LuPhone />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </main>
  );
};

export default DoctorToday;
