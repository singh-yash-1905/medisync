import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { LuUsers, LuShieldCheck, LuClipboardList } from "react-icons/lu";
import axios from "axios";

// Which backend route creates which kind of staff account.
const staffRoles = [
  {
    role: "Receptionist",
    url: "http://localhost:4000/api/v1/user/receptionist/addnew",
    icon: <LuClipboardList />,
    text: "Books walk-in patients, manages appointments, reads messages.",
  },
  {
    role: "Admin",
    url: "http://localhost:4000/api/v1/user/admin/addnew",
    icon: <LuShieldCheck />,
    text: "Full access, including adding doctors and staff.",
  },
];

const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  nic: "",
  dob: "",
  gender: "",
  password: "",
};

const AddStaff = () => {
  const [role, setRole] = useState("Receptionist");
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const navigateTo = useNavigate();

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { url } = staffRoles.find((r) => r.role === role);
      const { data } = await axios.post(url, form, {
        withCredentials: true,
        headers: { "Content-Type": "application/json" },
      });
      toast.success(data.message);
      setForm(emptyForm);
      navigateTo("/");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not add staff member");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>Add staff</h1>
          <p>Create a dashboard account for a receptionist or another admin.</p>
        </div>
      </div>
      <section className="card form-card">
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="full role-picker">
            {staffRoles.map((option) => (
              <label key={option.role} className={role === option.role ? "role-option active" : "role-option"}>
                <input
                  type="radio"
                  name="role"
                  value={option.role}
                  checked={role === option.role}
                  onChange={() => setRole(option.role)}
                />
                <span className="icon">{option.icon}</span>
                <span>
                  <strong>{option.role}</strong>
                  <small>{option.text}</small>
                </span>
              </label>
            ))}
          </div>
          <div className="field">
            <label htmlFor="s-first">First name</label>
            <input id="s-first" name="firstName" value={form.firstName} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="s-last">Last name</label>
            <input id="s-last" name="lastName" value={form.lastName} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="s-email">Email</label>
            <input id="s-email" name="email" type="email" value={form.email} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="s-phone">Mobile number</label>
            <input id="s-phone" name="phone" type="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={handleChange} required />
            <small>10 digits</small>
          </div>
          <div className="field">
            <label htmlFor="s-nic">NIC / Aadhaar</label>
            <input id="s-nic" name="nic" inputMode="numeric" maxLength={12} value={form.nic} onChange={handleChange} required />
            <small>12 digits</small>
          </div>
          <div className="field">
            <label htmlFor="s-dob">Date of birth</label>
            <input id="s-dob" name="dob" type="date" value={form.dob} onChange={handleChange} required />
          </div>
          <div className="field">
            <label htmlFor="s-gender">Gender</label>
            <select id="s-gender" name="gender" value={form.gender} onChange={handleChange} required>
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="s-password">Password</label>
            <input id="s-password" name="password" type="password" autoComplete="new-password" minLength={10} value={form.password} onChange={handleChange} required />
            <small>At least 10 characters</small>
          </div>
          <div className="full form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <LuUsers /> {loading ? "Adding..." : `Add ${role.toLowerCase()}`}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
};

export default AddStaff;
