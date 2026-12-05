import ErrorHandler from "../middlewares/error.js";

// A doctor's weekly timetable. Doctors without their own schedule use this one.
// Days use JavaScript numbering: 0 = Sunday, 1 = Monday ... 6 = Saturday.
export const DEFAULT_SCHEDULE = {
  workingDays: [1, 2, 3, 4, 5, 6],
  startTime: "09:00",
  endTime: "17:00",
  breakStart: "13:00", // lunch; leave both break times empty for no break
  breakEnd: "14:00",
  slotMinutes: 30,
  unavailableDates: [], // leave / holidays, as "YYYY-MM-DD"
};

export const SLOT_LENGTHS = [10, 15, 20, 30, 45, 60];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
const toHHMM = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// The doctor's schedule with any missing parts filled from the default.
export const scheduleOf = (doctor) => {
  const own = doctor?.schedule?.toObject ? doctor.schedule.toObject() : doctor?.schedule || {};
  return { ...DEFAULT_SCHEDULE, ...own };
};

// Day of the week for a "YYYY-MM-DD" date. Read in UTC so the server's own time
// zone can't shift it to the day before.
export const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

// Why a doctor can't see patients that day, or null if they're working.
export const closedReason = (schedule, date) => {
  if (schedule.unavailableDates.includes(date)) return "The doctor is on leave that day";
  if (!schedule.workingDays.includes(weekdayOf(date))) return "The doctor doesn't work on that day of the week";
  return null;
};

// Every start time on a given date, e.g. ["09:00", "09:30", ...], skipping the break.
export const slotsFor = (schedule, date) => {
  if (closedReason(schedule, date)) return [];
  const start = toMinutes(schedule.startTime);
  const end = toMinutes(schedule.endTime);
  const hasBreak = schedule.breakStart && schedule.breakEnd;
  const breakStart = hasBreak ? toMinutes(schedule.breakStart) : null;
  const breakEnd = hasBreak ? toMinutes(schedule.breakEnd) : null;
  const slots = [];
  for (let t = start; t + schedule.slotMinutes <= end; t += schedule.slotMinutes) {
    // Skip a slot if any part of it overlaps the break.
    if (hasBreak && t < breakEnd && t + schedule.slotMinutes > breakStart) continue;
    slots.push(toHHMM(t));
  }
  return slots;
};

// "Now" in the clinic's time zone, not the server's. Servers usually run in UTC,
// so without this a clinic in India would see the wrong slots as "past".
export const clinicNow = () => {
  const timeZone = process.env.CLINIC_TIMEZONE || "Asia/Kolkata";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
};

// True if this slot has already started (today, earlier time) or the date is past.
export const isPastSlot = (date, time) => {
  const now = clinicNow();
  return date < now.date || (date === now.date && toMinutes(time) <= now.minutes);
};

// Checks a schedule sent from the dashboard and returns a clean copy.
// Only known fields are kept, so nothing unexpected gets saved.
export const validateSchedule = (input = {}) => {
  const s = { ...DEFAULT_SCHEDULE, ...input };
  const days = [...new Set((Array.isArray(s.workingDays) ? s.workingDays : []).map(Number))];
  if (days.length === 0 || days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
    throw new ErrorHandler("Choose at least one working day", 400);
  }
  for (const [field, label] of [["startTime", "Start time"], ["endTime", "End time"]]) {
    if (!TIME.test(String(s[field]))) throw new ErrorHandler(`${label} must look like 09:00`, 400);
  }
  if (toMinutes(s.endTime) <= toMinutes(s.startTime)) {
    throw new ErrorHandler("End time must be after start time", 400);
  }
  const breakStart = s.breakStart ? String(s.breakStart) : "";
  const breakEnd = s.breakEnd ? String(s.breakEnd) : "";
  if (breakStart || breakEnd) {
    if (!TIME.test(breakStart) || !TIME.test(breakEnd)) {
      throw new ErrorHandler("Give both break times, or leave both empty", 400);
    }
    if (toMinutes(breakEnd) <= toMinutes(breakStart)) {
      throw new ErrorHandler("Break must end after it starts", 400);
    }
  }
  const slotMinutes = Number(s.slotMinutes);
  if (!SLOT_LENGTHS.includes(slotMinutes)) {
    throw new ErrorHandler(`Slot length must be one of ${SLOT_LENGTHS.join(", ")} minutes`, 400);
  }
  const unavailableDates = [...new Set((Array.isArray(s.unavailableDates) ? s.unavailableDates : []).map(String))];
  if (unavailableDates.length > 366 || unavailableDates.some((d) => !DATE.test(d))) {
    throw new ErrorHandler("Leave dates must look like 2026-12-25", 400);
  }
  if (toMinutes(s.endTime) - toMinutes(s.startTime) < slotMinutes) {
    throw new ErrorHandler("Working hours are shorter than one slot", 400);
  }
  return {
    workingDays: days.sort((a, b) => a - b),
    startTime: s.startTime,
    endTime: s.endTime,
    breakStart,
    breakEnd,
    slotMinutes,
    unavailableDates: unavailableDates.sort(),
  };
};
