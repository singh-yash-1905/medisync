import React, { useContext, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { LuArrowLeft, LuPrinter } from "react-icons/lu";
import api from "../api";
import { Context } from "../main";
import PrescriptionDocument from "../components/PrescriptionDocument";

// /prescription/:appointmentId: the patient's own prescription, printable.
const PrescriptionView = () => {
  const { appointmentId } = useParams();
  const { isAuthenticated } = useContext(Context);
  const [prescription, setPrescription] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get(`/prescription/patient/appointment/${appointmentId}`)
      .then(({ data }) => setPrescription(data.prescription))
      .catch((err) => setError(err.response?.data?.message || "Couldn't load the prescription"));
  }, [appointmentId, isAuthenticated]);

  if (!isAuthenticated) return <Navigate to={`/login?redirect=/prescription/${appointmentId}`} />;

  return (
    <section className="section section-tight">
      <div className="container">
        <div className="rx-toolbar">
          <Link to="/my-appointments" className="link-back">
            <LuArrowLeft /> My appointments
          </Link>
          {prescription && (
            <button className="btn btn-primary" onClick={() => window.print()}>
              <LuPrinter /> Print / Save as PDF
            </button>
          )}
        </div>
        {error ? (
          <p className="notice">{error}</p>
        ) : prescription ? (
          <PrescriptionDocument prescription={prescription} />
        ) : (
          <p className="muted">Loading...</p>
        )}
      </div>
    </section>
  );
};

export default PrescriptionView;
