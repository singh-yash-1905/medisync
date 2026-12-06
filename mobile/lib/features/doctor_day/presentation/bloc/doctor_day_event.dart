sealed class DoctorDayEvent {
  const DoctorDayEvent();
}

/// Load a day: null = today. Also used to refresh the current day.
class DoctorDayRequested extends DoctorDayEvent {
  final String? date;

  const DoctorDayRequested([this.date]);
}

/// Previous / next day (-1 / +1).
class DoctorDayShifted extends DoctorDayEvent {
  final int days;

  const DoctorDayShifted(this.days);
}

/// Accept a pending visit, or mark someone as not having come.
class PatientStatusChanged extends DoctorDayEvent {
  final String appointmentId;
  final String status; // Accepted, No-show
  final String patientName; // for the confirmation message

  const PatientStatusChanged(this.appointmentId, this.status, this.patientName);
}
