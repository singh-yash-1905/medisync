import axios from "axios";
import React, { useContext, useState } from "react";
import { toast } from "react-toastify";
import { Context } from "../main";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { LuUserPlus } from "react-icons/lu";

const Register = () => {
  const { isAuthenticated, setIsAuthenticated } = useContext(Context);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [nic, setNic] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const navigateTo = useNavigate();

  const handleRegistration = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios
        .post(
          "http://localhost:4000/api/v1/user/patient/register",
          { firstName, lastName, email, phone, nic, dob, gender, password },
          {
            withCredentials: true,
            headers: { "Content-Type": "application/json" },
          }
        )
        .then((res) => {
          toast.success(res.data.message);
          setIsAuthenticated(true);
          navigateTo("/");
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
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) {
    return <Navigate to={"/"} />;
  }

  return (
    <div className="container">
      <div className="card auth">
        <div className="auth-side">
          <div>
            <h2>Your health, one account</h2>
            <p>Create a free account to book appointments with our specialists in under a minute.</p>
          </div>
          <img src="/signupheader.png" alt="" />
        </div>
        <div className="auth-form">
          <h1>Create account</h1>
          <p className="muted">All fields are required.</p>
          <form onSubmit={handleRegistration} className="form-grid">
            <div className="field">
              <label htmlFor="reg-first">First name</label>
              <input id="reg-first" type="text" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="reg-last">Last name</label>
              <input id="reg-last" type="text" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
            <div className="field full">
              <label htmlFor="reg-email">Email</label>
              <input id="reg-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="reg-phone">Mobile number</label>
              <input id="reg-phone" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              <small>10 digits</small>
            </div>
            <div className="field">
              <label htmlFor="reg-nic">NIC / Aadhaar</label>
              <input id="reg-nic" type="text" inputMode="numeric" maxLength={12} value={nic} onChange={(e) => setNic(e.target.value)} required />
              <small>12 digits</small>
            </div>
            <div className="field">
              <label htmlFor="reg-dob">Date of birth</label>
              <input id="reg-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="reg-gender">Gender</label>
              <select id="reg-gender" value={gender} onChange={(e) => setGender(e.target.value)} required>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div className="field full">
              <label htmlFor="reg-password">Password</label>
              <input id="reg-password" type="password" autoComplete="new-password" minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} required />
              <small>At least 10 characters</small>
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                <LuUserPlus /> {loading ? "Creating account..." : "Create account"}
              </button>
            </div>
            <p className="muted full">
              Already registered? <Link to="/login" className="link">Log in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
