import React from "react";
import { Link } from "react-router-dom";
import { LuCalendarCheck, LuArrowRight, LuShieldCheck, LuStethoscope } from "react-icons/lu";

// Big banner at the top of the home page.
const Hero = ({ imageUrl }) => {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-text">
          <span className="eyebrow">
            <LuShieldCheck /> Trusted care since 2010
          </span>
          <h1>
            Healthcare that fits <span>around your life</span>
          </h1>
          <p>
            Book appointments with experienced specialists across nine
            departments in under a minute. No queues, no phone calls: pick a
            doctor and a date, and we take care of the rest.
          </p>
          <div className="hero-actions">
            <Link to="/appointment" className="btn btn-primary">
              <LuCalendarCheck /> Book an appointment
            </Link>
            <a href="#departments" className="btn btn-ghost">
              Explore departments <LuArrowRight />
            </a>
          </div>
          <div className="hero-stats">
            <div>
              <strong>9</strong>
              <span>Specialist departments</span>
            </div>
            <div>
              <strong>24/7</strong>
              <span>Emergency support</span>
            </div>
            <div>
              <strong>&lt;1 min</strong>
              <span>To book online</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="blob" />
          <img src={imageUrl} alt="Smiling MediSync doctor" />
          <div className="hero-card top">
            <span className="icon">
              <LuStethoscope />
            </span>
            <div>
              <strong>Expert doctors</strong>
              <span>Verified specialists</span>
            </div>
          </div>
          <div className="hero-card bottom">
            <span className="icon">
              <LuCalendarCheck />
            </span>
            <div>
              <strong>Instant booking</strong>
              <span>Confirmed by our team</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
