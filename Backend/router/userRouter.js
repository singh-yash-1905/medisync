import express from "express";
import {
  addNewAdmin,
  addNewDoctor,
  addNewReceptionist,
  getAllDoctors,
  getDoctorsForStaff,
  getDoctorSchedule,
  updateDoctorSchedule,
  updateDoctorProfile,
  getUserDetails,
  login,
  logoutPatient,
  logoutStaff,
  patientRegister,
  staffLogin,
} from "../controller/userController.js";
import {
  isAuthorized,
  isPatientAuthenticated,
  isStaffAuthenticated,
  blockInDemo,
} from "../middlewares/auth.js";
import { formLimiter, loginLimiter } from "../middlewares/rateLimit.js";

const router = express.Router();

// Public
router.post("/patient/register", formLimiter, patientRegister);
router.post("/login", loginLimiter, login);
router.post("/staff/login", loginLimiter, staffLogin);
router.get("/doctors", getAllDoctors);

// Patient website
router.get("/patient/me", isPatientAuthenticated, getUserDetails);
router.get("/patient/logout", logoutPatient);

// Staff dashboard (Admin, Doctor, Receptionist)
router.get("/staff/me", isStaffAuthenticated, getUserDetails);
router.get("/staff/logout", logoutStaff);
router.get("/staff/doctors", isStaffAuthenticated, isAuthorized("Admin", "Receptionist"), getDoctorsForStaff);

// Doctor schedules: a doctor manages their own, an Admin manages anyone's.
router.get("/doctor/:id/schedule", isStaffAuthenticated, isAuthorized("Admin", "Doctor"), getDoctorSchedule);
router.put("/doctor/:id/profile", isStaffAuthenticated, isAuthorized("Admin", "Doctor"), blockInDemo, updateDoctorProfile);
router.put("/doctor/:id/schedule", isStaffAuthenticated, isAuthorized("Admin", "Doctor"), blockInDemo, updateDoctorSchedule);

// Admin only: create accounts
router.post("/admin/addnew", isStaffAuthenticated, isAuthorized("Admin"), blockInDemo, addNewAdmin);
router.post("/receptionist/addnew", isStaffAuthenticated, isAuthorized("Admin"), blockInDemo, addNewReceptionist);
router.post("/doctor/addnew", isStaffAuthenticated, isAuthorized("Admin"), blockInDemo, addNewDoctor);

export default router;
