import '../../../auth/data/user_model.dart';
import '../../../doctors/data/doctor_model.dart';

sealed class BookingEvent {
  const BookingEvent();
}

/// Screen opened, optionally from a doctor's "Book" button.
class BookingStarted extends BookingEvent {
  final String? doctorId;

  const BookingStarted({this.doctorId});
}

class BookingDepartmentSelected extends BookingEvent {
  final String department;

  const BookingDepartmentSelected(this.department);
}

class BookingDoctorSelected extends BookingEvent {
  final DoctorModel doctor;

  const BookingDoctorSelected(this.doctor);
}

class BookingDateSelected extends BookingEvent {
  final String date; // "YYYY-MM-DD"

  const BookingDateSelected(this.date);
}

class BookingTimeSelected extends BookingEvent {
  final String time; // "HH:MM"

  const BookingTimeSelected(this.time);
}

/// "Try again" after the slots failed to load.
class BookingSlotsRetried extends BookingEvent {
  const BookingSlotsRetried();
}

class BookingSubmitted extends BookingEvent {
  final UserModel patient;
  final String address;
  final bool hasVisited;

  const BookingSubmitted({required this.patient, required this.address, required this.hasVisited});
}
