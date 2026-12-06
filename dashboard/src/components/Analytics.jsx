import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  LuArrowDownRight,
  LuArrowUpRight,
  LuCalendarCheck,
  LuCalendarDays,
  LuUserPlus,
  LuUserX,
  LuXCircle,
  LuCheckCircle2,
} from "react-icons/lu";
import api from "@shared/api";
import { BarList, ChartCard, ColumnChart, TrendChart } from "./charts";
import { formatDate } from "@shared/format";

const RANGES = [7, 30, 90];
const shortDate = (iso, long) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, long
    ? { weekday: "short", day: "numeric", month: "short" }
    : { day: "numeric", month: "short" });
const timeAgo = (at) => {
  const mins = Math.round((Date.now() - new Date(at)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  return hrs < 24 ? `${hrs} h ago` : formatDate(new Date(at).toISOString());
};

// Admin analytics: how busy is the clinic, who no-shows, which doctors are full,
// and an activity log of who did what.
const Analytics = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [activity, setActivity] = useState([]);

  useEffect(() => {
    api
      .get("/analytics/overview", { params: { days } })
      .then(({ data }) => setData(data))
      .catch((err) => toast.error(err.response?.data?.message || "Couldn't load analytics"));
  }, [days]);

  useEffect(() => {
    api
      .get("/analytics/activity", { params: { limit: 15 } })
      .then(({ data }) => setActivity(data.entries))
      .catch(() => {});
  }, []);

  if (!data) {
    return (
      <main className="main">
        <p className="muted">Loading analytics...</p>
      </main>
    );
  }

  const { kpis } = data;
  const change = kpis.previousAppointments
    ? Math.round(((kpis.appointments - kpis.previousAppointments) / kpis.previousAppointments) * 100)
    : null;
  const tiles = [
    {
      label: "Appointments",
      value: kpis.appointments,
      icon: <LuCalendarDays />,
      tone: "tone-brand",
      note:
        change === null ? "No earlier data" : (
          <span className={change >= 0 ? "delta up" : "delta down"}>
            {change >= 0 ? <LuArrowUpRight /> : <LuArrowDownRight />} {Math.abs(change)}% vs previous {days} days
          </span>
        ),
    },
    { label: "Completed visits", value: kpis.completed, icon: <LuCheckCircle2 />, tone: "tone-green",
      note: `${kpis.completionRate}% of confirmed visits` },
    { label: "No-show rate", value: `${kpis.noShowRate}%`, icon: <LuUserX />, tone: "tone-amber",
      note: "Confirmed but didn't come" },
    { label: "Cancellation rate", value: `${kpis.cancellationRate}%`, icon: <LuXCircle />, tone: "tone-sky",
      note: "Cancelled by patient or staff" },
    { label: "New patients", value: kpis.newPatients, icon: <LuUserPlus />, tone: "tone-brand",
      note: `${kpis.registeredPatients} with website accounts` },
    { label: "Booked, next 7 days", value: kpis.upcoming7, icon: <LuCalendarCheck />, tone: "tone-green",
      note: `${kpis.pendingReview} still to confirm` },
  ];
  const online = data.bySource.find((s) => s.source === "Online")?.count || 0;
  const desk = data.bySource.find((s) => s.source === "Front desk")?.count || 0;

  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>Analytics</h1>
          <p>
            {formatDate(data.range.from)} to {formatDate(data.range.to)}
          </p>
        </div>
        {/* All filters in one row, above the charts */}
        <div className="seg seg-lg" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <button key={r} className={days === r ? "active" : ""} onClick={() => setDays(r)} aria-pressed={days === r}>
              {r} days
            </button>
          ))}
        </div>
      </div>

      <section className="kpi-grid">
        {tiles.map((t) => (
          <div className="card stat kpi" key={t.label}>
            <span className={`icon ${t.tone}`}>{t.icon}</span>
            <div>
              <p>{t.label}</p>
              <strong>{t.value}</strong>
              <small>{t.note}</small>
            </div>
          </div>
        ))}
      </section>

      <ChartCard
        title="Appointments per day"
        subtitle="All bookings by visit date"
        table={{
          columns: ["Date", "Appointments", "Completed"],
          rows: data.trend.map((d) => [formatDate(d.date), d.total, d.completed]),
        }}
      >
        <TrendChart data={data.trend} x="date" y="total" label="Appointments per day" formatX={shortDate} />
      </ChartCard>

      <div className="analytics-grid">
        <ChartCard
          title="By department"
          subtitle="Where demand is"
          table={{ columns: ["Department", "Appointments"], rows: data.byDepartment.map((d) => [d.department, d.count]) }}
        >
          {data.byDepartment.length ? (
            <BarList data={data.byDepartment} labelKey="department" valueKey="count" />
          ) : (
            <p className="empty">No appointments in this period.</p>
          )}
        </ChartCard>

        <ChartCard
          title="Busiest hours"
          subtitle="Helps plan front-desk staff"
          table={{ columns: ["Hour", "Appointments"], rows: data.hours.map((h) => [h.hour, h.count]) }}
        >
          <ColumnChart data={data.hours} x="hour" y="count" label="Appointments by hour of day" />
        </ChartCard>
      </div>

      <div className="analytics-grid">
        <section className="card chart-card">
          <div className="chart-head">
            <div>
              <h3>Status breakdown</h3>
              <p className="muted small">What happened to every booking</p>
            </div>
          </div>
          <ul className="status-list">
            {data.byStatus.map((s) => (
              <li key={s.status}>
                <span className={`status-select status-${s.status}`}>{s.status}</span>
                <span className="bar-track">
                  <span className="bar-fill bar-neutral" style={{ width: `${(s.count / Math.max(kpis.appointments, 1)) * 100}%` }} />
                </span>
                <span className="bar-value">
                  {s.count} <small>({Math.round((s.count / Math.max(kpis.appointments, 1)) * 100)}%)</small>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card chart-card">
          <div className="chart-head">
            <div>
              <h3>How patients book</h3>
              <p className="muted small">Online bookings save front-desk time</p>
            </div>
          </div>
          <div className="source-split">
            <div>
              <strong>{online}</strong>
              <span>Online (website)</span>
            </div>
            <div>
              <strong>{desk}</strong>
              <span>Front desk / phone</span>
            </div>
          </div>
          <p className="muted small">
            {online + desk ? `${Math.round((online / (online + desk)) * 100)}% of bookings were made online.` : ""}
          </p>
        </section>
      </div>

      <section className="card">
        <div className="panel-head">
          <h3>Doctors</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Appointments</th>
                <th>Completed</th>
                <th title="Slots used out of slots offered in their schedule">Utilisation</th>
                <th>No-show</th>
                <th>Cancelled</th>
              </tr>
            </thead>
            <tbody>
              {data.doctors.map((d) => (
                <tr key={d.id}>
                  <td>
                    {d.name}
                    <small className="block muted">{d.department}</small>
                  </td>
                  <td>{d.appointments}</td>
                  <td>{d.completed}</td>
                  <td>
                    <div className="meter" title={`${d.utilisation}% of ${d.slotsOffered} slots`}>
                      <span className="bar-track">
                        <span className="bar-fill" style={{ width: `${Math.min(100, d.utilisation)}%` }} />
                      </span>
                      {d.utilisation}%
                    </div>
                  </td>
                  <td>{d.noShowRate}%</td>
                  <td>{d.cancelRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="panel-head">
          <h3>Recent activity</h3>
          <span className="muted small">Audit log: who did what, kept for 2 years</span>
        </div>
        {activity.length === 0 ? (
          <p className="empty">No activity yet.</p>
        ) : (
          <ul className="activity">
            {activity.map((e) => (
              <li key={e._id}>
                <span className={`role-badge role-${e.actorRole}`}>{e.actorRole || "System"}</span>
                <span>
                  <strong>{e.actorName}</strong> {e.summary || e.action}
                </span>
                <time dateTime={e.at}>{timeAgo(e.at)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
};

export default Analytics;
