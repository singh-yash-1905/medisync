# MediSync

A full-stack clinic management platform with a **patient website**, a **role-based staff
dashboard**, a secure **REST API** and a **Flutter mobile app**.

**Live demo:** https://medisync-88z4.onrender.com (staff dashboard: https://medisync-88z4.onrender.com/admin). The login pages have one-click **Try as Patient / Doctor / Receptionist / Admin** buttons, so no password is needed. The free server sleeps when idle, so the first visit can take up to a minute.

![Stack](https://img.shields.io/badge/stack-MongoDB%20·%20Express%20·%20React%20·%20Node%20·%20Flutter-0f766e)

## Features

**Patients (website)**
- Pick a department, then a doctor, then a **free time slot** (days the doctor is off are greyed out)
- **My Appointments:** track status, cancel upcoming bookings, and view and print **prescriptions**
- Contact form; live doctor directory loaded from the API

**Staff (dashboard), with four roles**
| Role | Can do |
|------|--------|
| **Admin** | Everything, plus **analytics** (trends, no-show and cancellation rates, busiest hours, doctor utilisation), an **audit log**, and staff accounts |
| **Receptionist** | Book walk-in patients, manage all appointments, read messages |
| **Doctor** | A **Today** screen (next patient, queue, allergies, last diagnosis, follow-ups due), patient history beside the prescription form, **copy last prescription**, working hours and days off |

- Live stats (total, pending, accepted, today) computed by a MongoDB aggregation
- Server-side search, status filters and pagination

## Engineering highlights

- **Auth:** JWT in `HttpOnly` + `SameSite` cookies, bcrypt password hashing, separate patient and staff sessions
- **Authorization:** two-step middleware (authenticate → 401, authorize role → 403) plus per-record ownership checks to prevent IDOR
- **Security:** NoSQL-injection filtering, field whitelisting against mass assignment, login rate limiting (brute force), Helmet headers, body size limits, `npm audit`: 0 vulnerabilities
- **Scalability:** paginated queries, compound indexes matched to the app's queries, parallel queries with `Promise.all`, gzip compression, a stateless API ready for horizontal scaling
- **Scheduling:** per-doctor working days, hours, lunch break, slot length and leave. Slots are calculated on the fly in the clinic's time zone
- **Data integrity:** a *partial unique index* makes double-booking a slot impossible even for simultaneous requests (race condition); past-time and schedule checks run on the server
- **Compliance-minded:** NMC prescription format (registration number, generic names), recorded privacy consent (DPDP Act), audit log of who viewed or changed records (auto-expires after 2 years)
- **Analytics:** a single MongoDB `$facet` aggregation computes every chart in one pass; hand-built SVG charts with hover tooltips and a table view
- **Medical records:** prescriptions visible only to the treating doctor, the patient and admins (not receptionists); visits with prescriptions can't be deleted
- **Ops:** one Render service serves the API and both React apps (same origin, first-party cookies), a Render Blueprint, health check, graceful shutdown, and a public demo mode that reseeds itself
- **Mobile-ready API:** the same endpoints accept `Authorization: Bearer` tokens for the upcoming Flutter app

## Tech stack

React 18 · Vite · React Router · axios · Flutter · BLoC · Node.js · Express 4 · MongoDB · Mongoose 8 · JWT · bcryptjs · Helmet · express-rate-limit · Cloudinary

## Project structure

```
Backend/     Express REST API (models, controllers, routers, middlewares)
frontend/    Patient website (React)
dashboard/   Staff dashboard (React)
shared/      Code used by both React apps (API client, logo, prescription layout)
mobile/      Flutter app for patients, doctors and staff (see mobile/README.md)
```

## Run locally

Requirements: Node 18+ and MongoDB (local or Atlas).

```bash
npm run install:all                       # install all four package.json files
cp Backend/.env.example Backend/.env      # then fill in the values
npm run seed                              # create Admin / Doctor / Receptionist logins
npm run seed:demo                         # optional: sample doctors, 40 appointments, prescriptions
npm run dev                               # API :4000, website :5173, dashboard :5174
```

## Docs

- [GUIDE.md](GUIDE.md): how everything works, accounts, and testing the API
- [DEPLOYMENT.md](DEPLOYMENT.md): deploying to MongoDB Atlas + Render (one service)
- [ROADMAP.md](ROADMAP.md): market comparison and next features
- [INTERVIEW_PREP.md](INTERVIEW_PREP.md): architecture and design decisions explained
- [mobile/README.md](mobile/README.md) and [mobile/LEARN.md](mobile/LEARN.md): the Flutter app and how it is built

## API overview

| Area | Endpoints |
|------|-----------|
| Auth | `POST /user/patient/register`, `POST /user/login`, `POST /user/staff/login`, `GET /user/{patient,staff}/me`, `GET /user/{patient,staff}/logout` |
| Users | `GET /user/doctors`, `GET /user/staff/doctors`, `POST /user/{admin,receptionist,doctor}/addnew` |
| Appointments | `POST /appointment/post`, `POST /appointment/staff/post`, `GET /appointment/getall`, `GET /appointment/doctor/me`, `GET /appointment/patient/me`, `PUT /appointment/update/:id`, `PUT /appointment/patient/cancel/:id`, `DELETE /appointment/delete/:id` |
| Schedules & slots | `GET /appointment/slots?doctorId=&date=`, `GET/PUT /user/doctor/:id/schedule` |
| Prescriptions | `PUT/GET /prescription/appointment/:appointmentId`, `GET /prescription/patient/me`, `GET /prescription/patient/appointment/:appointmentId` |
| Doctor's day | `GET /appointment/doctor/today`, `GET /prescription/history/:appointmentId`, `PUT /user/doctor/:id/profile` |
| Analytics | `GET /analytics/overview?days=7|30|90`, `GET /analytics/activity` |
| Messages | `POST /message/send`, `GET /message/getall` |
| Demo | `GET /demo`, `POST /demo/login` (only when `DEMO_MODE=true`) |
| Ops | `GET /health` |

All endpoints are under `/api/v1`.
