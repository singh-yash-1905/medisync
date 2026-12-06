sealed class FrontDeskEvent {
  const FrontDeskEvent();
}

/// Load the first page again (start, pull-to-refresh, after a booking).
class DeskRequested extends FrontDeskEvent {
  const DeskRequested();
}

/// Show only one status (null = all).
class DeskFilterChanged extends FrontDeskEvent {
  final String? status;

  const DeskFilterChanged(this.status);
}

/// Search by patient, doctor, email or department. The screen waits until the
/// user stops typing before sending this (see the search field).
class DeskSearchChanged extends FrontDeskEvent {
  final String query;

  const DeskSearchChanged(this.query);
}

/// The list was scrolled to the bottom: load the next page.
class DeskNextPageRequested extends FrontDeskEvent {
  const DeskNextPageRequested();
}

class DeskStatusChanged extends FrontDeskEvent {
  final String appointmentId;
  final String status;
  final String patientName;

  const DeskStatusChanged(this.appointmentId, this.status, this.patientName);
}
