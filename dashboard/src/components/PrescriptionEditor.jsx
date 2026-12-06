import React, { useContext, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import {
  LuAlertTriangle,
  LuArrowLeft,
  LuCopy,
  LuHistory,
  LuInfo,
  LuPencil,
  LuPlus,
  LuPrinter,
  LuSave,
  LuTrash2,
} from "react-icons/lu";
import api from "@shared/api";
import { Context } from "../main";
import PrescriptionDocument from "@shared/PrescriptionDocument";
import { formatDate, formatTime } from "@shared/format";

// Suggestions for the medicine fields (a <datalist>: the doctor can still type anything).
const COMMON_MEDICINES = [
  "Paracetamol", "Ibuprofen", "Amoxicillin", "Azithromycin", "Cetirizine", "Pantoprazole",
  "Omeprazole", "Metformin", "Amlodipine", "Atorvastatin", "Losartan", "Aspirin",
  "Ondansetron", "Domperidone", "ORS", "Vitamin D3", "Calcium + Vitamin D3", "Salbutamol inhaler",
];
const FREQUENCIES = ["1-0-0", "0-0-1", "1-0-1", "1-1-1", "0-1-0", "SOS (when needed)"];
const INSTRUCTIONS = ["After food", "Before food", "At bedtime", "With water", "Apply on the affected area"];

const emptyMedicine = { name: "", dosage: "", frequency: "", duration: "", instructions: "" };
const emptyForm = {
  allergies: "",
  vitals: { bloodPressure: "", pulse: "", temperature: "", weight: "" },
  complaints: "",
  diagnosis: "",
  medicines: [{ ...emptyMedicine }],
  advice: "",
  followUpDate: "",
};

// /prescription/:appointmentId
// Doctor: write or edit the prescription for their own appointment.
// Admin: read-only view.
const PrescriptionEditor = () => {
  const { appointmentId } = useParams();
  const { user } = useContext(Context);
  const canEdit = user.role === "Doctor";
  const [appointment, setAppointment] = useState(null);
  const [prescription, setPrescription] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState({ allergies: "", visits: [] });

  useEffect(() => {
    api
      .get(`/prescription/appointment/${appointmentId}`)
      .then(({ data }) => {
        setAppointment(data.appointment);
        setPrescription(data.prescription);
        // No prescription yet: a doctor goes straight into writing one.
        setEditing(!data.prescription && canEdit);
        if (data.prescription) {
          const p = data.prescription;
          setForm({
            allergies: p.allergies || "",
            vitals: { ...emptyForm.vitals, ...p.vitals },
            complaints: p.complaints || "",
            diagnosis: p.diagnosis || "",
            medicines: p.medicines?.length ? p.medicines.map((m) => ({ ...emptyMedicine, ...m })) : [{ ...emptyMedicine }],
            advice: p.advice || "",
            followUpDate: p.followUpDate || "",
          });
        }
      })
      .catch((err) => setError(err.response?.data?.message || "Couldn't load this appointment"));
    // Earlier visits of the same patient, for the history panel.
    api
      .get(`/prescription/history/${appointmentId}`)
      .then(({ data }) => {
        setHistory({ allergies: data.allergies, visits: data.history });
        // Carry known allergies into a new prescription so they're never dropped.
        setForm((f) => (f.allergies || !data.allergies ? f : { ...f, allergies: data.allergies }));
      })
      .catch(() => {});
  }, [appointmentId, canEdit]);

  const lastPrescription = history.visits.find((v) => v.prescription)?.prescription;
  // One click to start from what was prescribed last time: most repeat visits
  // (BP, diabetes, thyroid...) continue the same medicines.
  const copyLast = () => {
    if (!lastPrescription) return;
    setForm((f) => ({
      ...f,
      allergies: f.allergies || lastPrescription.allergies || "",
      diagnosis: f.diagnosis || lastPrescription.diagnosis || "",
      medicines: lastPrescription.medicines?.length
        ? lastPrescription.medicines.map((m) => ({ ...emptyMedicine, ...m }))
        : f.medicines,
      advice: f.advice || lastPrescription.advice || "",
    }));
    toast.info("Copied from the last visit. Check and adjust before saving.");
  };

  if (error) {
    return (
      <main className="main">
        <p className="notice-error">{error}</p>
        <Link to="/" className="btn btn-light-outline"><LuArrowLeft /> Back to appointments</Link>
      </main>
    );
  }
  if (!appointment) {
    return <main className="main"><p className="muted">Loading...</p></main>;
  }

  const setVital = (field) => (e) =>
    setForm((f) => ({ ...f, vitals: { ...f.vitals, [field]: e.target.value } }));
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const setMedicine = (index, field) => (e) =>
    setForm((f) => ({
      ...f,
      medicines: f.medicines.map((m, i) => (i === index ? { ...m, [field]: e.target.value } : m)),
    }));
  const addMedicine = () => setForm((f) => ({ ...f, medicines: [...f.medicines, { ...emptyMedicine }] }));
  const removeMedicine = (index) =>
    setForm((f) => ({
      ...f,
      medicines: f.medicines.length > 1 ? f.medicines.filter((_, i) => i !== index) : [{ ...emptyMedicine }],
    }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put(`/prescription/appointment/${appointmentId}`, form);
      setPrescription(data.prescription);
      setAppointment((a) => ({ ...a, status: "Completed" }));
      setEditing(false);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't save the prescription");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="main">
      <div className="page-title">
        <div>
          <Link to="/" className="back-link"><LuArrowLeft /> Appointments</Link>
          <h1>Prescription</h1>
          <p>
            {appointment.firstName} {appointment.lastName} · {formatDate(appointment.appointment_date)}
            {appointment.appointment_time ? `, ${formatTime(appointment.appointment_time)}` : ""} ·{" "}
            {appointment.department}
          </p>
        </div>
        {prescription && !editing && (
          <div className="title-actions">
            {canEdit && (
              <button className="btn btn-light-outline" onClick={() => setEditing(true)}>
                <LuPencil /> Edit
              </button>
            )}
            <button className="btn btn-primary" onClick={() => window.print()}>
              <LuPrinter /> Print / Save PDF
            </button>
          </div>
        )}
      </div>

      {!prescription && !canEdit && <p className="muted">No prescription has been written for this visit yet.</p>}

      {(form.allergies || history.allergies) && (
        <p className="allergy-banner" role="alert">
          <LuAlertTriangle /> Known allergies: <strong>{form.allergies || history.allergies}</strong>
        </p>
      )}
      {canEdit && !user.registrationNumber && (
        <p className="notice-warn">
          <LuInfo /> Your registration number isn't set, so it won't print on prescriptions.{" "}
          <Link to="/schedule">Add it on My schedule</Link>.
        </p>
      )}

      <div className="rx-layout">
      <div>
      {editing ? (
        <form className="card rx-form" onSubmit={handleSave}>
          {lastPrescription && (
            <div className="copy-last">
              <span>
                <LuHistory /> Last visit {formatDate(lastPrescription.visitDate)}: {lastPrescription.diagnosis}
              </span>
              <button type="button" className="btn btn-light-outline btn-sm" onClick={copyLast}>
                <LuCopy /> Copy last prescription
              </button>
            </div>
          )}
          <div className="field">
            <label htmlFor="rx-allergies">Allergies</label>
            <input id="rx-allergies" placeholder="None known, or e.g. Penicillin"
              value={form.allergies} onChange={setField("allergies")} />
          </div>
          <h3>Vitals <span className="optional">optional</span></h3>
          <div className="vitals-grid">
            <div className="field"><label htmlFor="v-bp">Blood pressure</label>
              <input id="v-bp" placeholder="120/80" value={form.vitals.bloodPressure} onChange={setVital("bloodPressure")} /></div>
            <div className="field"><label htmlFor="v-pulse">Pulse</label>
              <input id="v-pulse" placeholder="72 bpm" value={form.vitals.pulse} onChange={setVital("pulse")} /></div>
            <div className="field"><label htmlFor="v-temp">Temperature</label>
              <input id="v-temp" placeholder="98.6 °F" value={form.vitals.temperature} onChange={setVital("temperature")} /></div>
            <div className="field"><label htmlFor="v-weight">Weight</label>
              <input id="v-weight" placeholder="65 kg" value={form.vitals.weight} onChange={setVital("weight")} /></div>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rx-complaints">Complaints</label>
              <textarea id="rx-complaints" rows={3} placeholder="Fever for 3 days, headache"
                value={form.complaints} onChange={setField("complaints")} />
            </div>
            <div className="field">
              <label htmlFor="rx-diagnosis">Diagnosis *</label>
              <textarea id="rx-diagnosis" rows={3} placeholder="Viral fever"
                value={form.diagnosis} onChange={setField("diagnosis")} required />
            </div>
          </div>

          <h3>Medicines <span className="optional">use generic names (NMC rule)</span></h3>
          <div className="med-rows">
            <div className="med-row med-head" aria-hidden="true">
              <span>Medicine</span><span>Dose</span><span>When</span><span>For</span><span>Instructions</span><span />
            </div>
            {form.medicines.map((m, i) => (
              <div className="med-row" key={i}>
                <input list="rx-medicines" placeholder="Paracetamol" aria-label={`Medicine ${i + 1}`}
                  value={m.name} onChange={setMedicine(i, "name")} />
                <input placeholder="500 mg" aria-label="Dose" value={m.dosage} onChange={setMedicine(i, "dosage")} />
                <input list="rx-frequencies" placeholder="1-0-1" aria-label="When" value={m.frequency}
                  onChange={setMedicine(i, "frequency")} />
                <input placeholder="5 days" aria-label="For how long" value={m.duration}
                  onChange={setMedicine(i, "duration")} />
                <input list="rx-instructions" placeholder="After food" aria-label="Instructions"
                  value={m.instructions} onChange={setMedicine(i, "instructions")} />
                <button type="button" className="icon-btn danger" onClick={() => removeMedicine(i)}
                  aria-label={`Remove medicine ${i + 1}`} title="Remove">
                  <LuTrash2 />
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-light-outline add-med" onClick={addMedicine}
            disabled={form.medicines.length >= 20}>
            <LuPlus /> Add medicine
          </button>
          <datalist id="rx-medicines">{COMMON_MEDICINES.map((m) => <option key={m} value={m} />)}</datalist>
          <datalist id="rx-frequencies">{FREQUENCIES.map((m) => <option key={m} value={m} />)}</datalist>
          <datalist id="rx-instructions">{INSTRUCTIONS.map((m) => <option key={m} value={m} />)}</datalist>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rx-advice">Advice</label>
              <textarea id="rx-advice" rows={3} placeholder="Rest, drink plenty of fluids. CBC test if fever continues."
                value={form.advice} onChange={setField("advice")} />
            </div>
            <div className="field">
              <label htmlFor="rx-follow">Follow-up date</label>
              <input id="rx-follow" type="date" min={appointment.appointment_date}
                value={form.followUpDate} onChange={setField("followUpDate")} />
            </div>
          </div>

          <div className="form-actions">
            {prescription && (
              <button type="button" className="btn btn-light-outline" onClick={() => setEditing(false)}>
                Cancel
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <LuSave /> {saving ? "Saving..." : prescription ? "Save changes" : "Save and complete visit"}
            </button>
          </div>
        </form>
      ) : (
        prescription && (
          <PrescriptionDocument prescription={prescription} appointmentTime={appointment.appointment_time} />
        )
      )}
      </div>

      {/* Earlier visits, so the doctor doesn't have to ask "what did we give you last time?" */}
      <aside className="card history-panel" aria-label="Patient history">
        <h3>
          <LuHistory /> History
        </h3>
        {history.visits.length === 0 ? (
          <p className="muted small">First visit at this clinic.</p>
        ) : (
          <ol>
            {history.visits.map((v) => (
              <li key={v._id}>
                <div className="history-head">
                  <strong>{formatDate(v.date)}</strong>
                  <span className={`tag status-tag-${v.status}`}>{v.status}</span>
                </div>
                <small>
                  Dr. {v.doctor} · {v.department}
                </small>
                {v.prescription ? (
                  <>
                    <p className="history-dx">{v.prescription.diagnosis}</p>
                    {v.prescription.medicines?.length > 0 && (
                      <ul className="history-meds">
                        {v.prescription.medicines.map((m, i) => (
                          <li key={i}>
                            {m.name} {m.dosage} · {m.frequency} · {m.duration}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                ) : (
                  <p className="muted small">No prescription</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </aside>
      </div>
    </main>
  );
};

export default PrescriptionEditor;
