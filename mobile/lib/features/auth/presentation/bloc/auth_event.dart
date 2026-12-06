import '../../data/register_request.dart';

sealed class AuthEvent {
  const AuthEvent();
}

/// App opened: is someone already logged in (saved token)?
class AuthStarted extends AuthEvent {
  const AuthStarted();
}

class AuthLoginRequested extends AuthEvent {
  final String email;
  final String password;
  final bool asStaff; // staff log in through a different endpoint

  const AuthLoginRequested({required this.email, required this.password, required this.asStaff});
}

class AuthDemoLoginRequested extends AuthEvent {
  final String role; // Patient, Doctor, Receptionist or Admin

  const AuthDemoLoginRequested(this.role);
}

class AuthRegisterRequested extends AuthEvent {
  final RegisterRequest request;

  const AuthRegisterRequested(this.request);
}

class AuthLogoutRequested extends AuthEvent {
  const AuthLogoutRequested();
}
