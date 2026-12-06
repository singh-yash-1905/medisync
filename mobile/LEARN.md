# Learning guide: what's new compared to Vahan Setu

You already know BLoC, repositories and `http` from Vahan Setu. MediSync keeps the
same structure and adds a few techniques that make the code shorter and safer.
Each lesson shows **what Vahan Setu does**, **what MediSync does**, and **why**.

Read them in order; each builds on the previous one.

---

## 0. The big picture: MVVM with BLoC

| MVVM layer | What it does | Where it lives |
|---|---|---|
| **Model** | Data + talking to the server | `features/*/data/*_model.dart`, `core/repository/`, `core/network/` |
| **ViewModel** | Holds screen state, reacts to user actions | `features/*/presentation/bloc/` (a BLoC or Cubit) |
| **View** | Draws the state, sends user actions | `features/*/presentation/pages/` and `widgets/` |

The one rule: **the View never calls a repository.** It sends an event to the BLoC
(`bloc.add(...)`); the BLoC calls the repository and emits a new state; the View
rebuilds from that state.

```
User taps "Sign in"
  -> LoginScreen: context.read<AuthBloc>().add(AuthLoginRequested(...))
  -> AuthBloc: emit(AuthLoading); user = await authRepository.loginPatient(...)
  -> AuthRepository: api.post('/user/login', {...}) and saves the token
  -> AuthBloc: emit(Authenticated(user))
  -> AuthGate rebuilds and shows HomeShell
```

---

## 1. One `ApiClient` instead of repeating HTTP code

**Vahan Setu:** every repository method repeats the same ~25 lines: build the URL,
`jsonDecode`, check `statusCode == 200`, check `422`, read `message`, wrap in
`try/catch`, `throw Exception(e.toString())`.

**MediSync:** that work is done **once** in `core/network/api_client.dart`. A
repository method becomes:

```dart
Future<List<DoctorModel>> getDoctors() async {
  final data = await _api.get('/user/doctors');
  return (data['doctors'] as List<dynamic>? ?? [])
      .map((json) => DoctorModel.fromJson(json as Map<String, dynamic>))
      .toList();
}
```

**Why it matters**
- A bug fix (say, a new header) happens in one place, not 40.
- Repositories read like a list of endpoints; easy to review.
- `ApiClient` takes an `http.Client` in its constructor, so tests can pass a fake
  one (lesson 8).

**Try it:** open `api_client.dart` and follow `_send()` top to bottom. It is the
same steps as a Vahan repository method, written once.

---

## 2. One error type: `ApiException`

**Vahan Setu:** `throw Exception('Validation Error: ...')`, then the BLoC does
`emit(XError(e.toString()))`, which shows users text like `Exception: Exception: ...`.

**MediSync:** `ApiClient` throws `ApiException(message, statusCode: ...)` where
`message` is already readable:

| Situation | Message the user sees |
|---|---|
| Server says 400 `{ "message": "Invalid Email Or Password!" }` | Invalid Email Or Password! |
| No internet (`http.ClientException`) | Could not reach the server. Check your internet connection. |
| Server asleep for too long (`TimeoutException`) | The server is taking too long… |

BLoCs catch only that type:

```dart
try {
  emit(Authenticated(await request()));
} on ApiException catch (e) {
  emit(AuthFailure(e.message));
}
```

`on ApiException` (instead of a bare `catch`) means real programming bugs are
**not** hidden as "error" states; they still show up while you develop.

`e.isUnauthorized` (status 401) tells us the login expired; `AuthRepository`
uses it to clear the saved token.

---

## 3. Tokens: how a phone logs in to a website's API

The website logs in with an **HttpOnly cookie** (JavaScript can't read it, so it's
safe from XSS). A phone app has no browser cookie jar, so:

1. Every request sends the header **`X-Client: mobile`**.
2. The server sees it and puts the JWT in the login response body (`token`).
   Browsers never get it in the body.
3. We save it in **`flutter_secure_storage`** (Android Keystore / iOS Keychain),
   never in SharedPreferences, because whoever has the token *is* the user.
4. Every later request sends **`Authorization: Bearer <token>`**; the server's auth
   middleware accepts either the cookie or this header.

Two habits Vahan Setu should also adopt:
- **Never log the token** (Vahan logs `🔐 ACCESS TOKEN`). Logs end up in bug
  reports and screen recordings. `ApiClient` logs only `API → GET /path`.
- **Logout = forget the token.** A JWT is *stateless*: the server keeps no
  session, so deleting it from the phone is the logout. (To kill a stolen token
  you'd need short expiry + refresh tokens or a server-side deny list; a good
  interview talking point.)

`TokenStorage` also keeps a copy in memory (`_cachedToken`), because secure storage
is slow-ish and `ApiClient` reads the token on every request.

---

## 4. `sealed` classes + `switch` (Dart 3)

**Vahan Setu:** `abstract class TaxState {}` and in the UI:
`if (state is TaxLoading) ... else if (state is TaxListLoaded) ... else ...`.

**MediSync:** `sealed class DoctorState {}`. *Sealed* means "these subclasses are
the complete list". The compiler then checks your `switch` covers every case:

```dart
switch (state) {
  DoctorInitial() || DoctorLoading() => spinner,
  DoctorError(:final message)        => MessageView(message: message, ...),
  DoctorLoaded(:final visible) when visible.isEmpty => emptyView,
  DoctorLoaded(:final visible)       => list(visible),
}
```

- `DoctorError(:final message)` **destructures**: it checks the type *and* pulls out
  the `message` field in one go.
- `when` adds a condition (an empty list gets its own view).
- If you later add `DoctorRefreshing`, every `switch` that forgets it becomes a
  **compile error**. With `if/else` chains you'd only find out when the screen
  shows nothing.

**Try it:** add `class DoctorOffline extends DoctorState {}` to `doctor_state.dart`
and run `flutter analyze`. Look at the error in `doctors_tab.dart`, then delete it.

---

## 5. Cubit: a BLoC without events

`DemoCubit` answers one question: "is the server a public demo?" Its state is just
a `bool`. A full BLoC would need an event class, a state class and an `on<>`
handler for that. A **Cubit** is the light version: you call a method, it emits.

```dart
class DemoCubit extends Cubit<bool> {
  DemoCubit(this._repository) : super(false);
  Future<void> load() async => emit(await _repository.isDemoEnabled());
}
```

**Rule of thumb:** many user actions, or you want an event log → **Bloc**.
One or two simple actions → **Cubit**. Both are read the same way in widgets
(`context.watch<DemoCubit>().state`).

---

## 6. `AuthGate`: no navigation after login

**Vahan Setu:** after login, the screen calls `Navigator.pushReplacement(...)` to go
to the dashboard, and logout navigates back.

**MediSync:** `app.dart` has one widget, `AuthGate`, that *derives* the screen
from the auth state:

```dart
builder: (context, state) => switch (state) {
  AuthInitial()              => const SplashScreen(),
  Authenticated(:final user) => HomeShell(user: user),
  _                          => const LoginScreen(),
},
```

Logging in or out just changes the state; the gate swaps the screen. Nothing can
navigate to Home while logged out, and the back button can't return to Home after
logout.

Two details in `BlocConsumer`:
- `buildWhen` skips rebuilds for `AuthLoading` / `AuthFailure`. Those don't change
  which screen is shown (the login screen shows its own spinner and error).
- `listenWhen` + `listener` pops any pushed pages (like Register) when you log in
  or out, so the new screen underneath is visible.

---

## 7. Create services once, in `main()`

**Vahan Setu:** `final httpClient = CustomHttpClient();` inside `build()`. `build`
can run many times, and each run makes a new client.

**MediSync:** `main()` creates `TokenStorage` and `ApiClient` once and passes them
to `MediSyncApp`. Then `MultiRepositoryProvider` makes one repository each, and
`MultiBlocProvider` makes the app-wide BLoCs. (Same idea as Vahan's providers,
just without the hidden re-creation.)

Feature BLoCs live where they're used: `HomeShell` provides `DoctorBloc`, so it's
created when a doctors tab first appears and closed on logout. (`BlocProvider` is
lazy by default.)

---

## 8. Testing without a server

`test/` runs in about a second with no internet:

- `MockClient` (from `package:http/testing.dart`) is a fake server: you decide the
  response for each request.
- `FakeTokenStorage` implements `TokenStorage` in memory. Any Dart class can be
  used as an interface with `implements`, so no mocking package is needed.

```dart
final bloc = _blocWith(tokens, {
  'POST /user/login': (201, {'success': true, 'user': _patient, 'token': 'jwt-123'}),
});
bloc.add(const AuthLoginRequested(email: '...', password: 'pw', asStaff: false));
await expectLater(bloc.stream, emitsInOrder([isA<AuthLoading>(), isA<Authenticated>()]));
expect(tokens.token, 'jwt-123');
```

That `(201, {...})` is a Dart 3 **record**: a quick pair of values without
writing a class.

Run them: `flutter test`.

---

## 9. One codebase, many servers: `--dart-define`

`ApiConstants.baseUrl` reads `String.fromEnvironment('API_URL', defaultValue: live URL)`.
The value is baked in at **build time**:

```powershell
flutter run                                                    # live server
flutter run --dart-define=API_URL=http://10.0.2.2:4000/api/v1  # your PC, from the emulator
```

No more commenting URLs in and out (Vahan keeps `ngrokUrl`, `developmentUrl`,
`productionUrl` and edits which one is used).

---

## Phase 2 lessons (booking, visits, prescriptions)

## 10. Form state: one class with `copyWith`

Lesson 4 used *sealed* states (`Loading` / `Loaded` / `Error`): the screen is in
exactly **one** of those at a time.

A form is different. The booking screen holds **many independent things at once**:
the department, the doctor, the day, whether the slots are loading, the chosen time,
whether we're submitting. Splitting that into sealed classes would explode
(`DoctorChosenSlotsLoadingNotSubmitting`...). So `BookingState` is **one class**,
and each event changes only its part:

```dart
emit(state.copyWith(date: () => event.date, time: () => null));
```

Two enums describe the async parts: `LoadStatus { idle, loading, loaded, failure }`
for slots and `SubmitStatus { idle, submitting, success, failure }` for the button.

**Why `date: () => event.date` and not `date: event.date`?** With a plain
`String? date` parameter, `copyWith(date: null)` and `copyWith()` look the same, so
you could never *clear* a field. Passing a function fixes it:
- leave it out: keep the old value
- `() => null`: clear it
- `() => '2026-12-07'`: set it

**Rule of thumb:** a screen that *shows* one thing → sealed states. A screen where
the user *builds up* choices → one state class + `copyWith`.

---

## 11. Race conditions: ignore answers that arrive too late

Tap Monday, then quickly Tuesday. Two requests go out. If Monday's answer arrives
**after** Tuesday's, a naive BLoC would show Monday's times under Tuesday. The user
then books a time that doesn't exist.

`BookingBloc._loadSlots` remembers what it asked for and checks again when the answer
arrives:

```dart
final day = await _appointments.getSlots(doctorId: doctor.id, date: date);
if (state.doctor?.id != doctor.id || state.date != date) return; // outdated: drop it
emit(state.copyWith(slotsStatus: LoadStatus.loaded, slotDay: () => day));
```

The test `a slow answer for an old day is ignored` proves it: the fake server answers
the first day **slowly**, so the old answer really does arrive last. To check that a
test can actually fail, I deleted the `if` line and ran it: it failed (showing the
old day's `08:00`), then passed again once restored. **A test you've never seen fail
might not be testing anything.**

(The `bloc_concurrency` package's `restartable()` is another way to do this: it
cancels the previous handler. The manual check needs no extra package and is easy to
explain.)

The server is still the real guard: if two people grab the same slot, the database's
unique index rejects the second booking with **409**. The BLoC then shows the message,
clears the time and reloads the slots.

---

## 12. Who creates a BLoC, and who closes it?

| Pattern | Who closes it | Used for |
|---|---|---|
| `BlocProvider(create: ...)` | the provider, when its widget leaves the screen | `BookingBloc`, `PrescriptionCubit`, `DoctorBloc` |
| `BlocProvider.value(value: bloc)` | **you** (it only shares it) | `VisitsBloc` in `HomeShell` |

`HomeShell` creates `VisitsBloc` itself in `initState` because it needs to *use* it
too: after a booking it calls `_visitsBloc.add(VisitsRequested())` and switches
to the Visits tab. Since it created it, it closes it in `dispose()`.

A screen that owns its BLoC gets a small `open()` helper, so callers can't forget the
provider:

```dart
static Future<String?> open(BuildContext context, {required UserModel patient, DoctorModel? doctor}) {
  return Navigator.of(context).push<String>(MaterialPageRoute(
    builder: (_) => BlocProvider(
      create: (context) => BookingBloc(context.read<DoctorRepository>(), context.read<AppointmentRepository>())
        ..add(BookingStarted(doctorId: doctor?.id)),
      child: BookingScreen(patient: patient, doctor: doctor),
    ),
  ));
}
```

Repositories are provided *above* `MaterialApp`, so every pushed route can
`context.read` them. BLoCs provided *inside* a page are not visible to routes pushed
from it, which is why each route creates its own.

---

## 13. Returning a result from a screen

The booking screen doesn't know about tabs or the visits list. It just says "done"
by closing itself with a value:

```dart
Navigator.of(context).pop(state.message);          // in BookingScreen, on success
final message = await BookingScreen.open(context, ...); // in HomeShell
if (message == null) return;                        // user pressed back
_visitsBloc?.add(const VisitsRequested());
setState(() => _index = _visitsTab);
```

Each screen stays reusable: the booking screen could be opened from anywhere.

---

## 14. One-off events: snackbars from state

A snackbar should show **once**, but a state can be rebuilt many times. Use
`BlocListener` (or the listener half of `BlocConsumer`) with `listenWhen`, so it fires
only when the relevant part **changes**:

```dart
listenWhen: (previous, current) => previous.submitStatus != current.submitStatus,
listener: (context, state) {
  if (state.submitStatus == SubmitStatus.success) Navigator.of(context).pop(state.message);
  if (state.submitStatus == SubmitStatus.failure) showSnackBar(state.message);
},
```

**Rule:** `builder` draws (it can run any number of times); `listener` *does
things* (navigate, snackbar, dialog) and runs once per change.

---

## 15. UI-only state stays in the widget

The Upcoming / Past switch on the Visits tab is a `bool` inside `_VisitsTabState`,
not in `VisitsBloc`. Nothing else in the app cares which list is showing, and the
data is the same either way (`state.upcoming` / `state.past` are getters on one list).

**Rule:** if only this widget cares and it isn't data from the server, keep it in the
widget. Examples: a selected tab, password visibility, a text controller.

---

## Phase 3 lessons (the doctor's day and consultation)

## 16. Two requests at once: `Future.wait` + list destructuring

The consultation screen needs the visit **and** the patient's history. Asking one
after the other takes two round trips; `Future.wait` sends both together and waits
for both (about half the time on a slow network):

```dart
final [visitData, historyData] = await Future.wait([
  _api.get('/prescription/appointment/$appointmentId'),
  _api.get('/prescription/history/$appointmentId'),
]);
```

`final [a, b] = list;` is a Dart 3 **list pattern**: it unpacks a two-item list into
two variables in one line. If either request fails, `Future.wait` throws that
`ApiException`, and the Cubit shows the error, the same as for a single request.

---

## 17. Big forms: text in controllers, loading and saving in the Cubit

The prescription form has ~30 text fields, plus medicine rows you can add and remove.
Putting every keystroke through a BLoC event would be a lot of code for nothing.
The split used here:

| Lives in | What |
|---|---|
| `TextEditingController`s in the screen's State | the text being typed (Flutter's normal tool for it) |
| `ConsultationCubit` | loading the visit/history, saving, the save status and errors |
| `PrescriptionDraft` (a plain model) | the snapshot sent to the Cubit when the doctor taps Save |

So the View still never calls a repository; it just collects the controllers' text
into a `PrescriptionDraft` and calls `cubit.save(draft)`.

Controllers must be **disposed**. Each medicine row is a small class
(`MedicineRowControllers`) that owns its 5 controllers and a `FocusNode`, with its
own `dispose()`, called when the row is removed and when the screen closes.

`ValueListenableBuilder` rebuilds a small widget whenever a controller's text changes,
which is how the quick-pick chips under "When" show which one is selected without
`setState` on the whole screen.

---

## 18. Races again, with a request counter

Lesson 11 compared "what I asked for" with "what's selected now". The doctor's day
uses an even simpler version: number every request and only accept the answer to the
latest one.

```dart
final request = ++_latestRequest;
final day = await _repository.getDoctorDay(date: date);
if (request == _latestRequest) emit(DoctorDayLoaded(day)); // older answers are dropped
```

There's one more detail: "next day" must count from the day **being loaded**, not
the one on screen. Otherwise two quick taps, sent while the first is still loading,
would both mean "tomorrow". `_targetDate` tracks that. The test `two quick "next day"
taps...` failed (showing 8 Dec instead of 9 Dec) when the guard was removed, which
proves it tests something real.

---

## 19. Opening the phone dialer: `url_launcher`

`core/utils/phone.dart` opens the dialer with a `tel:` link. The doctor still taps
**Call**, so nothing is dialled by surprise.

Android 11+ hides other apps from yours unless you declare what you want to open,
so `AndroidManifest.xml` lists it under `<queries>` (an `intent` with action `DIAL`
and scheme `tel`). Forget this, and on newer phones the button silently does
nothing. That's a classic "works on my emulator" bug.

---

## Phase 4 lessons (front desk and admin)

## 20. Debounce: wait until the user stops typing

Searching on every keystroke sends 7 requests for "lakshmi". `DeskTab` restarts a
400 ms `Timer` on each change and only sends `DeskSearchChanged` when it fires:

```dart
void _onSearchChanged(String value) {
  _debounce?.cancel();                                   // typing again? start over
  _debounce = Timer(const Duration(milliseconds: 400), () {
    if (mounted) context.read<FrontDeskBloc>().add(DeskSearchChanged(value));
  });
}
```

Cancel the timer in `dispose()`. The BLoC still guards against slow answers with the
request counter (lesson 18), because debouncing reduces requests but can't stop an
older one from arriving last. The test `an older search answer never replaces a
newer one` fails without that guard.

(Alternative: a custom `EventTransformer` on the BLoC, usually with the `rxdart`
or `bloc_concurrency` packages. The Timer needs no package and is easy to explain.)

---

## 21. Pagination: infinite scroll

The server sends 20 appointments a page plus `page` / `pages`. The screen asks for
more when the list nears the end:

```dart
_scroll.addListener(() {
  if (_scroll.position.extentAfter < 400) bloc.add(const DeskNextPageRequested());
});
```

The listener fires on every scroll pixel, so the BLoC ignores the event while a page
is already loading (`if (state.loadingMore || !state.hasMore) return;`). The test
sends the event twice and checks page 2 was requested **once**. New rows are appended
(`[...state.appointments, ...result.appointments]`), and an extra row at the bottom
shows a spinner while loading.

---

## 22. One screen, two modes

Patients and receptionists book the same way (department → doctor → day → time),
but the receptionist must also type the patient's details. Instead of copying the
booking screen:

- `BookingScreen.open(context, patient: user)`: the patient books for themself
- `BookingScreen.open(context)`: no patient = walk-in mode, which shows
  `WalkInFields`, and the BLoC posts to `/appointment/staff/post`

One `bool byStaff` in the BLoC and one `patient == null` check in the screen. Every
fix to slots, races or the 409 "slot taken" handling now helps both.

---

## 23. `context` and providers: why `Builder`?

`context.read<X>()` searches **upwards** from the widget whose `context` you use.
In `HomeShell.build`, the `context` belongs to `HomeShell`, which sits *above* the
`MultiBlocProvider` it returns, so `context.read<FrontDeskBloc>()` would fail.
`Builder` creates a child widget with its own context **below** the providers:

```dart
final shell = Builder(builder: (innerContext) => Scaffold(
  floatingActionButton: FloatingActionButton.extended(onPressed: () => _openWalkIn(innerContext), ...),
  ...
));
return MultiBlocProvider(providers: [...], child: shell);
```

The classic error message is "could not find the correct Provider above this
widget". When you see it, ask: is my `context` above or below the provider?

---

## 24. Optional data must not break the screen

The admin overview loads the numbers **and** the activity feed. The feed is a nice
extra, so its failure shouldn't hide the numbers:

```dart
final activityFuture = _repository.getActivity().onError<ApiException>((_, _) => []);
final overview = await _repository.getOverview(days: range); // the part that matters
final activity = await activityFuture;                       // [] if it failed
```

Both start at once (the activity request is sent before the first `await`).
`onError` is attached immediately, so a failure is never "unhandled". The test
`a failing activity feed still shows the numbers` proves it.

---

## 25. Small Dart tricks used in this phase

- **Dates hidden in MongoDB ids.** Contact messages have no date field, but an
  ObjectId's first 8 hex characters are the creation time in seconds:
  `int.parse(id.substring(0, 8), radix: 16)`. See `ContactMessage.createdAtFromObjectId`.
- **Null-aware map entries (Dart 3.8).** `{'status': ?status}` adds the key only
  when `status` isn't null, replacing `if (status != null) 'status': status`.
- **Records for small groups of values.** `(null, 'All', 'total')` in the filter
  bar, and `for (final (status, label, key) in _filters)` to unpack them. No class
  needed for three values used in one place.

---

## 26. Charts people can read

The analytics screen follows a few data-visualisation rules:

- **Not everything is a chart.** Headline numbers are tiles. "Online vs front desk"
  is two numbers with percentages, not a pie.
- **One series, no legend.** The daily trend has one line; its title names it. Tap
  it for exact numbers (the tooltip).
- **Never colour alone.** Every bar has its label and value written next to it; the
  KPI change has ▲/▼ and words, not only green/red.
- **Colour has a job.** Department and workload bars use one hue (they show "how
  many"). Status bars use the reserved status colours, the same as the chips everywhere else.
- **Whole-number axes.** Gridlines step by a whole number (1, 2, 3...), never 1.25, which rounds to labels
  that skip numbers (a bug caught by looking at the screen, not by tests).

---

## Recipe: adding a feature (how Phase 2 was built)

Example: "My visits" for patients (now in `features/appointments/`).

1. **Model**: `features/appointments/data/appointment_model.dart` with `fromJson`.
2. **Repository**: `core/repository/appointment_repo/appointment_repository.dart`
   ```dart
   Future<List<AppointmentModel>> getMyAppointments() async {
     final data = await _api.get('/appointment/patient/me');
     return (data['appointments'] as List).map(...).toList();
   }
   ```
   Register it in `app.dart`'s `MultiRepositoryProvider`.
3. **ViewModel**: `appointment_event.dart`, `appointment_state.dart` (sealed),
   `appointment_bloc.dart`. Catch `ApiException`, emit loading/loaded/error.
4. **View**: `pages/my_visits_tab.dart` with `BlocBuilder` + `switch (state)`.
5. **Wire it**: provide the BLoC in `HomeShell` and swap the "Visits"
   `ComingSoonView` for the new tab.
6. **Test**: a bloc test with the fake server in `test/helpers/fake_api.dart`, like `visits_and_models_test.dart`.

## Interview one-liners

- *"Why BLoC?"* UI is a pure function of state; business logic is testable without widgets.
- *"How does the app authenticate?"* JWT from the same API as the website; the app asks for it with `X-Client: mobile`, keeps it in the Keystore/Keychain and sends it as a Bearer token.
- *"How do you handle errors?"* One `ApiException` with a user-readable message, raised in one place (`ApiClient`); BLoCs map it to an error state.
- *"What does `sealed` give you?"* Exhaustive `switch`: the compiler tells you every screen that must handle a new state.
- *"How do you stop double booking?"* Three layers: the app only offers free slots, it drops outdated slot answers (race), and the database's unique index rejects a second booking (409), after which the app reloads the slots.
- *"Bloc or Cubit, sealed or copyWith?"* Bloc for many actions, Cubit for one or two; sealed states for screens that show one thing, one class + copyWith for forms.
- *"How do you search a big list efficiently?"* Server-side filtering and paging (20 at a time, infinite scroll), a 400 ms debounce on typing, and a request counter so a slow old answer never replaces a newer one.
- *"How does the app save doctors time?"* The day's queue shows each patient's age, earlier visits, last diagnosis and allergies before they walk in; "Copy last prescription" turns repeat visits (BP, diabetes) into a quick review; follow-ups due are listed with a call button.
