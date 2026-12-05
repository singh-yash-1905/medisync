import React from "react";
import { Link } from "react-router-dom";
import { LuMail, LuMapPin } from "react-icons/lu";
import Logo from "./Logo";
import { DASHBOARD_URL } from "../utils/links";

const hours = [
  { day: "Monday - Friday", time: "9:00 AM - 9:00 PM" },
  { day: "Saturday", time: "9:00 AM - 3:00 PM" },
  { day: "Sunday", time: "Emergency only" },
];

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo light />
          <p>Specialist healthcare, easy online booking, and a team that puts patients first.</p>
        </div>
        <div>
          <h4>Quick links</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/appointment">Book appointment</Link></li>
            <li><Link to="/about">About us</Link></li>
            <li><Link to="/register">Create account</Link></li>
            <li><a href={DASHBOARD_URL}>Staff login</a></li>
          </ul>
        </div>
        <div>
          <h4>Opening hours</h4>
          <ul className="hours">
            {hours.map((element) => (
              <li key={element.day}>
                <span>{element.day}</span>
                <span>{element.time}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Contact</h4>
          <ul className="footer-contact">
            <li>
              <LuMail />
              <a href="mailto:heysinghyash.1905@gmail.com">heysinghyash.1905@gmail.com</a>
            </li>
            <li>
              <LuMapPin />
              <span>Chandigarh, India</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        © {new Date().getFullYear()} MediSync Medical Institute. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;
