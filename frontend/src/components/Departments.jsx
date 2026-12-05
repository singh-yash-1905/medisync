import React from "react";

const departmentsArray = [
  { name: "Pediatrics", imageUrl: "/departments/pedia.jpg" },
  { name: "Orthopedics", imageUrl: "/departments/ortho.jpg" },
  { name: "Cardiology", imageUrl: "/departments/cardio.jpg" },
  { name: "Neurology", imageUrl: "/departments/neuro.jpg" },
  { name: "Oncology", imageUrl: "/departments/onco.jpg" },
  { name: "Radiology", imageUrl: "/departments/radio.jpg" },
  { name: "Physical Therapy", imageUrl: "/departments/therapy.jpg" },
  { name: "Dermatology", imageUrl: "/departments/derma.jpg" },
  { name: "ENT", imageUrl: "/departments/ent.jpg" },
];

// A responsive grid instead of the old carousel: every department is visible at once.
const Departments = () => {
  return (
    <section className="section" id="departments">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Departments</span>
          <h2>Specialist care under one roof</h2>
          <p>From children's health to cancer care, our departments cover every stage of life.</p>
        </div>
        <div className="departments-grid">
          {departmentsArray.map((depart) => (
            <div key={depart.name} className="department">
              <img src={depart.imageUrl} alt={depart.name} loading="lazy" />
              <span>{depart.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Departments;
