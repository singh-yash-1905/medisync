import React, { useContext, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { LuBadgeCheck, LuCalendarOff, LuClock, LuPlus, LuSave, LuX } from "react-icons/lu";
import api from "@shared/api";
import { Context } from "../main";
import { formatDate, formatTime } from "@shared/format";

// Monday first, the way people read a week. Values are JS day numbers (0 = Sunday).
const WEEK = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];
const SLOT_LENGTHS = [10, 15, 20, 30, 45, 60];
const today = new Date().toISOString().slice(0, 10);

const toMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

// Same rule as the backend (Backend/utils/schedule.js), for the live preview only.
// The backend recalculates the slots itself; nothing here is trusted.
const previewSlots = (s) => {
  if (!s.startTime || !s.endTime || !s.slotMinutes) return [];
  const hasBreak = s.breakStart && s.breakEnd;
  const out = [];
  for (let t = toMinutes(s.startTime); t + s.slotMinutes <= toMinutes(s.endTime); t += s.slotMinutes) {
    if (hasBreak && t < toMinutes(s.breakEnd) && t + s.slotMinutes > toMinutes(s.breakStart)) continue;
    out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return out;
};

// Working hours, lunch break, appointment length and leave days for a doctor.
// Doctors edit their own; Admins can choose any doctor.
const Schedule = () => {
  const { user, setUser } = useContext(Context);
  const isAdmin = user.role === "Admin";
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState(isAdmin ? "" : user._id);
  const [schedule, setSchedule] = useState(null);
  const [hasBreak, setHasBreak] = useState(true);
  const [leaveDate, setLeaveDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({ registrationNumber: "", qualifications: "" });

  // Admin: load the doctor list and pick the first one.
  useEffect(() => {
    if (!isAdmin) return;
    api.get("/user/staff/doctors").then(({ data }) => {
      setDoctors(data.doctors);
      if (data.doctors[0]) setDoctorId(data.doctors[0]._id);
    });
  }, [isAdmin]);

  useEffect(() => {
    if (!doctorId) return;
    setSchedule(null);
    api
      .get(`/user/doctor/${doctorId}/schedule`)
      .then(({ data }) => {
        setSchedule(data.schedule);
        setProfile(data.profile);
        setHasBreak(Boolean(data.schedule.breakStart && data.schedule.breakEnd));
      })
      .catch((error) => toast.error(error.response?.data?.message || "Couldn't load schedule"));
  }, [doctorId]);

  const effective = useMemo(
    () => (schedule ? { ...schedule, ...(hasBreak ? {} : { breakStart: "", breakEnd: "" }) } : null),
    [schedule, hasBreak]
  );
  const slots = useMemo(() => (effective ? previewSlots(effective) : []), [effective]);

  if (!schedule) {
    return (
      <main className="main">
        <p className="muted">Loading schedule...</p>
      </main>
    );
  }

  const set = (field, value) => setSchedule((s) => ({ ...s, [field]: value }));
  const toggleDay = (day) =>
    set(
      "workingDays",
      schedule.workingDays.includes(day)
        ? schedule.workingDays.filter((d) => d !== day)
        : [...schedule.workingDays, day]
    );
  const addLeave = () => {
    if (!leaveDate) return;
    if (!schedule.unavailableDates.includes(leaveDate)) {
      set("unavailableDates", [...schedule.unavailableDates, leaveDate].sort());
    }
    setLeaveDate("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/user/doctor/${doctorId}/schedule`, effective);
      setSchedule(data.schedule);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't save");
    } finally {
      setSaving(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/user/doctor/${doctorId}/profile`, profile);
      toast.success(data.message);
      // Update the logged-in doctor's details so the "registration number missing" note disappears.
      if (doctorId === user._id) setUser({ ...user, ...data.profile });
    } catch (error) {
      toast.error(error.response?.data?.message || "Couldn't save");
    }
  };

  const upcomingLeave = schedule.unavailableDates.filter((d) => d >= today);

  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>{isAdmin ? "Doctor schedules" : "My schedule"}</h1>
          <p>Patients can only book the times you set here. Existing bookings are not changed.</p>
        </div>
        {isAdmin && (
          <select className="doctor-picker" value={doctorId} onChange={(e) => setDoctorId(e.target.value)}
            aria-label="Doctor">
            {doctors.map((d) => (
              <option key={d._id} value={d._id}>
                Dr. {d.firstName} {d.lastName} ({d.doctorDepartment})
              </option>
            ))}
          </select>
        )}
      </div>

      <form className="card profile-card" onSubmit={saveProfile}>
        <h3>
          <LuBadgeCheck /> Prescription details
        </h3>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="p-reg">Medical registration no.</label>
            <input id="p-reg" placeholder="e.g. MMC-2011-48213" value={profile.registrationNumber}
              onChange={(e) => setProfile((p) => ({ ...p, registrationNumber: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="p-qual">Qualifications</label>
            <input id="p-qual" placeholder="e.g. MBBS, MD (Medicine)" value={profile.qualifications}
              onChange={(e) => setProfile((p) => ({ ...p, qualifications: e.target.value }))} />
          </div>
        </div>
        <button type="submit" className="btn btn-light-outline">
          <LuSave /> Save details
        </button>
      </form>

      <form className="schedule-layout" onSubmit={handleSave}>
        <section className="card schedule-card">
          <h3>Working days</h3>
          <div className="day-toggles">
            {WEEK.map(({ day, label }) => (
              <button
                type="button"
                key={day}
                className={schedule.workingDays.includes(day) ? "active" : ""}
                aria-pressed={schedule.workingDays.includes(day)}
                onClick={() => toggleDay(day)}
              >
                {label}
              </button>
            ))}
          </div>

          <h3>Hours</h3>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="s-start">Start</label>
              <input id="s-start" type="time" step="900" value={schedule.startTime}
                onChange={(e) => set("startTime", e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="s-end">End</label>
              <input id="s-end" type="time" step="900" value={schedule.endTime}
                onChange={(e) => set("endTime", e.target.value)} required />
            </div>
            <label className="checkbox full">
              <input type="checkbox" checked={hasBreak} onChange={(e) => {
                setHasBreak(e.target.checked);
                if (e.target.checked && !schedule.breakStart) {
                  setSchedule((s) => ({ ...s, breakStart: "13:00", breakEnd: "14:00" }));
                }
              }} />
              Lunch break
            </label>
            {hasBreak && (
              <>
                <div className="field">
                  <label htmlFor="s-bstart">Break from</label>
                  <input id="s-bstart" type="time" step="900" value={schedule.breakStart}
                    onChange={(e) => set("breakStart", e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="s-bend">Break until</label>
                  <input id="s-bend" type="time" step="900" value={schedule.breakEnd}
                    onChange={(e) => set("breakEnd", e.target.value)} required />
                </div>
              </>
            )}
            <div className="field">
              <label htmlFor="s-slot">Appointment length</label>
              <select id="s-slot" value={schedule.slotMinutes}
                onChange={(e) => set("slotMinutes", Number(e.target.value))}>
                {SLOT_LENGTHS.map((m) => (
                  <option key={m} value={m}>{m} minutes</option>
                ))}
              </select>
            </div>
          </div>

          <h3>Leave and holidays</h3>
          <div className="leave-add">
            <input type="date" min={today} value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)}
              aria-label="Leave date" />
            <button type="button" className="btn btn-light-outline" onClick={addLeave} disabled={!leaveDate}>
              <LuPlus /> Add day off
            </button>
          </div>
          {upcomingLeave.length ? (
            <div className="leave-list">
              {upcomingLeave.map((d) => (
                <span className="leave-chip" key={d}>
                  <LuCalendarOff /> {formatDate(d)}
                  <button type="button" aria-label={`Remove ${d}`}
                    onClick={() => set("unavailableDates", schedule.unavailableDates.filter((x) => x !== d))}>
                    <LuX />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="muted">No upcoming days off.</p>
          )}

          <button type="submit" className="btn btn-primary" disabled={saving}>
            <LuSave /> {saving ? "Saving..." : "Save schedule"}
          </button>
        </section>

        {/* Live preview of what patients will see */}
        <aside className="card schedule-preview">
          <h3>
            <LuClock /> What patients see
          </h3>
          <p className="muted">
            {slots.length} appointment{slots.length === 1 ? "" : "s"} per working day,{" "}
            {schedule.workingDays.length} day{schedule.workingDays.length === 1 ? "" : "s"} a week
          </p>
          <div className="preview-slots">
            {slots.map((t) => (
              <span key={t}>{formatTime(t)}</span>
            ))}
          </div>
        </aside>
      </form>
    </main>
  );
};

export default Schedule;
