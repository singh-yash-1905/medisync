import mongoose from "mongoose";
import validator from "validator";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";


const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: true,
        minlength: [3, "First name Must contain at least 3 characters!"]

    },
    lastName: {
        type: String,
        required: true,
        minlength: [3, "Last name Must contain at least 3 characters!"]
    },
    email: {
        type: String,
        required: true,
        unique: true, // the database itself refuses a second account with the same email
        lowercase: true,
        trim: true,
        validate: [validator.isEmail, "Please provide a valid email!"]
    },
    phone: {
        type: String,
        required: true,
        minLength: [10, "Phone number Must contain at least 10 characters!"],
        maxLength: [10, "Phone number Must contain only 10 characters!"],

    },
    nic: {
        type: String,
        required: true,
        minLength: [12, "NIC  Must contain exact 12 characters!"],
        maxLength: [12, "NIC  Must contain exact 12 characters!"],
    },
     dob: {
        type: Date,
        required: [true, "DOB is required"]
    },
    gender: {
        type: String,
        required: true,
        enum: ["Male", "Female", "Others"]

    },
    password: {
        type: String,
        minLength: [10, "Password Must contain at least 10 characters!"],
        required: true,
        select : false
    },
    role: {
        type: String,
        required: true,
        enum: ["Admin", "Patient", "Doctor", "Receptionist"]
    },
    doctorDepartment: {
        type: String,

    },
    docAvatar: {
        public_id: String,
        url: String
    },
    // Doctors only: printed on prescriptions. Indian rules (NMC) require the
    // doctor's registration number on every prescription.
    registrationNumber: { type: String, trim: true, maxLength: 40 },
    qualifications: { type: String, trim: true, maxLength: 120 }, // "MBBS, MD (Medicine)"
    // Patients: when they agreed to the privacy notice (DPDP Act: consent must
    // be recorded, and must be specific and informed).
    privacyConsentAt: Date,
    // Doctors only: weekly working hours and leave days. Empty means the
    // clinic default (see utils/schedule.js). Changed from the dashboard.
    schedule: {
        type: new mongoose.Schema(
            {
                workingDays: [Number],
                startTime: String,
                endTime: String,
                breakStart: String,
                breakEnd: String,
                slotMinutes: Number,
                unavailableDates: [String],
            },
            { _id: false }
        ),
        default: undefined,
    },
        
});

// Hash the password before saving, but only when it changed.
// (The old version kept going after next() and re-hashed the hash on every save.)
userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// Never send the password hash to the browser, even when a query selected it.
userSchema.set("toJSON", {
    transform: (doc, ret) => {
        delete ret.password;
        return ret;
    },
});
userSchema.methods.comparePassword = async function (enteredpassword) {
    return await bcrypt.compare(enteredpassword, this.password);
};

userSchema.methods.generateJsonWebToken = function () {
    return jwt.sign({ id: this._id }, process.env.JWT_SECRET_KEY, {
        expiresIn: process.env.JWT_EXPIRES,
    });

};

// Doctor lists filter by role (and department), so index those fields.
userSchema.index({ role: 1, doctorDepartment: 1 });

export const User = mongoose.model("User", userSchema);