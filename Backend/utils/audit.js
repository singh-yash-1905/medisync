import { AuditLog } from "../models/auditLogSchema.js";

// Record an action. Never throws: a logging problem must not break the request.
export const audit = (req, action, { resource, resourceId, summary } = {}) => {
  const user = req.user;
  AuditLog.create({
    actorId: user?._id,
    actorName: user ? `${user.firstName} ${user.lastName}` : "Anonymous",
    actorRole: user?.role,
    action,
    resource,
    resourceId: resourceId ? String(resourceId) : undefined,
    summary,
    ip: req.ip,
  }).catch((err) => console.error("Audit log failed:", err.message));
};
