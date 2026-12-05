import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { Context } from "../main";

// Page guard: not logged in -> login page; wrong role -> back to the overview.
// This only hides pages. The real protection is on the backend, which checks
// the role again on every request.
const RequireRole = ({ roles, children }) => {
  const { isAuthenticated, user } = useContext(Context);
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" />;
  }
  return children;
};

export default RequireRole;
