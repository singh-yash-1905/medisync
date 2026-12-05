import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

// "Meet our doctors": real data from GET /api/v1/user/doctors.
const DoctorsSection = () => {
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const { data } = await axios.get(
          "http://localhost:4000/api/v1/user/doctors",
          { withCredentials: true }
        );
        setDoctors(data.doctors);
      } catch (error) {
        setDoctors([]);
      }
    };
    fetchDoctors();
  }, []);

  return (
    <section className="section doctors-section">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Our team</span>
          <h2>Meet our doctors</h2>
          <p>Experienced specialists you can book directly online.</p>
        </div>
        {doctors.length > 0 ? (
          <div className="doctors-grid">
            {doctors.map((doctor) => (
              <div className="doctor-card" key={doctor._id}>
                {doctor.docAvatar?.url ? (
                  <img
                    className="doctor-photo"
                    src={doctor.docAvatar.url}
                    alt={`Dr. ${doctor.firstName} ${doctor.lastName}`}
                    loading="lazy"
                  />
                ) : (
                  <div className="doctor-photo initials">
                    {doctor.firstName[0]}
                    {doctor.lastName[0]}
                  </div>
                )}
                <h3>
                  Dr. {doctor.firstName} {doctor.lastName}
                </h3>
                <span className="tag">{doctor.doctorDepartment}</span>
                <Link to="/appointment" className="btn btn-ghost btn-block">
                  Book appointment
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty">Our doctors will be listed here soon.</p>
        )}
      </div>
    </section>
  );
};

export default DoctorsSection;
