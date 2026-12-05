import React from "react";
import { Link } from "react-router-dom";

const NotFound = () => {
  return (
    <section className="container not-found">
      <h1>404</h1>
      <h2>Page not found</h2>
      <p>The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="btn btn-primary">
        Back to home
      </Link>
    </section>
  );
};

export default NotFound;
