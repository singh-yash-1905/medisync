import React from "react";
import { LuCheckCircle2 } from "react-icons/lu";

const points = [
  "Nine specialist departments with experienced, verified doctors",
  "Online booking that our team reviews and confirms quickly",
  "Modern diagnostics, from radiology to cardiac care",
  "Care plans that put the patient, not the paperwork, first",
];

const Biography = ({ imageUrl }) => {
  return (
    <section className="section">
      <div className="container about">
        <div className="about-image">
          <img src={imageUrl} alt="The MediSync care team" />
        </div>
        <div>
          <span className="eyebrow">About us</span>
          <h2>Modern medicine with a personal touch</h2>
          <p>
            MediSync Medical Institute brings specialists, diagnostics and
            patient services together in one place. Our goal is simple: make
            good healthcare easy to reach, from booking your first appointment
            to your follow-up visit.
          </p>
          <ul className="checklist">
            {points.map((point) => (
              <li key={point}>
                <LuCheckCircle2 />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default Biography;
