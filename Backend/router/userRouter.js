import express from "express";
import {
  addNewAdmin,
  addNewDoctor,
  addNewReceptionist,
  getAllDoctors,
  getDoctorsForStaff,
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
} from "../middlewares/auth.js";

const router = express.Router();

// Public
router.post("/patient/register", patientRegister);
router.post("/login", login);
router.post("/staff/login", staffLogin);
router.get("/doctors", getAllDoctors);

// Patient website
router.get("/patient/me", isPatientAuthenticated, getUserDetails);
router.get("/patient/logout", logoutPatient);

// Staff dashboard (Admin, Doctor, Receptionist)
router.get("/staff/me", isStaffAuthenticated, getUserDetails);
router.get("/staff/logout", logoutStaff);
router.get("/staff/doctors", isStaffAuthenticated, isAuthorized("Admin", "Receptionist"), getDoctorsForStaff);

// Admin only: create accounts
router.post("/admin/addnew", isStaffAuthenticated, isAuthorized("Admin"), addNewAdmin);
router.post("/receptionist/addnew", isStaffAuthenticated, isAuthorized("Admin"), addNewReceptionist);
router.post("/doctor/addnew", isStaffAuthenticated, isAuthorized("Admin"), addNewDoctor);

export default router;
