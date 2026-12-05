# Deploying MediSync (free, about 20 minutes)

The whole project runs as **one Render web service** plus a free **MongoDB Atlas** database:

```
Browser ──► https://medisync-xxxx.onrender.com
              ├── /            patient website   (frontend/dist, built by Vite)
              ├── /admin       staff dashboard   (dashboard/dist)
              └── /api/v1/...  Express REST API  (Backend/)
                                   │
                                   ▼
                          MongoDB Atlas (cloud database)
```

**Why one service?** One address to put on your CV. Everything shares one origin, so login
cookies are ordinary first-party cookies (they work in every browser, including Safari) and no
CORS is involved. The Express server serves the two built React apps itself (see `serveApp` in
`Backend/app.js`). The mobile app will call the same `/api/v1` with a bearer token.

**Demo mode** (`DEMO_MODE=true`, already set in `render.yaml`) is made for recruiters:
- The login pages show one-click **Try as Doctor / Receptionist / Admin / Patient** buttons, so no passwords are shared.
- The server creates the demo accounts and realistic demo data on start-up and refreshes them every 24 hours. A free Render service also restarts after sleeping, so visitors usually get clean data.
- Demo accounts can't delete records, add staff or change schedules. Your own admin login (`ADMIN_EMAIL`) can.

---

## 1. Put the code on GitHub

```powershell
git switch master
git merge feature/backend-roles-redesign
```

Create an **empty** repository on github.com (no README), then:

```powershell
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin master
```

`Backend/.env` is git-ignored, so your local passwords never leave your PC.

## 2. Database: MongoDB Atlas (free M0)

1. Sign up at mongodb.com/atlas, then **Create → M0 Free**. Choose the Mumbai region if offered.
2. **Database Access → Add new database user**: choose a username and click **Autogenerate Secure Password**. Copy the password.
3. **Network Access → Add IP Address → Allow access from anywhere** (`0.0.0.0/0`). Render's free tier has no fixed IP address; the long password is what protects the database.
4. **Connect → Drivers**: copy the connection string and put your password in it:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`

## 3. App: Render

1. Sign up at render.com with your GitHub account.
2. **New → Blueprint**, then pick your repository. Render reads [render.yaml](render.yaml).
3. Render asks for three values:
   - `MONGO_URI`: the Atlas string from step 2
   - `ADMIN_EMAIL`: your own admin login (any email address)
   - `ADMIN_PASSWORD`: a strong password, at least 10 characters
4. Click **Apply**. The first build takes about 3–5 minutes: it installs packages, builds both React apps, and starts the server, which creates the demo data.
5. Open `https://<your-service>.onrender.com/api/v1/health`. It should say `"database":"up"`.

That's it:
- **Website:** `https://<your-service>.onrender.com`
- **Staff dashboard:** `https://<your-service>.onrender.com/admin`

**Free-tier note:** the service sleeps after 15 minutes without visitors, and the next visit takes about 30–50 seconds to wake it. Before an interview, open the site a minute early. A free uptime monitor (UptimeRobot, Better Stack) pinging `/api/v1/health` every 10 minutes keeps it awake.

## 4. Check it works

- [ ] The home page loads, and clicking a department shows its doctors
- [ ] **Log in → Try as a demo patient**, then book a slot and see it in My Appointments
- [ ] `/admin` → **Try as Doctor**: the Today screen, Start visit, write a prescription
- [ ] **Try as Admin**: Analytics page and activity log
- [ ] Log in at `/admin` with your own `ADMIN_EMAIL`. Adding staff works for you but not for the demo admin.

## Updating the live site

Push to GitHub (`git push`). Render rebuilds and redeploys automatically.

## Turning demo mode off (for a real clinic)

Set `DEMO_MODE=false` in Render → Environment. The demo buttons disappear and nothing is reset.
Then also see "What it would take for a real clinic" in [ROADMAP.md](ROADMAP.md).

## Optional

- **Doctor photos:** add `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in Render → Environment (free Cloudinary account).
- **Custom domain:** Render → Settings → Custom Domains (around ₹800/year for a `.in` domain).
