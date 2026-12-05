import {
  LuBaby,
  LuBone,
  LuHeartPulse,
  LuBrain,
  LuMicroscope,
  LuScanLine,
  LuFootprints,
  LuSparkles,
  LuEar,
} from "react-icons/lu";

// One list of departments for the whole website (home page, booking form, ...).
// Adding a department here adds it everywhere. The names must match the
// doctorDepartment values stored on doctors in the database.
export const departments = [
  { name: "Pediatrics", icon: LuBaby, image: "/departments/pedia.jpg", blurb: "Care for babies, children and teens" },
  { name: "Orthopedics", icon: LuBone, image: "/departments/ortho.jpg", blurb: "Bones, joints and sports injuries" },
  { name: "Cardiology", icon: LuHeartPulse, image: "/departments/cardio.jpg", blurb: "Heart health and blood pressure" },
  { name: "Neurology", icon: LuBrain, image: "/departments/neuro.jpg", blurb: "Brain, nerves, migraines and sleep" },
  { name: "Oncology", icon: LuMicroscope, image: "/departments/onco.jpg", blurb: "Cancer screening and treatment" },
  { name: "Radiology", icon: LuScanLine, image: "/departments/radio.jpg", blurb: "X-ray, ultrasound, CT and MRI" },
  { name: "Physical Therapy", icon: LuFootprints, image: "/departments/therapy.jpg", blurb: "Recovery, mobility and rehab" },
  { name: "Dermatology", icon: LuSparkles, image: "/departments/derma.jpg", blurb: "Skin, hair and nail conditions" },
  { name: "ENT", icon: LuEar, image: "/departments/ent.jpg", blurb: "Ear, nose and throat" },
];

export const departmentNames = departments.map((d) => d.name);

// Link to the booking page with the department (and optionally a doctor) already chosen.
export const bookingLink = (department, doctorId) => {
  const params = new URLSearchParams({ department });
  if (doctorId) params.set("doctor", doctorId);
  return `/appointment?${params}`;
};
