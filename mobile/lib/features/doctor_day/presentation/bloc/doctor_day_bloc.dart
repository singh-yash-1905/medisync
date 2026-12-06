import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/appointment_repo/appointment_repository.dart';
import '../../../../core/utils/dates.dart';
import '../../data/doctor_day_model.dart';
import 'doctor_day_event.dart';
import 'doctor_day_state.dart';

/// ViewModel for the doctor's "Today" tab.
class DoctorDayBloc extends Bloc<DoctorDayEvent, DoctorDayState> {
  DoctorDayBloc(this._repository) : super(const DoctorDayLoading()) {
    on<DoctorDayRequested>((event, emit) => _load(event.date, emit));

    on<DoctorDayShifted>((event, emit) {
      // Count from the day being shown OR still loading, so two quick taps = two days.
      final from = _targetDate ?? Dates.todayIso();
      final next = Dates.parse(from).add(Duration(days: event.days));
      return _load(Dates.iso(next), emit);
    });

    on<PatientStatusChanged>((event, emit) async {
      final current = state;
      if (current is! DoctorDayLoaded) return;
      emit(DoctorDayLoaded(current.day, busyId: event.appointmentId));
      try {
        await _repository.updateStatus(event.appointmentId, event.status);
        final day = current.day.withStatus(event.appointmentId, event.status);
        final verb = event.status == 'Accepted' ? 'confirmed' : 'marked as not arrived';
        emit(DoctorDayLoaded(
          DoctorDay(
            date: day.date,
            isToday: day.isToday,
            stats: DayStats.of(day.patients),
            patients: day.patients,
            followUps: day.followUps,
          ),
          message: '${event.patientName} $verb',
        ));
      } on ApiException catch (e) {
        emit(DoctorDayLoaded(current.day, message: e.message));
      }
    });
  }

  final AppointmentRepository _repository;

  /// The day shown or being loaded (null before the first load = today).
  /// Refreshes use it so they stay on the same day.
  String? get currentDate => _targetDate;

  Future<void> _load(String? date, Emitter<DoctorDayState> emit) async {
    // Same day (pull-to-refresh, back from a visit): keep the list visible.
    // Another day: show a spinner so old patients never appear under the new date.
    final sameDay = state is DoctorDayLoaded && (date ?? Dates.todayIso()) == _targetDate;
    if (!sameDay) emit(const DoctorDayLoading());

    // Tapping "next day" quickly sends several requests. Number each one and
    // only show the answer to the latest (same idea as lesson 11).
    final request = ++_latestRequest;
    _targetDate = date ?? Dates.todayIso();
    try {
      final day = await _repository.getDoctorDay(date: date);
      if (request == _latestRequest) emit(DoctorDayLoaded(day));
    } on ApiException catch (e) {
      if (request == _latestRequest) emit(DoctorDayError(e.message, date: date));
    }
  }

  int _latestRequest = 0;
  String? _targetDate; // the day being shown or loaded
}
