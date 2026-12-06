import '../../data/doctor_day_model.dart';

sealed class DoctorDayState {
  const DoctorDayState();
}

class DoctorDayLoading extends DoctorDayState {
  const DoctorDayLoading();
}

class DoctorDayLoaded extends DoctorDayState {
  final DoctorDay day;
  final String? busyId; // appointment being updated (spinner on its buttons)
  final String? message; // one-off snackbar text

  const DoctorDayLoaded(this.day, {this.busyId, this.message});
}

class DoctorDayError extends DoctorDayState {
  final String? date; // the day that failed, so "Try again" reloads it
  final String message;

  const DoctorDayError(this.message, {this.date});
}
