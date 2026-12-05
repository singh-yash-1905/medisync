import React from "react";
import PageHeader from "../components/PageHeader";
import Features from "../components/Features";
import Biography from "../components/Biography";
import DoctorsSection from "../components/DoctorsSection";

const AboutUs = () => {
  return (
    <>
      <PageHeader
        eyebrow="About MediSync"
        title="Care built on trust and expertise"
        text="Learn who we are, how we work, and the specialists behind your care."
      />
      <Features />
      <Biography imageUrl={"/whoweare.png"} />
      <DoctorsSection />
    </>
  );
};

export default AboutUs;
