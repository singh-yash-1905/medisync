import axios from "axios";
import React, { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { LuUser, LuStethoscope, LuCalendarCheck, LuInfo } from "react-icons/lu";
import { Context } from "../main";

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

// Today's date as YYYY-MM-DD, so the date picker can't choose a past day.
const today = new Date().toISOString().split("T")[0];

const AppointmentForm = () => {
  const { isAuthenticated, user } = useContext(Context);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [nic, setNic] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [appointmentDate, setAppointmentDate] = useState("");
  const [department, setDepartment] = useState("Pediatrics");
  const [doctorId, setDoctorId] = useState("");
  const [address, setAddress] = useState("");
  const [hasVisited, setHasVisited] = useState(false);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchDoctors = async () => {
      const { data } = await axios.get(
        "http://localhost:4000/api/v1/user/doctors",
        { withCredentials: true }
      );
      setDoctors(data.doctors);
    };
    fetchDoctors();
  }, []);

  // Fill in the patient's details from their account so they don't retype them.
  useEffect(() => {
    if (!user?._id) return;
    setFirstName(user.firstName ?? "");
    setLastName(user.lastName ?? "");
    setEmail(user.email ?? "");
    setPhone(user.phone ?? "");
    setNic(user.nic ?? "");
    setDob(user.dob ? user.dob.substring(0, 10) : "");
    setGender(user.gender ?? "");
  }, [user]);

  const departmentDoctors = doctors.filter(
    (doctor) => doctor.doctorDepartment === department
  );

  const handleAppointment = async (e) => {
    e.preventDefault();
    if (!doctorId) {
      toast.error("Please choose a doctor");
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(
        "http://localhost:4000/api/v1/appointment/post",
        {
          firstName,
          lastName,
          email,
          phone,
          nic,
          dob,
          gender,
          appointment_date: appointmentDate,
          department,
          doctorId,
          hasVisited: Boolean(hasVisited),
          address,
        },
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      toast.success(data.message);
      setAppointmentDate("");
      setDoctorId("");
      setHasVisited(false);
      setAddress("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not book appointment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container appointment-layout">
      <div className="card">
        {!isAuthenticated && (
          <div className="notice">
            <LuInfo />
            <span>
              Please <Link to="/login" className="link">log in</Link> or{" "}
              <Link to="/register" className="link">create an account</Link> to book.
            </span>
          </div>
        )}
        <form onSubmit={handleAppointment} className="form-grid">
          <h3 className="form-section-title">
            <LuUser /> Patient details
          </h3>
          <div className="field">
            <label htmlFor="ap-first">First name</label>
            <input id="ap-first" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ap-last">Last name</label>
            <input id="ap-last" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ap-email">Email</label>
            <input id="ap-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ap-phone">Mobile number</label>
            <input id="ap-phone" type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ap-nic">NIC / Aadhaar</label>
            <input id="ap-nic" type="text" inputMode="numeric" maxLength={12} value={nic} onChange={(e) => setNic(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ap-dob">Date of birth</label>
            <input id="ap-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="ap-gender">Gender</label>
            <select id="ap-gender" value={gender} onChange={(e) => setGender(e.target.value)} required>
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div className="field full">
            <label htmlFor="ap-address">Address</label>
            <textarea id="ap-address" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} required />
          </div>

          <h3 className="form-section-title">
            <LuStethoscope /> Visit details
          </h3>
          <div className="field">
            <label htmlFor="ap-dept">Department</label>
            <select
              id="ap-dept"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setDoctorId("");
              }}
            >
              {departmentsArray.map((depart) => (
                <option value={depart} key={depart}>
                  {depart}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ap-doctor">Doctor</label>
            <select id="ap-doctor" value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
              <option value="">
                {departmentDoctors.length ? "Select doctor" : "No doctors in this department yet"}
              </option>
              {departmentDoctors.map((doctor) => (
                <option value={doctor._id} key={doctor._id}>
                  Dr. {doctor.firstName} {doctor.lastName}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ap-date">Appointment date</label>
            <input id="ap-date" type="date" min={today} value={appointmentDate} onChange={(e) => setAppointmentDate(e.target.value)} required />
          </div>
          <div className="field" style={{ justifyContent: "flex-end" }}>
            <label className="checkbox">
              <input type="checkbox" checked={hasVisited} onChange={(e) => setHasVisited(e.target.checked)} />
              I have visited MediSync before
            </label>
          </div>

          <div className="full form-footer">
            <button type="submit" className="btn btn-primary" disabled={loading || !isAuthenticated}>
              <LuCalendarCheck /> {loading ? "Booking..." : "Book appointment"}
            </button>
          </div>
        </form>
      </div>

      <aside className="card aside-card">
        <h3>How it works</h3>
        <ol className="steps">
          <li>
            <b>1</b>
            <div>
              <strong>Choose a doctor</strong>
              <p>Pick a department, then a specialist.</p>
            </div>
          </li>
          <li>
            <b>2</b>
            <div>
              <strong>Pick a date</strong>
              <p>Any day from today onwards.</p>
            </div>
          </li>
          <li>
            <b>3</b>
            <div>
              <strong>Get confirmed</strong>
              <p>Our team reviews and accepts your request.</p>
            </div>
          </li>
        </ol>
      </aside>
    </div>
  );
};

export default AppointmentForm;
