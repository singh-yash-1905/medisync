# MediSync: how this project works

A study guide to get the project running, log in, test the APIs, and understand
what happens in the code.

---

## 1. The big picture

The project is **three separate apps plus a database** (MERN = MongoDB, Express, React, Node):

```
  Patient website  (frontend/)          Staff dashboard  (dashboard/)
  React  ->  http://localhost:5173      React  ->  http://localhost:5174
                 \                            /
                  \   HTTP requests (axios)  /
                   \   + login cookie       /
                    v                      v
              Backend API  (Backend/)   Express  ->  http://localhost:4000
                               |
                               v   Mongoose
                    MongoDB on your PC (port 27017)
                    database: medisync
```

- **frontend/** is the public site. Patients register, log in, book appointments, and send contact messages.
- **dashboard/** is for hospital staff: admins, doctors and receptionists. Each role sees different pages (section 3).
- **Backend/** is the only part that talks to the database. The two React apps never touch MongoDB directly. They call the API.

---

## 2. Running it

**MongoDB** runs on this PC as a Windows service named "MongoDB" and starts by itself.

**First time only** (already done on this PC; needed again on a fresh clone):

1. Create `Backend/.env` from `Backend/.env.example`. It holds the database address, the JWT secret, and the
   test login details. It is git-ignored: never commit it or paste it anywhere.
2. Install packages in each folder: `npm install` in the root, `Backend`, `frontend` and `dashboard`.
3. Create the first accounts: `npm run seed` (from the root folder).

**Every day:**

```powershell
npm run dev
```

That starts all three apps (the colored `api`, `site`, `admin` prefixes in the output show which app said what).
Stop them with `Ctrl + C`. Then open:

- Patient website: http://localhost:5173
- Staff dashboard: http://localhost:5174

`nodemon` restarts the backend whenever you save a backend file, and Vite reloads the React apps as you save.

---

## 3. Accounts: who logs in where

| Role | How the account is created | Where they log in |
|---|---|---|
| **Admin** | The first one comes from `npm run seed` (`ADMIN_EMAIL` / `ADMIN_PASSWORD` in `Backend/.env`). Admins add more from the dashboard: **Add staff**. | Staff dashboard (5174) |
| **Doctor** | Dashboard, **Add doctor** (admin only; the photo is optional and needs Cloudinary keys). The seed adds a demo doctor, **Rohan Mehta (Cardiology)** (`DEMO_DOCTOR_EMAIL` / `DEMO_DOCTOR_PASSWORD`). | Staff dashboard (5174) |
| **Receptionist** | Dashboard, **Add staff**, choose Receptionist (admin only). The seed adds a demo receptionist, **Kavya Nair** (`DEMO_RECEPTIONIST_EMAIL` / `DEMO_RECEPTIONIST_PASSWORD`). | Staff dashboard (5174) |
| **Patient** | The **Sign up** page on the patient site, or the register API. | Patient site (5173) |

All staff use the same login page. The backend reads the role from the account, so nobody picks a role when logging in.

**Who can do what** (checked by the backend on every request, not just hidden in the UI):

| Action | Admin | Receptionist | Doctor | Patient |
|---|---|---|---|---|
| See all appointments | ✅ | ✅ | only their own | — |
| Accept / reject an appointment | ✅ | ✅ | only their own | — |
| Book for a walk-in patient | ✅ | ✅ | — | — |
| Delete an appointment | ✅ | — | — | — |
| Read contact messages | ✅ | ✅ | — | — |
| See doctors' private details | ✅ | ✅ | — | — |
| Add doctors, admins, receptionists | ✅ | — | — | — |
| Book online for themself | — | — | — | ✅ |

Why the first admin comes from a script: creating an admin requires being logged in as an admin, so somebody has to
make the very first one outside the app. `Backend/seed.js` does that and leaves existing accounts alone, so running it
twice is safe.

**Sign-up rules the backend checks** (in `Backend/models/userSchema.js`):

- first and last name: at least 3 letters
- phone: exactly 10 digits
- NIC: exactly 12 digits
- password: at least 10 characters
- email: must look like an email

The patient site logs in with `role: "Patient"`, so staff can't log in there, and the staff login refuses patients.
`confirmPassword` is optional on login; if it's sent, it must match the password. Emails are stored in lowercase and
must be unique.

**Start over with an empty database:**

```powershell
mongosh "mongodb://127.0.0.1:27017/medisync" --eval "db.dropDatabase()"
```

```powershell
npm run seed
```

**Peek at the data** (read-only):

```powershell
mongosh "mongodb://127.0.0.1:27017/medisync" --eval "db.users.find({}, {firstName:1, lastName:1, email:1, role:1})"
```

MongoDB Compass (a GUI) works too: connect to `mongodb://127.0.0.1:27017`.

---

## 4. How login works (JWT in a cookie)

Follow it in the code:

1. The patient site sends `email`, `password`, `role: "Patient"` to `POST /api/v1/user/login`; the staff dashboard
   sends `email`, `password` to `POST /api/v1/user/staff/login`.
   (`frontend/src/Pages/Login.jsx`, `dashboard/src/components/Login.jsx`)
2. The server finds the user by email and checks the password with `bcrypt.compare`. Passwords are never stored as
   typed: a `pre("save")` hook hashes them with bcrypt first. (`Backend/controller/userController.js` `login`,
   `Backend/models/userSchema.js`)
3. It checks the role: it must match the `role` that was sent (patient login) or be a staff role (staff login).
4. It creates a **JWT** with `jwt.sign({ id }, JWT_SECRET_KEY, { expiresIn: "7d" })`. (`generateJsonWebToken` in `userSchema.js`)
5. It sends the token back as a **cookie**: `staffToken` for Admin/Doctor/Receptionist, `patientToken` for patients.
   The cookie is `HttpOnly` (page JavaScript can't read it, so an XSS bug can't steal it) and `SameSite=Lax` (other
   websites can't make your browser send it). The token is not in the JSON body, and the password hash never is.
   (`Backend/utils/jwtToken.js`)
6. From then on the browser attaches the cookie to every request to the API by itself. That's what
   `withCredentials: true` in every axios call is for.
7. Protected routes run **middleware** first, in two steps (`Backend/middlewares/auth.js`):
   - **Authentication** ("who are you?"): read the cookie, `jwt.verify` it, load the user. Fails with **401**.
   - **Authorization** ("are you allowed?"): `isAuthorized("Admin", "Receptionist")` checks the role. Fails with **403**.
8. Logout overwrites the cookie with an empty one that has already expired.

**What's in a JWT?** Three base64 parts: `header.payload.signature`. Here the payload is only
`{ id, iat, exp }` (user id, issued-at, expiry). **Anyone can read the payload, but nobody can change it without
`JWT_SECRET_KEY`**, because the signature would no longer match. That's why the secret must stay secret. To decode a token
locally (copy one from DevTools, Application, Cookies):

```powershell
node -e "console.log(JSON.parse(Buffer.from(process.argv[1].split('.')[1], 'base64url')))" PASTE_TOKEN_HERE
```

**Role-based access** is set per route in `Backend/router/*.js`, for example:

```js
router.delete("/delete/:id", isStaffAuthenticated, isAuthorized("Admin"), deleteAppointment);
```

Some rules need the data, not just the role. A doctor may only update **their own** appointments, so
`updateAppointmentStatus` compares `appointment.doctorId` with the logged-in doctor's id.

The dashboard also hides pages a role can't use (`dashboard/src/components/RequireRole.jsx` and the sidebar), but that's
only for convenience. The backend checks are what actually protect the data.

---

## 5. API reference

Base URL: `http://localhost:4000/api/v1`

| Method | Path | Who can call it | What it does |
|---|---|---|---|
| POST | `/user/patient/register` | anyone | Create a patient and log them in |
| POST | `/user/login` | anyone | Body: `email, password, role`; the role must match the account. `confirmPassword` optional |
| POST | `/user/staff/login` | Admin, Doctor, Receptionist | Body: `email, password`. Refuses patients (403) |
| GET | `/user/doctors` | anyone | Doctors' public info only: name, department, photo, working days and days off |
| GET | `/user/doctor/:id/schedule` | Doctor (own), Admin | Working days, hours, break, slot length, leave dates |
| PUT | `/user/doctor/:id/schedule` | Doctor (own), Admin | Save a schedule. Body: `workingDays` (0 = Sun ... 6 = Sat), `startTime`, `endTime`, `breakStart`, `breakEnd`, `slotMinutes` (10/15/20/30/45/60), `unavailableDates` |
| GET | `/user/patient/me` | patient | The logged-in patient |
| GET | `/user/patient/logout` | anyone | Log the patient out |
| GET | `/user/staff/me` | staff | The logged-in staff member (includes `role`) |
| GET | `/user/staff/logout` | anyone | Log the staff member out |
| GET | `/user/staff/doctors` | Admin, Receptionist | Doctors with full details |
| POST | `/user/admin/addnew` | Admin | Create another admin |
| POST | `/user/receptionist/addnew` | Admin | Create a receptionist |
| POST | `/user/doctor/addnew` | Admin | Create a doctor (multipart form; optional photo in field `docAvatar`, needs Cloudinary) |
| GET | `/appointment/slots?doctorId=&date=` | anyone | That doctor's slots on that day, each `{ time, available }`. `working: false` plus a `reason` on days off |
| POST | `/appointment/post` | Patient | Book for themself. Send `doctorId`, `appointment_date` and `appointment_time` (a free slot, e.g. `"10:30"`). A taken slot gives 409 |
| POST | `/appointment/staff/post` | Admin, Receptionist | Book for a walk-in patient; linked to their account if the email matches one |
| GET | `/appointment/patient/me` | Patient | The patient's own appointments |
| PUT | `/appointment/patient/cancel/:id` | Patient (own only) | Cancel an upcoming Pending/Accepted appointment |
| GET | `/appointment/getall` | Admin, Receptionist | Appointments, newest first, one page at a time. Query: `?page=1&limit=20&status=Pending&search=priya`. Reply has `appointments`, `total`, `pages`, `stats` |
| GET | `/appointment/doctor/me` | Doctor | The logged-in doctor's appointments (same query options as `/getall`) |
| PUT | `/appointment/update/:id` | Admin, Receptionist, Doctor (own only) | Body `{ "status": "Accepted" }` (or `Pending` / `Rejected` / `Cancelled` / `Completed`). Other fields are ignored |
| DELETE | `/appointment/delete/:id` | Admin | Delete an appointment (refused if it has a prescription) |
| GET | `/prescription/appointment/:appointmentId` | Doctor (own), Admin | The visit and its prescription (`null` if none yet). **Not** receptionists |
| PUT | `/prescription/appointment/:appointmentId` | Doctor (own) | Write or update: `diagnosis` (required), `complaints`, `vitals`, `medicines[]` (`name, dosage, frequency, duration, instructions`), `advice`, `followUpDate`. Marks the visit Completed |
| GET | `/prescription/history/:appointmentId` | Doctor (own), Admin | The patient's earlier visits with their prescriptions, plus known allergies |
| GET | `/appointment/doctor/today?date=` | Doctor | The day's patients in time order with a summary each (age, new or returning, last diagnosis, allergies), stats, and follow-ups due |
| PUT | `/user/doctor/:id/profile` | Doctor (own), Admin | `registrationNumber`, `qualifications` (printed on prescriptions) |
| GET | `/analytics/overview?days=30` | Admin | KPIs, daily trend, departments, busiest hours, booking channel, per-doctor utilisation (7, 30 or 90 days) |
| GET | `/analytics/activity?limit=20` | Admin | Latest audit-log entries |
| GET | `/prescription/patient/me` | Patient | All their prescriptions |
| GET | `/prescription/patient/appointment/:appointmentId` | Patient (own) | One prescription (404 if it isn't theirs) |
| POST | `/message/send` | anyone | Contact form: `firstName, lastName, email, phone, message` |
| GET | `/message/getall` | Admin, Receptionist | All contact messages |

Every response is JSON. Errors look like `{ "success": false, "message": "..." }`. Status codes: **400** bad input,
**401** not logged in, **403** logged in but not allowed, **404** not found, **409** conflict (slot already taken),
**429** too many requests (rate limit).

---

## 6. Testing the APIs yourself

Keep the backend running (`npm run dev`), then use one of these.

### Option A: PowerShell (nothing to install)

Run these from the project folder, one block at a time. `-SessionVariable admin` stores the login cookie in a
variable named `$admin`, and `-WebSession $admin` sends it back, just like a browser would.

```powershell
$api = "http://localhost:4000/api/v1"
```

```powershell
# A public route: no login needed
(Invoke-RestMethod "$api/user/doctors").doctors | Format-Table firstName, lastName, doctorDepartment
```

```powershell
# Log in as admin (reads the password from Backend/.env so you don't have to type it)
$pw = ((Get-Content Backend\.env) -match '^ADMIN_PASSWORD=')[0].Split('=', 2)[1]
$body = @{ email = "admin@medisync.test"; password = $pw } | ConvertTo-Json
Invoke-RestMethod "$api/user/staff/login" -Method Post -Body $body -ContentType "application/json" -SessionVariable admin
```

```powershell
# A protected route: send the cookie along
(Invoke-RestMethod "$api/appointment/getall" -WebSession $admin).appointments | Format-Table _id, firstName, lastName, appointment_date, status
```

```powershell
# Accept an appointment: paste an _id from the table above
$id = "PASTE_ID_HERE"
Invoke-RestMethod "$api/appointment/update/$id" -Method Put -Body (@{ status = "Accepted" } | ConvertTo-Json) -ContentType "application/json" -WebSession $admin
```

```powershell
# See role-based access in action: log in as the demo doctor
$dpw = ((Get-Content Backend\.env) -match '^DEMO_DOCTOR_PASSWORD=')[0].Split('=', 2)[1]
$body = @{ email = "doctor@medisync.test"; password = $dpw } | ConvertTo-Json
Invoke-RestMethod "$api/user/staff/login" -Method Post -Body $body -ContentType "application/json" -SessionVariable doc
# Allowed: the doctor's own appointments
(Invoke-RestMethod "$api/appointment/doctor/me" -WebSession $doc).appointments | Format-Table firstName, lastName, appointment_date, status
# Not allowed: everyone's appointments -> 403
Invoke-RestMethod "$api/appointment/getall" -WebSession $doc -SkipHttpErrorCheck -StatusCodeVariable code; "HTTP status: $code"
```

```powershell
# Register a test patient and book an appointment as them
$patient = @{ firstName = "Neha"; lastName = "Gupta"; email = "neha@medisync.test"; phone = "9876501234"; nic = "111122223333"; dob = "2000-02-02"; gender = "Female"; password = "NehaTest-2026" }
Invoke-RestMethod "$api/user/patient/register" -Method Post -Body ($patient | ConvertTo-Json) -ContentType "application/json" -SessionVariable pat
$appt = @{ firstName = "Neha"; lastName = "Gupta"; email = "neha@medisync.test"; phone = "9876501234"; nic = "111122223333"; dob = "2000-02-02"; gender = "Female"; appointment_date = "2026-12-30"; department = "Cardiology"; doctor_firstName = "Rohan"; doctor_lastName = "Mehta"; hasVisited = $false; address = "14 Lake Road, Pune" }
Invoke-RestMethod "$api/appointment/post" -Method Post -Body ($appt | ConvertTo-Json) -ContentType "application/json" -WebSession $pat
```

```powershell
# See what an error looks like (no cookie sent): -SkipHttpErrorCheck shows the body instead of a red exception
Invoke-RestMethod "$api/appointment/getall" -SkipHttpErrorCheck -StatusCodeVariable code; "HTTP status: $code"
```

### Option B: Postman or Thunder Client (a VS Code extension)

1. New request, choose the method, URL `http://localhost:4000/api/v1/user/login`.
2. Body, **raw**, **JSON**: `{ "email": "...", "password": "...", "confirmPassword": "...", "role": "Admin" }`. Send.
3. Postman keeps the cookie it got back (see "Cookies" under the Send button), so later requests to
   `localhost:4000` are logged in automatically.
4. To add a doctor: Body, **form-data**, add each field as text and `docAvatar` as type **File**.

### Option C: watch the real app do it

In the browser press `F12`:

- **Network** tab: click any request to `localhost:4000` to see the URL, the JSON sent (Payload), and the reply (Response).
- **Application** tab, Cookies: see `patientToken` / `staffToken` appear when you log in and disappear when you log out.

---

## 7. Follow one request through the code

**"A patient books an appointment":**

1. `frontend/src/components/AppointmentForm.jsx`, `handleAppointment`: `api.post("/appointment/post", {...})` (`api` is the shared axios client in `src/api.js`)
2. `Backend/app.js`: `app.use("/api/v1/appointment", appointmentRouter)` sends anything under that path to the router
3. `Backend/router/appointmentRouter.js`: `router.post("/post", isPatientAuthenticated, postAppointment)`
4. `Backend/middlewares/auth.js`, `isPatientAuthenticated`: is there a valid `patientToken`? Is the role Patient?
5. `Backend/controller/appointmentController.js`, `postAppointment`: finds the doctor by name and department, then saves
6. `Backend/models/appointmentSchema.js`: Mongoose checks the fields (required, lengths, allowed values)
7. The JSON reply goes back, and the React app shows it as a toast message.

**When something goes wrong:** a controller calls `next(new ErrorHandler("message", 400))`. That jumps to
`errorMiddleware` in `Backend/middlewares/error.js`, which turns it into `{ success: false, message }`.
`catchAsyncErrors` wraps every async controller so that thrown errors also end up there instead of crashing the server.

### Where things live

```
Backend/
  server.js            starts the server (loads .env first, configures Cloudinary)
  app.js               CORS, cookies, JSON body parsing, file uploads, routes, error handler
  config/env.js        loads Backend/.env and stops with a clear message if something is missing
  Database/            MongoDB connection
  models/              shape of the data: User (admin/patient/doctor), Appointment, Message
  router/              URL + middleware -> controller function
  controller/          the actual logic
  middlewares/         auth checks, async error wrapper, error handler
  utils/jwtToken.js    makes the token and sets the cookie
  seed.js              creates the first admin + demo doctor
frontend/src/          patient site: Pages/ (one per URL), components/, main.jsx (login state via React Context)
dashboard/src/         admin dashboard: components/ (one per screen), main.jsx (login state)
shared/                code used by both the website and the dashboard (API client, logo, prescription layout)
mobile/                Flutter app (see mobile/README.md)
```
