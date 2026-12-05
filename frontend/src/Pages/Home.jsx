import React from "react";
import Hero from "../components/Hero";
import Features from "../components/Features";
import Departments from "../components/Departments";
import DoctorsSection from "../components/DoctorsSection";
import Biography from "../components/Biography";
import MessageForm from "../components/MessageForm";

const Home = () => {
  return (
    <>
      <Hero imageUrl={"/hero.png"} />
      <Features />
      <Departments />
      <DoctorsSection />
      <Biography imageUrl={"/about.png"} />
      <MessageForm />
    </>
  );
};

export default Home;
