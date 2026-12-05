import React from "react";
import "./prescription.css";
import { formatDate, formatTime } from "../utils/format";

// The prescription as it looks on paper. Used on screen and when printing
// ("Print / Save as PDF" uses the browser's own print dialog, so no PDF library
// is needed). The same file exists in the patient website and the dashboard.

const ageFrom = (dob) => {
  if (!dob) return "";
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age--;
  return `${age} yrs`;
};

const PrescriptionDocument = ({ prescription, appointmentTime }) => {
  const p = prescription;
  const vitals = Object.entries({
    BP: p.vitals?.bloodPressure,
    Pulse: p.vitals?.pulse,
    Temp: p.vitals?.temperature,
    Weight: p.vitals?.weight,
  }).filter(([, v]) => v);

  return (
    <article className="rx-doc">
      <header className="rx-head">
        <div className="rx-brand">
          <span className="rx-logo" aria-hidden="true">+</span>
          <div>
            <strong>MediSync Clinic</strong>
            <small>Specialist care · Online booking</small>
          </div>
        </div>
        <div className="rx-doctor">
          <strong>Dr. {p.doctor?.name}</strong>
          {p.doctor?.qualifications && <span className="rx-qual">{p.doctor.qualifications}</span>}
          <small>{p.doctor?.department}</small>
          {p.doctor?.registrationNumber && <small>Reg. No. {p.doctor.registrationNumber}</small>}
        </div>
      </header>

      <section className="rx-patient">
        <div>
          <small>Patient</small>
          <strong>{p.patient?.name}</strong>
        </div>
        <div>
          <small>Age / Gender</small>
          <strong>
            {ageFrom(p.patient?.dob)} {p.patient?.gender ? `/ ${p.patient.gender}` : ""}
          </strong>
        </div>
        <div>
          <small>Visit</small>
          <strong>
            {formatDate(p.visitDate)}
            {appointmentTime ? `, ${formatTime(appointmentTime)}` : ""}
          </strong>
        </div>
      </section>

      {vitals.length > 0 && (
        <section className="rx-vitals">
          {vitals.map(([label, value]) => (
            <span key={label}>
              <small>{label}</small> {value}
            </span>
          ))}
        </section>
      )}

      {p.allergies && (
        <p className="rx-allergy">
          <strong>Allergies:</strong> {p.allergies}
        </p>
      )}

      {p.complaints && (
        <section className="rx-block">
          <h4>Complaints</h4>
          <p>{p.complaints}</p>
        </section>
      )}
      <section className="rx-block">
        <h4>Diagnosis</h4>
        <p>{p.diagnosis}</p>
      </section>

      <section className="rx-block">
        <h4 className="rx-symbol">℞</h4>
        {p.medicines?.length ? (
          <table className="rx-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Medicine</th>
                <th>Dose</th>
                <th>When</th>
                <th>For</th>
                <th>Instructions</th>
              </tr>
            </thead>
            <tbody>
              {p.medicines.map((m, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td><strong>{m.name}</strong></td>
                  <td>{m.dosage}</td>
                  <td>{m.frequency}</td>
                  <td>{m.duration}</td>
                  <td>{m.instructions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="rx-muted">No medicines prescribed.</p>
        )}
        <p className="rx-legend">When: morning-afternoon-night, e.g. 1-0-1 = one in the morning and one at night.</p>
      </section>

      {p.advice && (
        <section className="rx-block">
          <h4>Advice</h4>
          <p>{p.advice}</p>
        </section>
      )}

      <footer className="rx-foot">
        <div>
          {p.followUpDate ? (
            <>
              <small>Follow-up</small>
              <strong>{formatDate(p.followUpDate)}</strong>
            </>
          ) : (
            <small>No follow-up needed unless symptoms continue.</small>
          )}
        </div>
        <div className="rx-sign">
          <span>Dr. {p.doctor?.name}</span>
          {p.doctor?.registrationNumber && <small>Reg. No. {p.doctor.registrationNumber}</small>}
          <small>Issued {formatDate(p.createdAt)}</small>
        </div>
      </footer>
    </article>
  );
};

export default PrescriptionDocument;
