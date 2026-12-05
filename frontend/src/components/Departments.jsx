import React from "react";
import { LuArrowRight } from "react-icons/lu";
import { departments } from "../data/departments";

// Department cards. Clicking one shows that department's doctors just below
// (handled by Home), instead of sending the visitor away to a blank form.
const Departments = ({ doctors, selected, onSelect }) => {
  const countFor = (name) => doctors.filter((d) => d.doctorDepartment === name).length;

  return (
    <section className="section" id="departments">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Departments</span>
          <h2>Specialist care under one roof</h2>
          <p>Choose a department to see its doctors and book in a few clicks.</p>
        </div>
        <div className="departments-grid">
          {departments.map(({ name, icon: Icon, image, blurb }) => {
            const count = countFor(name);
            return (
              <button
                type="button"
                key={name}
                className={`department${selected === name ? " active" : ""}`}
                onClick={() => onSelect(name)}
                aria-pressed={selected === name}
              >
                <img src={image} alt="" loading="lazy" />
                <span className="department-icon">
                  <Icon />
                </span>
                <span className="department-body">
                  <strong>{name}</strong>
                  <small>{blurb}</small>
                  <span className="department-meta">
                    {count === 0 ? "Coming soon" : `${count} doctor${count > 1 ? "s" : ""}`}
                    <LuArrowRight />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Departments;
