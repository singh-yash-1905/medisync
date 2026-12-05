import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axios from "axios";
import { LuCalendarPlus, LuUser, LuStethoscope } from "react-icons/lu";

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
  hasVisited: false,
};

// Front desk: book an appointment for a walk-in or phone-in patient.
// If the email matches a registered patient, the backend links the booking to them.
const BookAppointment = () => {
  const [form, setForm] = useState(emptyForm);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigateTo = useNavigate();

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await axios.get("http://localhost:4000/api/v1/user/doctors", {
        withCredentials: true,
      });
      setDoctors(data.doctors);
    };
    fetchDoctors();
  }, []);

  // One change handler for every field, using the input's name.
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
      // Picking a new department clears the doctor choice.
      ...(name === "department" ? { doctorId: "" } : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await axios.post(
        "http://localhost:4000/api/v1/appointment/staff/post",
        form,
        { withCredentials: true, headers: { "Content-Type": "application/json" } }
      );
      toast.success(data.message);
      navigateTo("/");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not book appointment");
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
