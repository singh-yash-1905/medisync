import React, { useEffect, useRef, useState } from "react";
import Hero from "../components/Hero";
import Features from "../components/Features";
import Departments from "../components/Departments";
import DoctorsSection from "../components/DoctorsSection";
import Biography from "../components/Biography";
import MessageForm from "../components/MessageForm";
import api from "@shared/api";

const Home = () => {
  // Loaded once here and shared, so the department cards can show doctor counts
  // and the doctors section can filter without a second request.
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [department, setDepartment] = useState("All");
  const doctorsRef = useRef(null);

  useEffect(() => {
    api
      .get("/user/doctors")
      .then(({ data }) => setDoctors(data.doctors))
      .catch(() => setDoctors([]))
      .finally(() => setLoadingDoctors(false));
  }, []);

  // Clicking a department card filters the doctors and brings them into view.
  const showDepartment = (name) => {
    setDepartment(name);
    doctorsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <Hero imageUrl={"/hero.png"} />
      <Features />
      <Departments doctors={doctors} selected={department} onSelect={showDepartment} />
      <DoctorsSection
        ref={doctorsRef}
        doctors={doctors}
        loading={loadingDoctors}
        department={department}
        onDepartmentChange={setDepartment}
      />
      <Biography imageUrl={"/about.png"} />
      <MessageForm />
    </>
  );
};

export default Home;
