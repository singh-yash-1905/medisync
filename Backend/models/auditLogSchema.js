import mongoose from "mongoose";

// Audit trail: who did what to which record, and when. Medical software is
// expected to keep one (DPDP Act "reasonable security safeguards", NABH, HIPAA
// in the US), so that access to patient records can be reviewed later.
// Entries are only ever added, never edited.
const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.ObjectId, ref: "User" },
  actorName: String,
  actorRole: String,
  action: { type: String, required: true }, // e.g. "prescription.view"
  resource: String, // "Prescription", "Appointment", ...
  resourceId: String,
  summary: String, // short human-readable line for the activity list
  ip: String,
  at: { type: Date, default: Date.now },
});

auditLogSchema.index({ at: -1 });
// Old entries are deleted automatically after 2 years (a "TTL index").
auditLogSchema.index({ at: 1 }, { expireAfterSeconds: 2 * 365 * 24 * 60 * 60, name: "audit_ttl" });

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
