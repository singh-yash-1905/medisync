sealed class VisitsEvent {
  const VisitsEvent();
}

/// Load (or reload after booking / pull-to-refresh) the patient's visits.
class VisitsRequested extends VisitsEvent {
  const VisitsRequested();
}

class VisitCancelRequested extends VisitsEvent {
  final String appointmentId;

  const VisitCancelRequested(this.appointmentId);
}
