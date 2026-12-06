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

## Recipe: adding a feature (what Phase 2 will do)

Example: "My visits" for patients.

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
6. **Test**: a bloc test with `MockClient`, like `auth_bloc_test.dart`.

## Interview one-liners

- *"Why BLoC?"* UI is a pure function of state; business logic is testable without widgets.
- *"How does the app authenticate?"* JWT from the same API as the website; the app asks for it with `X-Client: mobile`, keeps it in the Keystore/Keychain and sends it as a Bearer token.
- *"How do you handle errors?"* One `ApiException` with a user-readable message, raised in one place (`ApiClient`); BLoCs map it to an error state.
- *"What does `sealed` give you?"* Exhaustive `switch`: the compiler tells you every screen that must handle a new state.
