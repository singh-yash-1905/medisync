import express from "express";
import {
  cancelMyAppointment,
  deleteAppointment,
  getAvailableSlots,
  getAllAppointments,
  getDoctorAppointments,
  getDoctorToday,
  getMyAppointments,
  postAppointment,
  staffBookAppointment,
  updateAppointmentStatus,
} from "../controller/appointmentController.js";
import {
  isAuthorized,
  isPatientAuthenticated,
  isStaffAuthenticated,
  blockInDemo,
} from "../middlewares/auth.js";
import { formLimiter } from "../middlewares/rateLimit.js";

const router = express.Router();

// Public: which time slots a doctor has free on a day (no patient details).
router.get("/slots", getAvailableSlots);

// Patient website
router.post("/post", formLimiter, isPatientAuthenticated, postAppointment);
router.get("/patient/me", isPatientAuthenticated, getMyAppointments);
router.put("/patient/cancel/:id", isPatientAuthenticated, cancelMyAppointment);

// Staff dashboard: every route first checks the staff login, then the role.
// The list routes accept ?page=&limit=&status=&search= (see listAppointments).
router.post("/staff/post", isStaffAuthenticated, isAuthorized("Admin", "Receptionist"), staffBookAppointment);
router.get("/getall", isStaffAuthenticated, isAuthorized("Admin", "Receptionist"), getAllAppointments);
router.get("/doctor/today", isStaffAuthenticated, isAuthorized("Doctor"), getDoctorToday);
router.get("/doctor/me", isStaffAuthenticated, isAuthorized("Doctor"), getDoctorAppointments);
router.put("/update/:id", isStaffAuthenticated, isAuthorized("Admin", "Receptionist", "Doctor"), updateAppointmentStatus);
router.delete("/delete/:id", isStaffAuthenticated, isAuthorized("Admin"), blockInDemo, deleteAppointment);

export default router;
