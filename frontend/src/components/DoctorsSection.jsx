import React, { forwardRef } from "react";
import { Link } from "react-router-dom";
import { LuCalendarPlus } from "react-icons/lu";
import { bookingLink, departmentNames } from "../data/departments";

// "Meet our doctors", filterable by department. Each "Book" button opens the
// booking form with this doctor and department already selected.
// forwardRef lets Home scroll this section into view.
const DoctorsSection = forwardRef(({ doctors, loading, department, onDepartmentChange }, ref) => {
  // Only show filter chips for departments that actually have doctors.
  const available = departmentNames.filter((name) => doctors.some((d) => d.doctorDepartment === name));
  const visible = department === "All" ? doctors : doctors.filter((d) => d.doctorDepartment === department);

  return (
    <section className="section doctors-section" id="doctors" ref={ref}>
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Our team</span>
          <h2>Meet our doctors</h2>
          <p>Experienced specialists you can book directly online.</p>
        </div>

        {doctors.length > 0 && (
          <div className="chips" role="tablist" aria-label="Filter doctors by department">
            {["All", ...available].map((name) => (
              <button
                type="button"
                key={name}
                role="tab"
                aria-selected={department === name}
                className={`chip${department === name ? " active" : ""}`}
                onClick={() => onDepartmentChange(name)}
              >
                {name}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <p className="empty">Loading doctors...</p>
        ) : visible.length > 0 ? (
          <div className="doctors-grid">
            {visible.map((doctor) => (
              <article className="doctor-card" key={doctor._id}>
                {doctor.docAvatar?.url ? (
                  <img
                    className="doctor-photo"
                    src={doctor.docAvatar.url}
                    alt={`Dr. ${doctor.firstName} ${doctor.lastName}`}
                    loading="lazy"
                  />
                ) : (
                  <div className="doctor-photo initials" aria-hidden="true">
                    {doctor.firstName[0]}
                    {doctor.lastName[0]}
                  </div>
                )}
                <h3>
                  Dr. {doctor.firstName} {doctor.lastName}
                </h3>
                <span className="tag">{doctor.doctorDepartment}</span>
                <Link to={bookingLink(doctor.doctorDepartment, doctor._id)} className="btn btn-soft btn-block">
                  <LuCalendarPlus /> Book with Dr. {doctor.lastName}
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <p className="empty">
            {department === "All"
              ? "Our doctors will be listed here soon."
              : `No doctors in ${department} yet. Please check back soon.`}
          </p>
        )}
      </div>
    </section>
  );
});

DoctorsSection.displayName = "DoctorsSection";
export default DoctorsSection;
