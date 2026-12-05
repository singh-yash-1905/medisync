import { catchAsyncErrors } from "../middlewares/catchAsyncErrors.js";
import { User } from "../models/userSchema.js";
import ErrorHandler from "../middlewares/error.js";
import { STAFF_ROLES, cookieNameFor, cookieOptions, generateToken } from "../utils/jwtToken.js";
import cloudinary from "cloudinary";
import { isCloudinaryConfigured } from "../config/env.js";

// Emails are stored lowercase, so compare them lowercase too.
const normalizeEmail = (email) => String(email || "").toLowerCase().trim();

const accountFields = ["firstName", "lastName", "email", "phone", "nic", "dob", "gender", "password"];
const isMissingAccountField = (body) => accountFields.some((field) => !body[field]);

export const patientRegister = catchAsyncErrors(async (req, res, next) => {
  const { firstName, lastName, email, phone, nic, dob, gender, password } =
    req.body;
  if (isMissingAccountField(req.body)) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  const isRegistered = await User.findOne({ email: normalizeEmail(email) });
  if (isRegistered) {
    return next(new ErrorHandler("User already Registered!", 400));
  }

  const user = await User.create({
    firstName,
    lastName,
    email,
    phone,
    nic,
    dob,
    gender,
    password,
    role: "Patient",
  });
  generateToken(user, "User Registered!", 200, res);
});

// Checks email + password and returns the user, or an error.
// Same message for "no such email" and "wrong password", so attackers can't
// find out which emails have accounts.
const checkCredentials = async (email, password) => {
  if (!email || !password) {
    throw new ErrorHandler("Please Fill Full Form!", 400);
  }
  const user = await User.findOne({ email: normalizeEmail(email) }).select("+password");
  if (!user || !(await user.comparePassword(String(password)))) {
    throw new ErrorHandler("Invalid Email Or Password!", 400);
  }
  return user;
};

// Login with a specific role. The patient website uses this with role "Patient".
export const login = catchAsyncErrors(async (req, res, next) => {
  const { email, password, confirmPassword, role } = req.body;
  if (!role) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }
  // confirmPassword is optional on login; if a client sends it, it must match.
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return next(
      new ErrorHandler("Password & Confirm Password Do Not Match!", 400)
    );
  }
  const user = await checkCredentials(email, password);
  if (role !== user.role) {
    return next(new ErrorHandler(`User Not Found With This Role!`, 400));
  }
  generateToken(user, "Login Successfully!", 201, res);
});

// Login for the staff dashboard: any Admin, Doctor or Receptionist.
// The role comes from the account, so staff don't have to pick one.
export const staffLogin = catchAsyncErrors(async (req, res, next) => {
  const { email, password } = req.body;
  const user = await checkCredentials(email, password);
  if (!STAFF_ROLES.includes(user.role)) {
    return next(new ErrorHandler("This dashboard is for hospital staff only", 403));
  }
  generateToken(user, `Welcome back, ${user.firstName}!`, 201, res);
});

// Builds the "add a staff member" handler for one role (Admin or Receptionist).
const addStaffMember = (role) =>
  catchAsyncErrors(async (req, res, next) => {
    const { firstName, lastName, email, phone, nic, dob, gender, password } =
      req.body;
    if (isMissingAccountField(req.body)) {
      return next(new ErrorHandler("Please Fill Full Form!", 400));
    }

    const isRegistered = await User.findOne({ email: normalizeEmail(email) });
    if (isRegistered) {
      return next(new ErrorHandler("A User With This Email Already Exists!", 400));
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      phone,
      nic,
      dob,
      gender,
      password,
      role,
    });
    res.status(200).json({
      success: true,
      message: `New ${role} Registered`,
      user,
    });
  });

export const addNewAdmin = addStaffMember("Admin");
export const addNewReceptionist = addStaffMember("Receptionist");

export const addNewDoctor = catchAsyncErrors(async (req, res, next) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    nic,
    dob,
    gender,
    password,
    doctorDepartment,
  } = req.body;
  if (isMissingAccountField(req.body) || !doctorDepartment) {
    return next(new ErrorHandler("Please Fill Full Form!", 400));
  }

  // The photo is optional. If one is sent, check it and upload it to Cloudinary.
  const docAvatar = req.files?.docAvatar;
  if (docAvatar) {
    const allowedFormats = ["image/png", "image/jpeg", "image/webp"];
    if (!allowedFormats.includes(docAvatar.mimetype)) {
      return next(new ErrorHandler("File Format Not Supported!", 400));
    }
    if (!isCloudinaryConfigured) {
      return next(
        new ErrorHandler("Photo upload is not set up: add Cloudinary keys to Backend/.env, or add the doctor without a photo", 500)
      );
    }
  }

  const isRegistered = await User.findOne({ email: normalizeEmail(email) });
  if (isRegistered) {
    return next(
      new ErrorHandler("Doctor With This Email Already Exists!", 400)
    );
  }

  let avatar;
  if (docAvatar) {
    const cloudinaryResponse = await cloudinary.uploader.upload(
      docAvatar.tempFilePath
    );
    if (!cloudinaryResponse || cloudinaryResponse.error) {
      console.error(
        "Cloudinary Error:",
        cloudinaryResponse.error || "Unknown Cloudinary error"
      );
      return next(
        new ErrorHandler("Failed To Upload Doctor Avatar To Cloudinary", 500)
      );
    }
    avatar = {
      public_id: cloudinaryResponse.public_id,
      url: cloudinaryResponse.secure_url,
    };
  }

  const doctor = await User.create({
    firstName,
    lastName,
    email,
    phone,
    nic,
    dob,
    gender,
    password,
    role: "Doctor",
    doctorDepartment,
    docAvatar: avatar,
  });
  res.status(200).json({
    success: true,
    message: "New Doctor Registered",
    doctor,
  });
});

// Public list for the website: only what a visitor needs to pick a doctor.
// (It used to include every doctor's email, phone, NIC and date of birth.)
export const getAllDoctors = catchAsyncErrors(async (req, res, next) => {
  const doctors = await User.find({ role: "Doctor" }).select(
    "firstName lastName doctorDepartment docAvatar"
  );
  res.status(200).json({
    success: true,
    doctors,
  });
});

// Full doctor details, for Admin and Receptionist on the dashboard.
export const getDoctorsForStaff = catchAsyncErrors(async (req, res, next) => {
  const doctors = await User.find({ role: "Doctor" });
  res.status(200).json({
    success: true,
    doctors,
  });
});

export const getUserDetails = catchAsyncErrors(async (req, res, next) => {
  const user = req.user;
  res.status(200).json({
    success: true,
    user,
  });
});

// Logging out = replacing the login cookie with an empty one that has already expired.
const logout = (role, message) =>
  catchAsyncErrors(async (req, res, next) => {
    res
      .status(201)
      .cookie(cookieNameFor(role), "", {
        ...cookieOptions(),
        expires: new Date(Date.now()),
      })
      .json({
        success: true,
        message,
      });
  });

export const logoutStaff = logout("Admin", "Logged Out Successfully.");
export const logoutPatient = logout("Patient", "Patient Logged Out Successfully.");
