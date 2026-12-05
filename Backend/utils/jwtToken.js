// Staff (Admin, Doctor, Receptionist) use the dashboard; patients use the website.
// Each app gets its own cookie, so you can be logged in to both at once.
export const STAFF_ROLES = ["Admin", "Doctor", "Receptionist"];

export const cookieNameFor = (role) =>
  role === "Patient" ? "patientToken" : "staffToken";

// httpOnly: JavaScript in the page can't read the token, so an XSS bug can't steal it.
// sameSite "lax": the browser won't send it with requests started by other websites.
//   If the website and API end up on different sites (e.g. app.vercel.app calling
//   api.onrender.com directly), set COOKIE_SAMESITE=none (needs HTTPS). The
//   recommended deployment proxies /api through the website instead, so "lax" works.
// secure: only sent over HTTPS once deployed.
export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: process.env.COOKIE_SAMESITE || "lax",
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
      // Mobile apps can't use the HttpOnly cookie, so they ask for the token by
      // sending "X-Client: mobile" and store it in the phone's secure storage.
      // Browsers never get it in the body, so page JavaScript can't read it.
      ...(res.req?.get("x-client") === "mobile" && { token }),
    });
};
