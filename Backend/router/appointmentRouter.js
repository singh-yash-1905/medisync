import express from "express";
import {
  deleteAppointment,
  getAllAppointments,
  getDoctorAppointments,
  postAppointment,
  staffBookAppointment,
  updateAppointmentStatus,
} from "../controller/appointmentController.js";
import {
  isAuthorized,
  isPatientAuthenticated,
  isStaffAuthenticated,
} from "../middlewares/auth.js";

const router = express.Router();

// Patient website
router.post("/post", isPatientAuthenticated, postAppointment);

// Staff dashboard: every route first checks the staff login, then the role.
router.post("/staff/post", isStaffAuthenticated, isAuthorized("Admin", "Receptionist"), staffBookAppointment);
router.get("/getall", isStaffAuthenticated, isAuthorized("Admin", "Receptionist"), getAllAppointments);
router.get("/doctor/me", isStaffAuthenticated, isAuthorized("Doctor"), getDoctorAppointments);
router.put("/update/:id", isStaffAuthenticated, isAuthorized("Admin", "Receptionist", "Doctor"), updateAppointmentStatus);
router.delete("/delete/:id", isStaffAuthenticated, isAuthorized("Admin"), deleteAppointment);

export default router;
