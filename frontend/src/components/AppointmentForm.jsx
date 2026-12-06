import api from "@shared/api";
import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  LuCalendarCheck,
  LuCheck,
  LuInfo,
  LuLogIn,
  LuPencil,
  LuStethoscope,
  LuCalendarDays,
  LuUser,
  LuClock,
} from "react-icons/lu";
import { Context } from "../main";
import { departments, departmentNames } from "../data/departments";
import { formatTime } from "@shared/format";

// YYYY-MM-DD in the visitor's own time zone.
const isoDay = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const today = isoDay(new Date());

// The next 7 days as quick-pick buttons ("Today", "Tomorrow", "Wed 10", ...).
const quickDates = Array.from({ length: 7 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() + i);
  return {
    value: isoDay(date),
    top: i === 0 ? "Today" : i === 1 ? "Tomorrow" : date.toLocaleDateString(undefined, { weekday: "short" }),
    bottom: date.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
  };
});

// 0 = Sunday ... 6 = Saturday, for a "YYYY-MM-DD" date (same rule as the backend).
const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

const prettyDate = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

const emptyPatient = { firstName: "", lastName: "", email: "", phone: "", nic: "", dob: "", gender: "" };

const AppointmentForm = () => {
  const { isAuthenticated, user } = useContext(Context);
  const navigate = useNavigate();
  const location = useLocation();
  // The department and doctor live in the URL (?department=Cardiology&doctor=ID),
  // so links from the home page arrive pre-selected and a refresh keeps the choice.
  const [searchParams, setSearchParams] = useSearchParams();
  const urlDepartment = searchParams.get("department");
  const department = departmentNames.includes(urlDepartment) ? urlDepartment : departmentNames[0];
  const doctorId = searchParams.get("doctor") || "";

  const [doctors, setDoctors] = useState([]);
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  // Free/taken slots for the chosen doctor and day, loaded from the API.
  const [slots, setSlots] = useState({ loading: false, working: true, reason: null, list: [] });
  const [slotsVersion, setSlotsVersion] = useState(0); // bump to reload slots
  const [patient, setPatient] = useState(emptyPatient);
  const [editingDetails, setEditingDetails] = useState(false);
  const [address, setAddress] = useState("");
  const [hasVisited, setHasVisited] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api
      .get("/user/doctors")
      .then(({ data }) => setDoctors(data.doctors))
      .catch(() => toast.error("Couldn't load doctors"));
  }, []);

  // Fill in the patient's details from their account so they don't retype them.
  useEffect(() => {
    if (!user?._id) return;
    setPatient({
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
      email: user.email ?? "",
      phone: user.phone ?? "",
      nic: user.nic ?? "",
      dob: user.dob ? user.dob.substring(0, 10) : "",
      gender: user.gender ?? "",
    });
  }, [user]);

  const departmentDoctors = useMemo(
    () => doctors.filter((d) => d.doctorDepartment === department),
    [doctors, department]
  );
  const selectedDoctor = departmentDoctors.find((d) => d._id === doctorId);
  const departmentInfo = departments.find((d) => d.name === department);

  const chooseDepartment = (name) => setSearchParams({ department: name }, { replace: true });
  const chooseDoctor = (id) => setSearchParams({ department, doctor: id }, { replace: true });

  // Is the chosen doctor off on this date? (Used to grey out the day buttons.)
  const doctorIsOff = (date) => {
    if (!selectedDoctor?.schedule) return false;
    const { workingDays, unavailableDates } = selectedDoctor.schedule;
    return unavailableDates.includes(date) || !workingDays.includes(weekdayOf(date));
  };

  // Load the slots whenever the doctor or the day changes.
  useEffect(() => {
    setAppointmentTime("");
    if (!selectedDoctor || !appointmentDate) {
      setSlots({ loading: false, working: true, reason: null, list: [] });
      return;
    }
    let cancelled = false; // ignore a slow answer if the user has already picked something else
    setSlots((s) => ({ ...s, loading: true }));
    api
      .get("/appointment/slots", { params: { doctorId: selectedDoctor._id, date: appointmentDate } })
      .then(({ data }) => {
        if (!cancelled) setSlots({ loading: false, working: data.working, reason: data.reason, list: data.slots });
      })
      .catch(() => {
        if (!cancelled) setSlots({ loading: false, working: false, reason: "Couldn't load times", list: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDoctor, appointmentDate, slotsVersion]);

  const freeCount = slots.list.filter((s) => s.available).length;
  const slotGroups = [
    { label: "Morning", items: slots.list.filter((s) => s.time < "12:00") },
    { label: "Afternoon", items: slots.list.filter((s) => s.time >= "12:00" && s.time < "17:00") },
    { label: "Evening", items: slots.list.filter((s) => s.time >= "17:00") },
  ].filter((g) => g.items.length > 0);

  const setField = (field) => (e) => setPatient((p) => ({ ...p, [field]: e.target.value }));
  const showDetailFields = !isAuthenticated || editingDetails;

  const handleAppointment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      // Come back to this exact page (with the doctor still chosen) after logging in.
      navigate(`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (!selectedDoctor) return toast.error("Please choose a doctor");
    if (!appointmentDate) return toast.error("Please choose a date");
    if (!appointmentTime) return toast.error("Please choose a time");
    setLoading(true);
    try {
      const { data } = await api.post("/appointment/post", {
        ...patient,
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        department,
        doctorId,
        hasVisited,
        address,
      });
      toast.success(data.message || "Appointment requested");
      navigate("/my-appointments");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not book appointment");
      // 409 = someone else just took the slot: reload so it shows as taken.
      if (error.response?.status === 409) setSlotsVersion((v) => v + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container appointment-layout">
      <form onSubmit={handleAppointment} className="booking">
        {/* Step 1: department and doctor */}
        <section className="card booking-step">
          <h3 className="step-title">
            <span className="step-number">1</span> Choose a specialist
          </h3>
          <div className="chips" role="radiogroup" aria-label="Department">
            {departments.map(({ name, icon: Icon }) => (
              <button
                type="button"
                key={name}
                role="radio"
                aria-checked={department === name}
                className={`chip${department === name ? " active" : ""}`}
                onClick={() => chooseDepartment(name)}
              >
                <Icon /> {name}
              </button>
            ))}
          </div>
          <p className="muted step-hint">{departmentInfo?.blurb}</p>

          {departmentDoctors.length > 0 ? (
            <div className="doctor-options" role="radiogroup" aria-label="Doctor">
              {departmentDoctors.map((doctor) => {
                const active = doctor._id === doctorId;
                return (
                  <button
                    type="button"
                    key={doctor._id}
                    role="radio"
                    aria-checked={active}
                    className={`doctor-option${active ? " active" : ""}`}
                    onClick={() => chooseDoctor(doctor._id)}
                  >
                    {doctor.docAvatar?.url ? (
                      <img src={doctor.docAvatar.url} alt="" />
                    ) : (
                      <span className="avatar">
                        {doctor.firstName[0]}
                        {doctor.lastName[0]}
                      </span>
                    )}
                    <span>
                      <strong>
                        Dr. {doctor.firstName} {doctor.lastName}
                      </strong>
                      <small>{doctor.doctorDepartment}</small>
                    </span>
                    <span className="check">{active && <LuCheck />}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="notice">
              <LuInfo /> No doctors in {department} yet. Please choose another department.
            </p>
          )}
        </section>

        {/* Step 2: day and time */}
        <section className="card booking-step">
          <h3 className="step-title">
            <span className="step-number">2</span> Pick a day and time
          </h3>
          <div className="date-options">
            {quickDates.map((d) => {
              const off = doctorIsOff(d.value);
              return (
                <button
                  type="button"
                  key={d.value}
                  className={`date-option${appointmentDate === d.value ? " active" : ""}`}
                  onClick={() => setAppointmentDate(d.value)}
                  aria-pressed={appointmentDate === d.value}
                  disabled={off}
                  title={off ? "The doctor isn't available this day" : undefined}
                >
                  <span>{d.top}</span>
                  <strong>{d.bottom}</strong>
                  {off && <em>Off</em>}
                </button>
              );
            })}
          </div>
          <div className="field other-date">
            <label htmlFor="ap-date">Or choose another date</label>
            <input
              id="ap-date"
              type="date"
              min={today}
              value={appointmentDate}
              onChange={(e) => setAppointmentDate(e.target.value)}
            />
          </div>

          {/* Time slots: only once a doctor and a day are chosen */}
          <div className="slots" aria-live="polite">
            {!selectedDoctor || !appointmentDate ? (
              <p className="muted">Choose a doctor and a day to see available times.</p>
            ) : slots.loading ? (
              <p className="muted">Loading available times...</p>
            ) : !slots.working ? (
              <p className="notice">
                <LuInfo /> {slots.reason}. Please pick another day.
              </p>
            ) : freeCount === 0 ? (
              <p className="notice">
                <LuInfo /> No free times left on this day. Please pick another day.
              </p>
            ) : (
              <>
                <p className="slots-head">
                  <LuClock /> {freeCount} time{freeCount > 1 ? "s" : ""} available
                </p>
                {slotGroups.map((group) => (
                  <div className="slot-group" key={group.label}>
                    <span className="slot-group-label">{group.label}</span>
                    <div className="slot-grid" role="radiogroup" aria-label={`${group.label} times`}>
                      {group.items.map((slot) => (
                        <button
                          type="button"
                          key={slot.time}
                          role="radio"
                          aria-checked={appointmentTime === slot.time}
                          className={`slot${appointmentTime === slot.time ? " active" : ""}`}
                          disabled={!slot.available}
                          onClick={() => setAppointmentTime(slot.time)}
                          title={slot.available ? undefined : "Already booked or passed"}
                        >
                          {formatTime(slot.time)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>

        {/* Step 3: patient details */}
        <section className="card booking-step">
          <h3 className="step-title">
            <span className="step-number">3</span> Your details
          </h3>

          {!isAuthenticated && (
            <p className="notice">
              <LuInfo />
              <span>
                You'll need an account to book. <Link to={`/register?redirect=${encodeURIComponent(location.pathname + location.search)}`} className="link">Create one</Link> in a
                minute, or log in when you press the button below.
              </span>
            </p>
          )}

          {isAuthenticated && !editingDetails && (
            <div className="patient-summary">
              <span className="avatar">
                {patient.firstName[0]}
                {patient.lastName[0]}
              </span>
              <div>
                <strong>
                  {patient.firstName} {patient.lastName}
                </strong>
                <small>
                  {patient.email} · {patient.phone}
                </small>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingDetails(true)}>
                <LuPencil /> Edit
              </button>
            </div>
          )}

          {isAuthenticated && (
            <div className="form-grid">
              {showDetailFields && (
                <>
                  <div className="field">
                    <label htmlFor="ap-first">First name</label>
                    <input id="ap-first" value={patient.firstName} onChange={setField("firstName")} required />
                  </div>
                  <div className="field">
                    <label htmlFor="ap-last">Last name</label>
                    <input id="ap-last" value={patient.lastName} onChange={setField("lastName")} required />
                  </div>
                  <div className="field">
                    <label htmlFor="ap-email">Email</label>
                    <input id="ap-email" type="email" value={patient.email} onChange={setField("email")} required />
                  </div>
                  <div className="field">
                    <label htmlFor="ap-phone">Mobile number</label>
                    <input id="ap-phone" type="tel" inputMode="numeric" pattern="\d{10}" title="10 digits"
                      maxLength={10} value={patient.phone} onChange={setField("phone")} required />
                  </div>
                  <div className="field">
                    <label htmlFor="ap-nic">NIC / Aadhaar</label>
                    <input id="ap-nic" inputMode="numeric" pattern="\d{12}" title="12 digits"
                      maxLength={12} value={patient.nic} onChange={setField("nic")} required />
                  </div>
                  <div className="field">
                    <label htmlFor="ap-dob">Date of birth</label>
                    <input id="ap-dob" type="date" max={today} value={patient.dob} onChange={setField("dob")} required />
                  </div>
                  <div className="field">
                    <label htmlFor="ap-gender">Gender</label>
                    <select id="ap-gender" value={patient.gender} onChange={setField("gender")} required>
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                </>
              )}
              <div className="field full">
                <label htmlFor="ap-address">Address</label>
                <textarea id="ap-address" rows={2} value={address} onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no., street, city" required />
              </div>
              <label className="checkbox full">
                <input type="checkbox" checked={hasVisited} onChange={(e) => setHasVisited(e.target.checked)} />
                I have visited MediSync before
              </label>
            </div>
          )}
        </section>

        <button type="submit" className="btn btn-primary btn-lg booking-submit" disabled={loading}>
          {isAuthenticated ? (
            <>
              <LuCalendarCheck /> {loading ? "Booking..." : "Request appointment"}
            </>
          ) : (
            <>
              <LuLogIn /> Log in to book
            </>
          )}
        </button>
      </form>

      {/* Live summary: always shows what's been chosen so far. */}
      <aside className="card aside-card booking-summary" aria-live="polite">
        <h3>Your booking</h3>
        <ul>
          <li className={department ? "done" : ""}>
            <LuStethoscope />
            <div>
              <small>Department</small>
              <strong>{department}</strong>
            </div>
          </li>
          <li className={selectedDoctor ? "done" : ""}>
            <LuUser />
            <div>
              <small>Doctor</small>
              <strong>
                {selectedDoctor ? `Dr. ${selectedDoctor.firstName} ${selectedDoctor.lastName}` : "Not chosen yet"}
              </strong>
            </div>
          </li>
          <li className={appointmentDate ? "done" : ""}>
            <LuCalendarDays />
            <div>
              <small>Date</small>
              <strong>{appointmentDate ? prettyDate(appointmentDate) : "Not chosen yet"}</strong>
            </div>
          </li>
          <li className={appointmentTime ? "done" : ""}>
            <LuClock />
            <div>
              <small>Time</small>
              <strong>
                {appointmentTime
                  ? `${formatTime(appointmentTime)} (${selectedDoctor?.schedule?.slotMinutes ?? 30} min)`
                  : "Not chosen yet"}
              </strong>
            </div>
          </li>
        </ul>
        <p className="muted">
          Our team reviews every request and confirms it, usually within a few hours. You can track it under
          My Appointments.
        </p>
      </aside>
    </div>
  );
};

export default AppointmentForm;
