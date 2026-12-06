import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/auth_repo/auth_repository.dart';

/// Is the server a public demo? If so, the login screen shows
/// "Try as Patient / Doctor / ..." buttons.
///
/// A Cubit is a Bloc without events: you call a method, it emits a state.
/// Perfect for something this small (the state is just a bool).
class DemoCubit extends Cubit<bool> {
  DemoCubit(this._repository) : super(false);

  final AuthRepository _repository;

  Future<void> load() async {
    try {
      emit(await _repository.isDemoEnabled());
    } on ApiException {
      emit(false); // no demo buttons if we can't tell
    }
  }
}
