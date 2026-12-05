import express from "express";
import {
  getMyPrescription,
  getMyPrescriptions,
  getPatientHistory,
  getPrescriptionForStaff,
  savePrescription,
} from "../controller/prescriptionController.js";
import { isAuthorized, isPatientAuthenticated, isStaffAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

// Patient website
router.get("/patient/me", isPatientAuthenticated, getMyPrescriptions);
router.get("/patient/appointment/:appointmentId", isPatientAuthenticated, getMyPrescription);

// Staff dashboard. Receptionists are deliberately left out: medical records are
// only for the treating doctor and admins.
router.get("/appointment/:appointmentId", isStaffAuthenticated, isAuthorized("Doctor", "Admin"), getPrescriptionForStaff);
router.get("/history/:appointmentId", isStaffAuthenticated, isAuthorized("Doctor", "Admin"), getPatientHistory);
router.put("/appointment/:appointmentId", isStaffAuthenticated, isAuthorized("Doctor"), savePrescription);

export default router;
