import React from "react";
import { LuCalendarClock, LuUserCheck, LuHeartPulse, LuLock } from "react-icons/lu";

const features = [
  {
    icon: <LuCalendarClock />,
    title: "Book in seconds",
    text: "Choose a department, doctor and date. No phone calls needed.",
  },
  {
    icon: <LuUserCheck />,
    title: "Verified specialists",
    text: "Every doctor is registered and reviewed by our admin team.",
  },
  {
    icon: <LuHeartPulse />,
    title: "Patient-first care",
    text: "Personal treatment plans built around your needs.",
  },
  {
    icon: <LuLock />,
    title: "Private & secure",
    text: "Your account and medical details stay protected.",
  },
];

const Features = () => {
  return (
    <div className="container">
      <div className="features">
        {features.map((feature) => (
          <div className="feature" key={feature.title}>
            <span className="icon">{feature.icon}</span>
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Features;
