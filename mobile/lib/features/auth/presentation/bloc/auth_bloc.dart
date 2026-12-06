import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/auth_repo/auth_repository.dart';
import '../../data/user_model.dart';
import 'auth_event.dart';
import 'auth_state.dart';

/// The ViewModel for "who is logged in". The whole app listens to it:
/// Authenticated shows the home screen, anything else shows login.
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  AuthBloc(this._repository) : super(const AuthInitial()) {
    on<AuthStarted>(_onStarted);

    on<AuthLoginRequested>((event, emit) => _signIn(
          emit,
          () => event.asStaff
              ? _repository.loginStaff(event.email, event.password)
              : _repository.loginPatient(event.email, event.password),
        ));

    on<AuthDemoLoginRequested>(
        (event, emit) => _signIn(emit, () => _repository.demoLogin(event.role)));

    on<AuthRegisterRequested>(
        (event, emit) => _signIn(emit, () => _repository.register(event.request)));

    on<AuthLogoutRequested>((event, emit) async {
      await _repository.logout();
      emit(const Unauthenticated());
    });
  }

  final AuthRepository _repository;

  Future<void> _onStarted(AuthStarted event, Emitter<AuthState> emit) async {
    try {
      final user = await _repository.currentUser();
      emit(user == null ? const Unauthenticated() : Authenticated(user));
    } on ApiException catch (e) {
      emit(Unauthenticated(message: e.message));
    }
  }

  // Login, register and demo login all behave the same way:
  // loading -> Authenticated, or AuthFailure with the server's message.
  Future<void> _signIn(
    Emitter<AuthState> emit,
    Future<UserModel> Function() request,
  ) async {
    emit(const AuthLoading());
    try {
      emit(Authenticated(await request()));
    } on ApiException catch (e) {
      emit(AuthFailure(e.message));
    }
  }
}
