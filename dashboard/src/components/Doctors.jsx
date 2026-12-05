import axios from "axios";
import React, { useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Context } from "../main";
import { Navigate, Link } from "react-router-dom";
import { LuMail, LuPhone, LuCake, LuCreditCard, LuUser, LuUserPlus, LuStethoscope } from "react-icons/lu";

const Doctors = () => {
  const [doctors, setDoctors] = useState([]);
  const { isAuthenticated, user } = useContext(Context);
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const { data } = await axios.get(
          "http://localhost:4000/api/v1/user/staff/doctors",
          { withCredentials: true }
        );
        setDoctors(data.doctors);
      } catch (error) {
        toast.error(error.response?.data?.message || "Could not load doctors");
      }
    };
    fetchDoctors();
  }, []);

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }
  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>Doctors</h1>
          <p>{doctors.length} registered doctor(s)</p>
        </div>
        {user.role === "Admin" && (
          <Link to="/doctor/addnew" className="btn btn-primary">
            <LuUserPlus /> Add doctor
          </Link>
        )}
      </div>

      {doctors.length > 0 ? (
        <div className="grid">
          {doctors.map((element) => (
            <div className="card doctor" key={element._id}>
              {element.docAvatar?.url ? (
                <img className="doctor-photo" src={element.docAvatar.url} alt={`${element.firstName} ${element.lastName}`} />
              ) : (
                <div className="doctor-photo initials">
                  {element.firstName[0]}
                  {element.lastName[0]}
                </div>
              )}
              <h3>Dr. {element.firstName} {element.lastName}</h3>
              <span className="pill">{element.doctorDepartment}</span>
              <div className="details">
                <div><LuMail /><span>{element.email}</span></div>
                <div><LuPhone /><span>{element.phone}</span></div>
                <div><LuCake /><span>{element.dob.substring(0, 10)}</span></div>
                <div><LuCreditCard /><span>{element.nic}</span></div>
                <div><LuUser /><span>{element.gender}</span></div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty">
          <LuStethoscope />
          <p>No registered doctors yet.</p>
        </div>
      )}
    </main>
  );
};

export default Doctors;
