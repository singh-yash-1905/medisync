import React from "react";
import PageHeader from "../components/PageHeader";
import AppointmentForm from "../components/AppointmentForm";

const Appointment = () => {
  return (
    <>
      <PageHeader
        eyebrow="Book online"
        title="Schedule your appointment"
        text="Tell us a little about yourself and choose a doctor. Our team will confirm your visit."
      />
      <AppointmentForm />
    </>
  );
};

export default Appointment;
