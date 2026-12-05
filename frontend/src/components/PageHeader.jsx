import React from "react";

// Compact title banner for inner pages (Appointment, About, ...).
const PageHeader = ({ eyebrow, title, text }) => {
  return (
    <section className="page-header">
      <div className="container">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
    </section>
  );
};

export default PageHeader;
