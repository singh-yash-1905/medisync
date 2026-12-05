// Staff (Admin, Doctor, Receptionist) use the dashboard; patients use the website.
// Each app gets its own cookie, so you can be logged in to both at once.
export const STAFF_ROLES = ["Admin", "Doctor", "Receptionist"];

export const cookieNameFor = (role) =>
  role === "Patient" ? "patientToken" : "staffToken";

// httpOnly: JavaScript in the page can't read the token, so an XSS bug can't steal it.
// sameSite "lax": the browser won't send it with requests started by other websites.
// secure: only sent over HTTPS once deployed.
export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
});

export const generateToken = (user, message, statusCode, res) => {
  const token = user.generateJsonWebToken();
  res
    .status(statusCode)
    .cookie(cookieNameFor(user.role), token, {
      ...cookieOptions(),
      expires: new Date(Date.now() + process.env.COOKIE_EXPIRE * 24 * 60 * 60 * 1000),
    })
    .json({
      success: true,
      message,
      user,
    });
};
