import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "@shared/api";
import { LuCalendarPlus, LuUser, LuStethoscope } from "react-icons/lu";
import { formatTime } from "@shared/format";

const departmentsArray = [
  "Pediatrics",
  "Orthopedics",
  "Cardiology",
  "Neurology",
  "Oncology",
  "Radiology",
  "Physical Therapy",
  "Dermatology",
  "ENT",
];

const today = new Date().toISOString().split("T")[0];

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  nic: "",
  dob: "",
  gender: "",
  address: "",
  department: "Pediatrics",
  doctorId: "",
  appointment_date: today,
  appointment_time: "",
  hasVisited: false,
};

// Front desk: book an appointment for a walk-in or phone-in patient.
// If the email matches a registered patient, the backend links the booking to them.
const BookAppointment = () => {
  const [form, setForm] = useState(emptyForm);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [slots, setSlots] = useState({ loading: false, working: true, reason: null, list: [] });
  const navigateTo = useNavigate();

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await api.get("/user/doctors", {
        withCredentials: true,
      });
      setDoctors(data.doctors);
    };
    fetchDoctors();
  }, []);

  // Load the doctor's free times whenever the doctor or date changes.
  const loadSlots = () => {
    if (!form.doctorId || !form.appointment_date) {
      setSlots({ loading: false, working: true, reason: null, list: [] });
      return;
    }
    setSlots((s) => ({ ...s, loading: true }));
    api
      .get("/appointment/slots", { params: { doctorId: form.doctorId, date: form.appointment_date } })
      .then(({ data }) => setSlots({ loading: false, working: data.working, reason: data.reason, list: data.slots }))
      .catch(() => setSlots({ loading: false, working: false, reason: "Couldn't load times", list: [] }));
  };
  useEffect(loadSlots, [form.doctorId, form.appointment_date]);

  // One change handler for every field, using the input's name.
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
      // Picking a new department clears the doctor choice.
      ...(name === "department" ? { doctorId: "", appointment_time: "" } : {}),
      // A new doctor or day means the old time may not exist any more.
      ...(name === "doctorId" || name === "appointment_date" ? { appointment_time: "" } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post(
        "/appointment/staff/post",
        form,
        { withCredentials: true, headers: { "Content-Type": "application/json" } }
      );
      toast.success(data.message);
      navigateTo("/");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not book appointment");
      if (error.response?.status === 409) loadSlots(); // slot just taken: refresh
    } finally {
      setLoading(false);
    }
  };

  const departmentDoctors = doctors.filter((d) => d.doctorDepartment === form.department);

  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>Book appointment</h1>
          <p>For walk-in or phone-in patients. No patient account needed.</p>
        </div>
      </div>
      <section className="card form-card">
        <form onSubmit={handleSubmit} className="form-grid">
          <h3 className="form-section-title full"><LuUser /> Patient</h3>
          <div className="field">
            <label htmlFor="b-first">First name</label>
            <input id="b-first" name="firstName" value={form.firstName} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="b-last">Last name</label>
            <input id="b-last" name="lastName" value={form.lastName} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="b-email">Email</label>
            <input id="b-email" name="email" type="email" value={form.email} onChange={handleChange} required />
            <small>If this patient has an account, the booking is linked to it.</small>
          </div>
          <div className="field">
            <label htmlFor="b-phone">Mobile number</label>
            <input id="b-phone" name="phone" type="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="b-nic">NIC / Aadhaar</label>
            <input id="b-nic" name="nic" inputMode="numeric" maxLength={12} value={form.nic} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="b-dob">Date of birth</label>
            <input id="b-dob" name="dob" type="date" value={form.dob} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="b-gender">Gender</label>
            <select id="b-gender" name="gender" value={form.gender} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-address">Address</label>
            <input id="b-address" name="address" value={form.address} onChange={handleChange} required />
          </div>

          <h3 className="form-section-title full"><LuStethoscope /> Visit</h3>
          <div className="field">
            <label htmlFor="b-dept">Department</label>
            <select id="b-dept" name="department" value={form.department} onChange={handleChange}>
              {departmentsArray.map((depart) => (
                <option key={depart} value={depart}>{depart}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-doctor">Doctor</label>
            <select id="b-doctor" name="doctorId" value={form.doctorId} onChange={handleChange} required>
              <option value="">
                {departmentDoctors.length ? "Select doctor" : "No doctors in this department"}
              </option>
              {departmentDoctors.map((doctor) => (
                <option key={doctor._id} value={doctor._id}>
                  Dr. {doctor.firstName} {doctor.lastName}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="b-date">Date</label>
            <input id="b-date" name="appointment_date" type="date" min={today} value={form.appointment_date} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="b-time">Time</label>
            <select
              id="b-time"
              name="appointment_time"
              value={form.appointment_time}
              onChange={handleChange}
              required
              disabled={!form.doctorId || slots.loading || !slots.working}
            >
              <option value="">
                {!form.doctorId
                  ? "Choose a doctor first"
                  : slots.loading
                  ? "Loading times..."
                  : !slots.working
                  ? slots.reason
                  : slots.list.some((s) => s.available)
                  ? "Select time"
                  : "Fully booked this day"}
              </option>
              {slots.list.map((s) => (
                <option key={s.time} value={s.time} disabled={!s.available}>
                  {formatTime(s.time)}{s.available ? "" : " (booked)"}
                </option>
              ))}
            </select>
          </div>
          <div className="field checkbox-field">
            <label className="checkbox">
              <input type="checkbox" name="hasVisited" checked={form.hasVisited} onChange={handleChange} />
              Returning patient
            </label>
          </div>
          <div className="full form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <LuCalendarPlus /> {loading ? "Booking..." : "Book appointment"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};

export default BookAppointment;
