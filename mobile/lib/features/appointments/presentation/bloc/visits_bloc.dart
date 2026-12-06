import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/appointment_repo/appointment_repository.dart';
import 'visits_event.dart';
import 'visits_state.dart';

class VisitsBloc extends Bloc<VisitsEvent, VisitsState> {
  VisitsBloc(this._repository) : super(const VisitsInitial()) {
    on<VisitsRequested>((event, emit) async {
      // Keep showing the old list while refreshing, instead of a blank spinner.
      if (state is! VisitsLoaded) emit(const VisitsLoading());
      try {
        emit(VisitsLoaded(await _repository.getMyAppointments()));
      } on ApiException catch (e) {
        emit(VisitsError(e.message));
      }
    });

    on<VisitCancelRequested>((event, emit) async {
      final current = state;
      if (current is! VisitsLoaded) return;

      emit(VisitsLoaded(current.appointments, cancellingId: event.appointmentId));
      try {
        await _repository.cancel(event.appointmentId);
        // Update the one card locally; no need to reload the whole list.
        final updated = [
          for (final a in current.appointments)
            a.id == event.appointmentId ? a.copyWith(status: 'Cancelled') : a,
        ];
        emit(VisitsLoaded(updated, message: 'Appointment cancelled'));
      } on ApiException catch (e) {
        emit(VisitsLoaded(current.appointments, message: e.message));
      }
    });
  }

  final AppointmentRepository _repository;
}
