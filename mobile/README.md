# MediSync mobile (Flutter)

The phone app for MediSync: patients, doctors, receptionists and admins, using the
same API as the website (`https://medisync-88z4.onrender.com/api/v1`).

Architecture: **MVVM with BLoC**, the same layout as Vahan Setu
(`core/` + `features/<name>/{data, presentation/{bloc, pages, widgets}}`).
New techniques are explained step by step in **[LEARN.md](LEARN.md)**.

## Run it

```powershell
cd mobile
flutter pub get
flutter run
```

That uses the **live server**. The first request can take up to a minute if the
free Render server is asleep; the splash screen says "Connecting to the clinic…".

On the login screen, the **Explore the demo** buttons log you in as a demo Patient,
Doctor, Receptionist or Admin with one tap.

### Against the backend on your PC

Start the backend (`npm run dev --prefix Backend`, port 4000), then:

```powershell
flutter run --dart-define=API_URL=http://10.0.2.2:4000/api/v1
```

`10.0.2.2` is "your PC" as seen from the Android emulator. On a real phone, use
your PC's Wi-Fi IP instead (e.g. `http://192.168.1.5:4000/api/v1`).

### Checks

```powershell
flutter analyze
flutter test
```

## What's built

| Phase | Status | What |
|---|---|---|
| 1 | ✅ | Splash + saved login, patient/staff login, sign-up, demo logins, logout, role-based tabs, doctors by department, profile |
| 2 | ✅ | Patient: book with live time slots, upcoming/past visits, cancel, prescriptions |
| 3 | next | Doctor: today's queue, patient summary, write prescriptions |
| 4 | | Reception: appointments, status updates, walk-in booking. Admin: analytics |

## Folder map

```
lib/
  main.dart                  creates ApiClient + TokenStorage once, runs the app
  app.dart                   providers (repositories, app-wide BLoCs) + AuthGate
  core/
    network/                 ApiClient, ApiException, ApiConstants (base URL)
    storage/                 TokenStorage (secure storage for the JWT)
    repository/<x>_repo/     one repository per API area, methods are 1-5 lines
    theme/                   AppColors (website palette), AppTheme
    constants/ utils/ widgets/   departments, form validators, shared widgets
  features/
    auth/      data/ (UserModel, RegisterRequest)   presentation/ (AuthBloc, DemoCubit, pages, widgets)
    doctors/   data/ (DoctorModel)                  presentation/ (DoctorBloc, DoctorsTab, widgets)
    booking/   data/ (TimeSlot, SlotDay, BookingRequest)  presentation/ (BookingBloc, BookingScreen, date strip, slots)
    appointments/  data/ (AppointmentModel)          presentation/ (VisitsBloc, VisitsTab, cards)
    prescriptions/ data/ (PrescriptionModel)         presentation/ (PrescriptionCubit, PrescriptionScreen)
    home/      presentation/pages/home_shell.dart   (tabs per role)
    profile/   presentation/pages/profile_tab.dart
test/          24 tests (API client, login, booking, visits, models) with a fake server, no internet needed
```
