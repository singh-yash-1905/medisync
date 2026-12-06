import React, { useContext, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LuUserPlus, LuImagePlus } from "react-icons/lu";
import { Context } from "../main";
import api from "@shared/api";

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

const AddNewDoctor = () => {
  const { isAuthenticated, setIsAuthenticated } = useContext(Context);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [nic, setNic] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [password, setPassword] = useState("");
  const [doctorDepartment, setDoctorDepartment] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [docAvatar, setDocAvatar] = useState("");
  const [docAvatarPreview, setDocAvatarPreview] = useState("");
  const [loading, setLoading] = useState(false);

  const navigateTo = useNavigate();

  const handleAvatar = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setDocAvatarPreview(reader.result);
      setDocAvatar(file);
    };
  };

  const handleAddNewDoctor = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("firstName", firstName);
      formData.append("lastName", lastName);
      formData.append("email", email);
      formData.append("phone", phone);
      formData.append("password", password);
      formData.append("nic", nic);
      formData.append("dob", dob);
      formData.append("gender", gender);
      formData.append("doctorDepartment", doctorDepartment);
      formData.append("registrationNumber", registrationNumber);
      formData.append("qualifications", qualifications);
      // The photo is optional: only send it if one was chosen.
      if (docAvatar) formData.append("docAvatar", docAvatar);
      await api
        .post("/user/doctor/addnew", formData, {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        })
        .then((res) => {
          toast.success(res.data.message);
          setIsAuthenticated(true);
          navigateTo("/doctors");
          setFirstName("");
          setLastName("");
          setEmail("");
          setPhone("");
          setNic("");
          setDob("");
          setGender("");
          setPassword("");
        });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not add doctor");
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }
  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>Add doctor</h1>
          <p>New doctors appear on the patient website straight away.</p>
        </div>
      </div>
      <section className="card form-card">
        <form onSubmit={handleAddNewDoctor} className="form-grid">
          <div className="full avatar-upload">
            {docAvatarPreview ? (
              <img src={docAvatarPreview} alt="Doctor preview" />
            ) : (
              <span className="placeholder"><LuImagePlus /></span>
            )}
            <div>
              <label className="btn btn-ghost" htmlFor="d-avatar">
                {docAvatarPreview ? "Change photo" : "Upload photo"}
              </label>
              <input id="d-avatar" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatar} />
              <p>Optional. PNG, JPG or WEBP. Uploading needs Cloudinary keys in Backend/.env.</p>
            </div>
          </div>
          <div className="field">
            <label htmlFor="d-first">First name</label>
            <input id="d-first" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="d-last">Last name</label>
            <input id="d-last" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="d-email">Email</label>
            <input id="d-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="d-phone">Mobile number</label>
            <input id="d-phone" type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="d-nic">NIC / Aadhaar</label>
            <input id="d-nic" type="text" inputMode="numeric" maxLength={12} value={nic} onChange={(e) => setNic(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="d-dob">Date of birth</label>
            <input id="d-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="d-gender">Gender</label>
            <select id="d-gender" value={gender} onChange={(e) => setGender(e.target.value)} required>
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="d-dept">Department</label>
            <select id="d-dept" value={doctorDepartment} onChange={(e) => setDoctorDepartment(e.target.value)} required>
              <option value="">Select department</option>
              {departmentsArray.map((depart) => (
                <option value={depart} key={depart}>
                  {depart}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="d-reg">Medical registration no.</label>
            <input id="d-reg" placeholder="e.g. MMC-2011-48213" value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)} required />
            <small>Printed on every prescription (NMC requirement).</small>
          </div>
          <div className="field">
            <label htmlFor="d-qual">Qualifications</label>
            <input id="d-qual" placeholder="e.g. MBBS, MD (Medicine)" value={qualifications}
              onChange={(e) => setQualifications(e.target.value)} />
          </div>
          <div className="field full">
            <label htmlFor="d-password">Password</label>
            <input id="d-password" type="password" autoComplete="new-password" minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} required />
            <small>At least 10 characters</small>
          </div>
          <div className="full form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <LuUserPlus /> {loading ? "Adding..." : "Add doctor"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};

export default AddNewDoctor;
