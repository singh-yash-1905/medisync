import '../../data/user_model.dart';

sealed class AuthState {
  const AuthState();
}

/// Checking the saved token (splash screen).
class AuthInitial extends AuthState {
  const AuthInitial();
}

/// A login / register / demo request is in flight.
class AuthLoading extends AuthState {
  const AuthLoading();
}

class Authenticated extends AuthState {
  final UserModel user;

  const Authenticated(this.user);
}

/// Nobody is logged in. `message` explains why, if there is a reason worth
/// showing (e.g. "Could not reach the server" on app start).
class Unauthenticated extends AuthState {
  final String? message;

  const Unauthenticated({this.message});
}

/// The last login / register attempt failed; still logged out.
class AuthFailure extends AuthState {
  final String message;

  const AuthFailure(this.message);
}
