import axios from "axios";
import React, { useState } from "react";
import { toast } from "react-toastify";
import { LuMail, LuMapPin, LuClock, LuSend } from "react-icons/lu";

const MessageForm = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const handleMessage = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await axios
        .post(
          "http://localhost:4000/api/v1/message/send",
          { firstName, lastName, email, phone, message },
          {
            withCredentials: true,
            headers: { "Content-Type": "application/json" },
          }
        )
        .then((res) => {
          toast.success(res.data.message);
          setFirstName("");
          setLastName("");
          setEmail("");
          setPhone("");
          setMessage("");
        });
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not send message");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="section" id="contact">
      <div className="container">
        <div className="card contact">
          <div className="contact-info">
            <span className="eyebrow">Contact</span>
            <h2>We're here to help</h2>
            <p>Questions about a department, a doctor or your visit? Send us a message and we'll get back to you.</p>
            <ul className="contact-list">
              <li>
                <span className="icon"><LuMail /></span>
                <div>
                  <small>Email</small>
                  heysinghyash.1905@gmail.com
                </div>
              </li>
              <li>
                <span className="icon"><LuMapPin /></span>
                <div>
                  <small>Location</small>
                  Chandigarh, India
                </div>
              </li>
              <li>
                <span className="icon"><LuClock /></span>
                <div>
                  <small>Response time</small>
                  Within one working day
                </div>
              </li>
            </ul>
          </div>

          <form onSubmit={handleMessage} className="form-grid">
            <div className="field">
              <label htmlFor="msg-first">First name</label>
              <input id="msg-first" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="msg-last">Last name</label>
              <input id="msg-last" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="msg-email">Email</label>
              <input id="msg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="msg-phone">Mobile number</label>
              <input id="msg-phone" type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </div>
            <div className="field full">
              <label htmlFor="msg-text">Message</label>
              <textarea id="msg-text" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required />
              <small>At least 10 characters.</small>
            </div>
            <div className="full">
              <button type="submit" className="btn btn-primary" disabled={sending}>
                <LuSend /> {sending ? "Sending..." : "Send message"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default MessageForm;
