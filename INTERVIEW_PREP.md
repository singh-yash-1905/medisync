# Explaining MediSync in interviews

How to use this guide: read Part 1 until you can say it without looking. Use Parts 2–4 to
understand *why* the code is the way it is. Part 5 is a list of real interview questions
with answers based on this project. Open the file named in each section and read the code
while you study it.

---

## Part 1: The pitch

### 30 seconds (for "tell me about a project")

> "MediSync is a full-stack hospital appointment system I built with the MERN stack. It has
> three parts: a patient website for booking and tracking appointments, a staff dashboard,
> and a REST API in Express with MongoDB. The interesting part is the security and access
> control. There are four roles: patient, doctor, receptionist and admin. Authentication uses
> JWTs in HttpOnly cookies, and every API route checks the role on the server. A doctor
> can only see and update their own appointments, for example. I also made it production
> ready: server-side pagination with database indexes, rate limiting on login, security
> headers, input validation, and it's deployed on Render with MongoDB Atlas. There's a demo mode with one-click logins for each role."

### 2 minutes (for "walk me through it")

Cover these, in order:
1. **Problem:** small hospitals book on paper or by phone. Patients can't see their status, and staff can't see the day's load.
2. **Users:** patient (book, track, cancel), receptionist (book walk-ins, manage the queue), doctor (sees only their schedule, accepts or rejects), admin (everything, plus creating staff accounts).
3. **Architecture:** two React single-page apps, one Express REST API, MongoDB. Deployed separately. The websites forward `/api` to the API, so cookies stay first-party.
4. **One hard problem you solved:** pick one from Part 5 (role-based access, NoSQL injection, pagination, the double-booking check).
5. **What you'd do next:** email/SMS reminders, tests in CI, audit logging.

### CV bullets you can honestly use

- Built MediSync, a MERN clinic management platform with a patient portal, a role-based staff dashboard (Admin / Doctor / Receptionist) and a 20+ endpoint REST API.
- Implemented JWT authentication in HttpOnly cookies with two-step middleware (authenticate → authorize). Server-side ownership checks stop doctors and patients from reaching other users' records.
- Hardened the API against OWASP risks: NoSQL-injection filtering, bcrypt password hashing, rate-limited login (brute force), Helmet security headers, field whitelisting (mass assignment) and request size limits.
- Moved filtering, search and pagination to MongoDB, with compound indexes and an aggregation pipeline for dashboard statistics, so page load stays constant as data grows.
- Deployed as a single Render service (API and both React apps) with MongoDB Atlas, a Blueprint (infrastructure as code), health checks, graceful shutdown and a self-resetting public demo mode.

---

## Part 2: Architecture, and why each piece exists

```
React (Vite)  ──HTTP/JSON──►  Express  ──Mongoose──►  MongoDB
 browser                       Node.js server            database
 UI + state                    rules + security          stores data
```

| Term | One-line meaning | Where in this project |
|------|------------------|-----------------------|
| **SPA** | One HTML page; React swaps what's shown without reloading | `frontend/`, `dashboard/` |
| **Client-side routing** | URL changes are handled by React Router, not the server | `App.jsx` `<Routes>` |
| **REST API** | URLs are resources, HTTP verbs are actions (GET read, POST create, PUT update, DELETE remove) | `Backend/router/*` |
| **Middleware** | A function that runs before the route handler and can stop the request | `middlewares/auth.js`, `rateLimit.js` |
| **ODM (Mongoose)** | Maps JS objects to MongoDB documents and adds schemas and validation | `Backend/models/*` |
| **Stateless server** | The server keeps no session in memory; each request carries its JWT | why you can run 2+ copies |

**Request lifecycle.** Say this out loud. Example: a doctor accepts an appointment.
1. React calls `api.put("/appointment/update/ID", {status:"Accepted"})`. axios sends the cookie because of `withCredentials`.
2. Locally, Vite forwards `/api/...` to Express. Deployed, Express itself serves the page, so it's the same server.
3. Express runs, in order: `helmet` → `cors` → `compression` → `cookieParser` → `express.json` → rate limiter.
4. Router match: `router.put("/update/:id", isStaffAuthenticated, isAuthorized(...), updateAppointmentStatus)`.
5. `authenticate`: read the `staffToken` cookie, `jwt.verify` it, load the user. If any step fails, return **401**.
6. `isAuthorized`: is the role allowed? If not, return **403**.
7. Controller: is the status valid (400)? Does the appointment exist (404)? Is it this doctor's own appointment (403)? Save it and return 200 JSON.
8. Any thrown error goes to `errorMiddleware`, which turns it into a clean JSON error.

**Why two React apps instead of one?** Different users, different security surface, and they're deployed independently. A bug in the public site can't expose dashboard code. The trade-off is some duplicated components.

---

## Part 3: Authentication and authorization (the most-asked topic)

**Authentication** asks *who are you?* (login). **Authorization** asks *what are you allowed to do?* (roles).

### Password storage: `models/userSchema.js`
- Passwords are **hashed with bcrypt** in a `pre("save")` hook. A hash is one-way: you can't get the password back from it.
- bcrypt adds a **salt** (random data per password), so two users with the same password get different hashes and precomputed "rainbow tables" don't work.
- The **cost factor of 10** makes each hash deliberately slow (~70 ms). That's nothing for one login but makes brute-forcing a stolen database very expensive.
- `select: false` and the `toJSON` transform mean the hash is never sent to the browser.

### JWT: `utils/jwtToken.js`
- A JWT has three base64 parts: `header.payload.signature`. The payload here is `{ id: userId }`.
- The server **signs** it with `JWT_SECRET_KEY`. Anyone can *read* the payload, but nobody can *change* it without the signature breaking, so **never put secrets in a JWT**.
- `JWT_EXPIRES=7d`: the token stops working after 7 days.
- **Stateless:** the server doesn't store sessions. It checks the signature and then looks up the user. That's why it scales horizontally.
- **Downside to mention:** you can't instantly revoke a JWT. Our middleware reloads the user from the database on each request, so a *deleted* user is locked out immediately. Proper revocation would need short-lived access tokens plus refresh tokens, or a denylist.

### Why cookies and not localStorage?
| | localStorage | HttpOnly cookie (what we use) |
|---|---|---|
| Readable by JavaScript | Yes, so an XSS bug can steal it | **No** |
| Sent automatically | No, you attach it yourself | Yes |
| CSRF risk | None | Exists, mitigated by `SameSite` |

The cookie flags:
- `httpOnly`: page JavaScript can't read the cookie.
- `secure`: the cookie is only sent over HTTPS (in production).
- `sameSite=lax`: the browser won't send it on requests made by other sites (POST forms, fetch). That blocks **CSRF** for our state-changing routes.

Two cookie names (`patientToken`, `staffToken`) mean a patient login can never be used on staff routes, even by accident.

### Role-based access control (RBAC): `middlewares/auth.js`
```js
isStaffAuthenticated = [authenticate("staffToken"), isAuthorized("Admin","Doctor","Receptionist")]
router.delete("/delete/:id", isStaffAuthenticated, isAuthorized("Admin"), deleteAppointment)
```
- `isAuthorized(...roles)` is a **higher-order function**: a function that returns middleware.
- **401 vs 403:** 401 means "I don't know who you are" (not logged in). 403 means "I know who you are, and you're not allowed".
- **Ownership checks** go beyond roles. A doctor *can* update appointments, but only *their own* (`appointment.doctorId.equals(req.user._id)`). A patient can cancel only their own (`findOne({_id, patientId: req.user._id})`). This prevents **IDOR** (Insecure Direct Object Reference), number 1 on the OWASP Top 10 ("Broken Access Control").
- **Hiding buttons in React isn't security.** Anyone can call the API with Postman. The dashboard hides the Delete button for non-admins *for UX*; the server's `isAuthorized("Admin")` is the actual protection.

---

## Part 4: Security, performance and deployment theory

### Security checklist (map each one to OWASP)
| Threat | What it is | Our defence | File |
|---|---|---|---|
| **NoSQL injection** | Sending `{"email":{"$ne":null}}` to log in as the first user | `mongoose.set("sanitizeFilter", true)` turns `$` operators from input into plain values | `Database/dbconnection.js` |
| **Mass assignment** | Sending `{"status":"Accepted","role":"Admin"}` in a form | Controllers copy only whitelisted fields | `appointmentController.js` `createAppointment` |
| **Brute force** | Trying thousands of passwords | `loginLimiter`: 10 failed tries per 15 min per IP returns 429 | `middlewares/rateLimit.js` |
| **XSS** | Injected script steals data | React escapes output by default; the token is in an HttpOnly cookie | – |
| **CSRF** | Another site makes your browser send a request | `SameSite=lax` cookies plus a CORS allow-list | `jwtToken.js`, `app.js` |
| **Clickjacking, sniffing** | Site framed inside an attacker's page | `helmet()` sets `X-Frame-Options`, `X-Content-Type-Options`, etc. | `app.js` |
| **DoS by huge body** | 1 GB JSON post | `express.json({limit:"100kb"})`, 2 MB upload cap | `app.js` |
| **Leaked secrets** | Committing passwords and keys | `.env` is git-ignored, the app refuses to start with a short JWT secret | `config/env.js` |
| **User enumeration** | Error messages reveal which emails exist | "Invalid email or password" for both cases; 404 for others' appointments | controllers |
| **Vulnerable packages** | Known CVEs in dependencies | `npm audit` shows 0; `bcrypt` replaced with pure-JS `bcryptjs` | `package.json` |

### Performance and scalability
- **Pagination:** `GET /appointment/getall?page=2&limit=10` uses `.skip((page-1)*limit).limit(limit)`. The browser never downloads the whole table. *Follow-up you might get:* `skip` gets slower on very deep pages. The fix is **cursor pagination** (`_id < lastSeenId`).
- **Indexes:** without one, MongoDB scans every document (O(n)). With a B-tree index, lookup is roughly O(log n). Our compound index `{doctorId:1, appointment_date:1}` serves "a doctor's schedule sorted by date" in one index walk. *Trade-off:* indexes speed up reads but slow down writes slightly and use RAM.
- **Aggregation pipeline:** the stat cards come from a single `$match → $group` query computed in the database instead of downloading rows and counting in JS.
- **`Promise.all`:** the list, count and stats queries run in parallel, so response time is the slowest of the three, not their sum.
- **`.lean()`:** returns plain objects instead of full Mongoose documents. Faster and less memory for read-only lists.
- **Debounced search:** the search box waits 300 ms after typing stops, giving one request instead of one per keystroke.
- **Compression:** gzip shrinks JSON responses by around 70–80%.
- **Connection pool:** `maxPoolSize: 20` reuses database connections across requests.
- **Horizontal scaling:** the API is stateless (JWT, no in-memory sessions), so you can run N copies behind a load balancer. The one in-memory thing is the rate-limit counter; move it to Redis when scaling out.
- **Vertical vs horizontal:** a bigger machine (vertical) is simple but has a ceiling. More machines (horizontal) needs a stateless design, which we have.

### Deployment concepts (see DEPLOYMENT.md)
- **Environment variables:** the same code runs locally and in production; only `.env` differs. This is the *12-factor app* principle.
- **One service, one origin:** in production Express serves the built React apps (`express.static`) plus the API. Same origin means no CORS preflights and first-party cookies. Locally, Vite's dev proxy gives the same effect. *Trade-off:* a CDN (Vercel, Cloudflare) would serve static files faster worldwide; for a clinic in one city that's not worth a second service.
- **Caching:** built files have a content hash in their names (`index-C57vtrX9.js`), so they're cached for a year (`immutable`), while `index.html` is `no-cache` so a new deploy shows up immediately.
- **Infrastructure as code:** `render.yaml` describes the service, so anyone can recreate it with one click. Secrets are marked `sync: false` and never stored in git.
- **Demo mode:** one-click logins via `POST /demo/login`, so no shared passwords. Demo accounts are blocked from destructive actions by a `blockInDemo` middleware, and demo data is reseeded on start-up. Explaining *why* you built this ("recruiters won't email me for a password") shows product thinking.
- **`trust proxy`:** behind a load balancer, `req.ip` would be the balancer's IP. This setting tells Express to read the real client IP from `X-Forwarded-For`, which the rate limiter needs.
- **Health check:** `/api/v1/health` lets the host restart the app if the database connection dies.
- **Graceful shutdown:** on `SIGTERM` (redeploy), stop accepting requests, finish the in-flight ones, close the database, then exit.
- **SPA fallback:** any path that isn't a file or an API route returns `index.html`, so refreshing `/my-appointments` works and React Router handles it.
- **Mobile clients:** browsers get the JWT only as an HttpOnly cookie. The Flutter app sends `X-Client: mobile` at login to receive the token in the response body, stores it in the phone's secure storage, and sends `Authorization: Bearer <token>`. The same middleware accepts both.

### React concepts used
- **Context API** (`main.jsx`): global `user` and `isAuthenticated` without prop drilling. *Why not Redux?* The global state is small. Redux or Zustand pay off with larger shared state.
- **Hooks:** `useState`, `useEffect` (fetch on mount or when filters change), `useCallback` (stable `loadAppointments` function for the effect's dependency list), and a **custom hook** `useDebounced`.
- **Protected routes:** `RequireRole.jsx` checks the role before rendering a page, and `checkingLogin` waits for `/me` so a refresh doesn't bounce to login.
- **Controlled inputs:** form values live in state (`value` + `onChange`).
- **axios instance** (`src/api.js`): base URL and `withCredentials` defined once.

---

## Part 5: Questions you'll likely get, with answers

**Q: Why MongoDB and not SQL?**
Appointments and users are self-contained documents, and the schema was changing a lot while I built it, so a document DB was quick to iterate on. Honestly, hospital data is very relational (patients, doctors, visits, billing), and at scale I'd consider PostgreSQL for joins, foreign keys and transactions. Mongoose gives me schema validation to compensate for the lack of a fixed schema.

**Q: Why store the doctor's name inside the appointment as well as `doctorId`?**
Denormalization. The list page shows the doctor's name without a join (`$lookup`), and the appointment keeps the name it was booked under even if the doctor's record changes later. The cost is that the copy can go stale.

**Q: How do you stop a patient seeing another patient's appointments?**
The query itself is scoped: `find({ patientId: req.user._id })`. The ID comes from the verified JWT, never from the request body or URL. For cancel, `findOne({ _id, patientId })` returns 404 if it isn't theirs, so they can't even tell whether the ID exists.

**Q: What happens if two people book the same slot at the same time?**
Only one wins. Checking "is this slot free?" in code isn't enough: two requests in the same millisecond can both see it free and both insert (a **race condition**, a check-then-act bug). So MongoDB enforces it with a **partial unique index** on `{doctorId, appointment_date, appointment_time}`. "Partial" means it only counts appointments that still hold the slot (Pending, Accepted, Completed), so a cancelled 10:30 can be rebooked. The second insert fails with error code 11000, which the API turns into a friendly 409 "slot was just taken", and the page reloads the free slots. I tested it by firing two bookings with `Promise.all`: one gets 200, the other 409.

**Q: Your JWT lasts 7 days. What if a staff member is fired?**
Deleting or deactivating their account locks them out immediately, because the middleware loads the user on every request. For a stricter design: 15-minute access tokens plus a refresh token stored server-side that can be revoked.

**Q: How would you handle 1 million appointments?**
That's already handled for reads: pagination, indexes matching the queries, aggregated counts in the database. Next steps: cursor pagination, archiving old appointments, Atlas read replicas, caching the doctor list (Redis or HTTP cache headers), and a text index or Atlas Search instead of `$regex`.

**Q: How did you test it?**
Postman and a script that hits every endpoint: role checks (401 and 403), pagination, injection attempts, double booking, the rate limiter. *Next:* Jest + Supertest tests with an in-memory MongoDB, run in GitHub Actions on each push.

**Q: What was the hardest bug?**
Pick one and tell it as *symptom → investigation → cause → fix*:
- *Appointment APIs returned 404*: the router was never mounted in `app.js`.
- *Refreshing the dashboard logged you out*: React rendered the redirect before the `/me` request finished. Fixed with a `checkingLogin` state.
- *My own `$in` query failed with "Invalid status"*: `sanitizeFilter` (the injection protection) also neutralised operators I wrote myself. Fixed by marking server-built filters with `mongoose.trusted()`. This one shows a security setting having side effects you have to understand.

**Q: What would you improve?**
Email/SMS reminders (a queue such as BullMQ), automated tests and CI, an audit log, 2FA for staff, TypeScript, and moving to Redis-backed rate limiting.

**Q: Explain CORS.**
Browsers block a page from reading responses from a different origin (scheme + host + port) unless that server says it's allowed via `Access-Control-Allow-Origin`. For cookies it must also send `Allow-Credentials: true` and name the exact origin, not `*`. In production we avoid the issue entirely by proxying `/api` through the same domain.

**Q: What's the event loop / why is Node good for this?**
Node runs JavaScript on one thread but hands I/O (database, network) to the OS and continues with other requests. When the I/O finishes, its callback or promise is queued. An API that mostly waits on the database is I/O-bound, which is Node's sweet spot. CPU-heavy work (like bcrypt) can block it, which is why bcrypt hashing is async.

---

### Time slots (`Backend/utils/schedule.js`)
- Each doctor has a weekly schedule: working days, start/end time, lunch break, slot length (10–60 min) and leave dates. Doctors without one use a clinic default (Mon–Sat, 9–5, lunch 1–2, 30 min).
- Slots are **calculated, not stored**: `slotsFor(schedule, date)` generates "09:00, 09:30, ..." on the fly, and the booked ones are subtracted. Storing thousands of empty slot rows would be wasteful and go stale whenever a schedule changes.
- **Time zones:** servers run in UTC, so "is 10:00 today already past?" uses the *clinic's* time zone (`CLINIC_TIMEZONE`, default Asia/Kolkata) through `Intl.DateTimeFormat`.
- **Never trust the client:** the website only shows free slots, but the API re-checks everything (working day, inside hours, not in the break, not past, not taken), because anyone can call the API directly.

### Prescriptions (`Backend/controller/prescriptionController.js`)
- One prescription per appointment (unique index on `appointmentId`). Saving it marks the visit **Completed**.
- **Least privilege:** only the treating doctor writes it. The patient and admins can read it. **Receptionists can't** see medical records at all, because they manage bookings, not treatment.
- **Snapshot:** patient and doctor names are copied into the prescription, so the medical record stays exactly as issued even if a profile changes later.
- **Records aren't deleted:** an appointment with a prescription can't be deleted.
- **Print / PDF** uses the browser's print dialog with `@media print` CSS, so no PDF library is needed.

### Doctor's day (`GET /appointment/doctor/today`)
- **Problem it solves:** a doctor's time goes on admin work: finding the file, asking "what did we give you last time?", remembering who should have come back. The Today screen answers all three in one request.
- **Avoiding N+1 queries:** for 20 patients, the naive version runs 20 history queries. Instead it collects every patient's id and email and runs **one** `$in` query, then groups the results in memory. Say "N+1" in the interview; it's a classic.
- **Patient identity:** walk-ins have no account, so a patient is matched by account id *or* email. Real systems use a Medical Record Number (MRN) or the national ABHA ID; that's the next step.
- **Copy last prescription:** chronic patients (BP, diabetes, thyroid) mostly continue the same medicines. One click pre-fills them, and the doctor reviews before saving.

### Analytics (`GET /analytics/overview`)
- One aggregation with **`$facet`** runs six groupings (per day, status, department, hour, booking channel, doctor) in a single pass over the matching appointments, instead of six queries.
- Days with zero appointments are filled in on the server, because a trend line that skips empty days lies.
- **Utilisation** = slots used ÷ slots the doctor's schedule offered, computed from the same `slotsFor()` used for booking, so the numbers always agree.
- Charts are hand-built SVG (no chart library): one colour per chart (checked with a colour-blindness validator), hover tooltips, and a **table view** for accessibility.

### Compliance features (why a clinic would trust it)
- **NMC (India):** prescriptions show the doctor's registration number and qualifications, and the form reminds doctors to use generic names.
- **DPDP Act 2023 / Rules 2025:** explicit, recorded, never pre-ticked consent at sign-up; least-privilege access (receptionists can't see medical records); patients can see their own records.
- **Audit log:** every view or change of a medical record is logged with who and when. A **TTL index** deletes entries after 2 years automatically.

## Part 6: Demo script for clients and interviews (5 minutes)

Before the demo, run `npm run seed:demo:reset` for fresh data and open the API health URL to wake the server.

1. **Website:** home page, then Departments and Doctors (loaded live from the API).
2. Click **Cardiology** on the home page and **Book with Dr. Mehta**. Pick a day (Sundays show *Off*) and a free time slot, then show **My Appointments** with status *Pending*.
3. **Dashboard as Receptionist:** stats cards, search for the patient, filter by Pending, page through results. Book a walk-in patient.
4. **Dashboard as Doctor** (open a private window): only Dr. Mehta's appointments appear. Accept the new one, click **Write Rx**, add a diagnosis and two medicines, and save. The visit becomes *Completed*. Show **My schedule** and add a day off.
5. Back on the website, refresh: the visit is *Completed* with a **Prescription** button. Open it and use **Print / Save as PDF**.
6. **Dashboard as Admin:** Doctors list, add a staff account, delete an appointment (only the admin sees the delete button).
7. **The security moment:** open Postman as the doctor and call `GET /api/v1/appointment/getall`. It returns **403**. "The UI hides it, but the server is what enforces it."
