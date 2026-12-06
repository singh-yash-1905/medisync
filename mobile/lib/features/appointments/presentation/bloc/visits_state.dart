import '../../data/appointment_model.dart';

sealed class VisitsState {
  const VisitsState();
}

class VisitsInitial extends VisitsState {
  const VisitsInitial();
}

class VisitsLoading extends VisitsState {
  const VisitsLoading();
}

class VisitsLoaded extends VisitsState {
  final List<AppointmentModel> appointments;
  final String? cancellingId; // shows a spinner on that card
  final String? message; // one-off note for a snackbar ("Appointment cancelled")

  const VisitsLoaded(this.appointments, {this.cancellingId, this.message});

  /// Soonest first.
  List<AppointmentModel> get upcoming => appointments.where((a) => a.isUpcoming).toList()
    ..sort((a, b) => '${a.date} ${a.time}'.compareTo('${b.date} ${b.time}'));

  /// Most recent first.
  List<AppointmentModel> get past => appointments.where((a) => !a.isUpcoming).toList()
    ..sort((a, b) => '${b.date} ${b.time}'.compareTo('${a.date} ${a.time}'));
}

class VisitsError extends VisitsState {
  final String message;

  const VisitsError(this.message);
}
