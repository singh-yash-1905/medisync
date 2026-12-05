import mongoose from "mongoose";
import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import { Appointment } from "../models/appointmentSchema.js";
import { AuditLog } from "../models/auditLogSchema.js";
import { User } from "../models/userSchema.js";
import { clinicNow, scheduleOf, slotsFor } from "../utils/schedule.js";

const addDays = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (from, to) => {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);
const RANGES = [7, 30, 90];

// GET /analytics/overview?days=30  (Admin)
// The clinic's numbers for the last N days, computed inside MongoDB with one
// $facet aggregation (several groupings in a single pass over the data).
export const getOverview = catchAsyncErrors(async (req, res) => {
  const days = RANGES.includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  const today = clinicNow().date;
  const from = addDays(today, -(days - 1));
  const prevFrom = addDays(from, -days);
  const prevTo = addDays(from, -1);

  const count = (status) => ({ $sum: { $cond: [{ $eq: ["$status", status] }, 1, 0] } });
  const [facets] = await Appointment.aggregate([
    { $match: { appointment_date: { $gte: from, $lte: today } } },
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              total: { $sum: 1 },
              completed: count("Completed"),
              cancelled: count("Cancelled"),
              rejected: count("Rejected"),
              noShow: count("No-show"),
              pending: count("Pending"),
              accepted: count("Accepted"),
            },
          },
        ],
        byDay: [{ $group: { _id: "$appointment_date", total: { $sum: 1 }, completed: count("Completed") } }],
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        byDepartment: [{ $group: { _id: "$department", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
        byHour: [
          { $match: { appointment_time: { $exists: true } } },
          { $group: { _id: { $substrBytes: ["$appointment_time", 0, 2] }, count: { $sum: 1 } } },
        ],
        bySource: [
          {
            $group: {
              // Booked by the patient themself = online; by staff = front desk.
              _id: { $cond: [{ $and: ["$patientId", { $eq: ["$bookedBy", "$patientId"] }] }, "Online", "Front desk"] },
              count: { $sum: 1 },
            },
          },
        ],
        byDoctor: [
          {
            $group: {
              _id: "$doctorId",
              total: { $sum: 1 },
              completed: count("Completed"),
              noShow: count("No-show"),
              cancelled: count("Cancelled"),
              // Visits that actually used a slot.
              used: { $sum: { $cond: [{ $in: ["$status", ["Pending", "Accepted", "Completed", "No-show"]] }, 1, 0] } },
            },
          },
        ],
      },
    },
  ]);

  const totals = facets.totals[0] || {
    total: 0, completed: 0, cancelled: 0, rejected: 0, noShow: 0, pending: 0, accepted: 0,
  };

  // Every day in the range, including days with no appointments (zeros matter in a trend).
  const dayMap = new Map(facets.byDay.map((d) => [d._id, d]));
  const trend = daysBetween(from, today).map((date) => ({
    date,
    total: dayMap.get(date)?.total || 0,
    completed: dayMap.get(date)?.completed || 0,
  }));

  // Hours of the clinic day, 08:00-20:00, so empty hours still show.
  const hourMap = new Map(facets.byHour.map((h) => [h._id, h.count]));
  const hours = Array.from({ length: 13 }, (_, i) => String(8 + i).padStart(2, "0")).map((h) => ({
    hour: `${h}:00`,
    count: hourMap.get(h) || 0,
  }));

  // Doctor utilisation = slots used / slots the doctor offered in the range.
  const doctors = await User.find({ role: "Doctor" }).select("firstName lastName doctorDepartment schedule").lean();
  const rangeDays = daysBetween(from, today);
  const doctorRows = doctors
    .map((doc) => {
      const row = facets.byDoctor.find((r) => String(r._id) === String(doc._id)) || {
        total: 0, completed: 0, noShow: 0, cancelled: 0, used: 0,
      };
      const schedule = scheduleOf(doc);
      const offered = rangeDays.reduce((sum, d) => sum + slotsFor(schedule, d).length, 0);
      return {
        id: doc._id,
        name: `Dr. ${doc.firstName} ${doc.lastName}`,
        department: doc.doctorDepartment,
        appointments: row.total,
        completed: row.completed,
        noShowRate: pct(row.noShow, row.completed + row.noShow),
        cancelRate: pct(row.cancelled, row.total),
        utilisation: pct(row.used, offered),
        slotsOffered: offered,
      };
    })
    .sort((a, b) => b.appointments - a.appointments);

  // New patients: people whose FIRST ever appointment falls in this range.
  const [newPatients] = await Appointment.aggregate([
    { $group: { _id: "$email", first: { $min: "$appointment_date" } } },
    { $match: { first: { $gte: from, $lte: today } } },
    { $count: "count" },
  ]);

  const [previousTotal, upcoming7, registeredPatients] = await Promise.all([
    Appointment.countDocuments({ appointment_date: mongoose.trusted({ $gte: prevFrom, $lte: prevTo }) }),
    Appointment.countDocuments({
      appointment_date: mongoose.trusted({ $gt: today, $lte: addDays(today, 7) }),
      status: mongoose.trusted({ $in: ["Pending", "Accepted"] }),
    }),
    User.countDocuments({ role: "Patient" }),
  ]);

  res.status(200).json({
    success: true,
    range: { days, from, to: today },
    kpis: {
      appointments: totals.total,
      previousAppointments: previousTotal,
      completed: totals.completed,
      completionRate: pct(totals.completed, totals.completed + totals.noShow),
      noShowRate: pct(totals.noShow, totals.completed + totals.noShow),
      cancellationRate: pct(totals.cancelled, totals.total),
      pendingReview: totals.pending,
      newPatients: newPatients?.count || 0,
      registeredPatients,
      upcoming7,
    },
    trend,
    hours,
    byStatus: facets.byStatus.map((s) => ({ status: s._id, count: s.count })).sort((a, b) => b.count - a.count),
    byDepartment: facets.byDepartment.map((d) => ({ department: d._id, count: d.count })),
    bySource: facets.bySource.map((s) => ({ source: s._id, count: s.count })),
    doctors: doctorRows,
  });
});

// GET /analytics/activity?limit=20  (Admin): the latest audit-log entries.
export const getActivity = catchAsyncErrors(async (req, res) => {
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const entries = await AuditLog.find().sort({ at: -1 }).limit(limit).select("-ip").lean();
  res.status(200).json({ success: true, entries });
});
