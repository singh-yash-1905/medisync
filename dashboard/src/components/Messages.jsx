import axios from "axios";
import React, { useContext, useEffect, useState } from "react";
import { Context } from "../main";
import { Navigate } from "react-router-dom";
import { LuMail, LuPhone, LuReply, LuInbox } from "react-icons/lu";

const Messages = () => {
  const [messages, setMessages] = useState([]);
  const { isAuthenticated } = useContext(Context);
  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const { data } = await axios.get(
          "http://localhost:4000/api/v1/message/getall",
          { withCredentials: true }
        );
        setMessages(data.messages);
      } catch (error) {
        console.log(error.response?.data?.message);
      }
    };
    fetchMessages();
  }, []);

  if (!isAuthenticated) {
    return <Navigate to={"/login"} />;
  }

  return (
    <main className="main">
      <div className="page-title">
        <div>
          <h1>Messages</h1>
          <p>{messages.length} message(s) from the contact form</p>
        </div>
      </div>

      {messages.length > 0 ? (
        <div className="grid">
          {messages.map((element) => (
            <div className="card message" key={element._id}>
              <div className="person">
                <span className="avatar">
                  {element.firstName[0]}
                  {element.lastName[0]}
                </span>
                <div>
                  <strong>{element.firstName} {element.lastName}</strong>
                  <small>{element.email}</small>
                </div>
              </div>
              <blockquote>{element.message}</blockquote>
              <div className="details">
                <div><LuPhone /><span>{element.phone}</span></div>
              </div>
              <div className="actions">
                <a className="btn btn-ghost" href={`mailto:${element.email}`}>
                  <LuReply /> Reply
                </a>
                <a className="btn btn-ghost" href={`tel:${element.phone}`}>
                  <LuPhone /> Call
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card empty">
          <LuInbox />
          <p>No messages yet.</p>
        </div>
      )}
    </main>
  );
};

export default Messages;
