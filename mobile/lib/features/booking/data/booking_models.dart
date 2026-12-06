import '../../auth/data/user_model.dart';
import '../../doctors/data/doctor_model.dart';

/// One bookable time on a doctor's day.
class TimeSlot {
  final String time; // "HH:MM"
  final bool available;

  const TimeSlot(this.time, this.available);

  factory TimeSlot.fromJson(Map<String, dynamic> json) =>
      TimeSlot(json['time'] as String? ?? '', json['available'] == true);
}

/// A doctor's day, from GET /appointment/slots.
class SlotDay {
  final bool working; // false on days off / leave
  final String? reason; // why not working, e.g. "The doctor is on leave that day"
  final List<TimeSlot> slots;

  const SlotDay({required this.working, this.reason, this.slots = const []});

  factory SlotDay.fromJson(Map<String, dynamic> json) => SlotDay(
        working: json['working'] != false,
        reason: json['reason'] as String?,
        slots: (json['slots'] as List<dynamic>? ?? [])
            .map((s) => TimeSlot.fromJson(s as Map<String, dynamic>))
            .toList(),
      );

  bool get hasFreeSlot => slots.any((s) => s.available);
}

/// Everything POST /appointment/post needs. The patient's own details come
/// from their profile, so the app only asks for the visit and an address.
class BookingRequest {
  final UserModel patient;
  final DoctorModel doctor;
  final String date;
  final String time;
  final String address;
  final bool hasVisited;

  const BookingRequest({
    required this.patient,
    required this.doctor,
    required this.date,
    required this.time,
    required this.address,
    required this.hasVisited,
  });

  Map<String, dynamic> toJson() => {
        'firstName': patient.firstName,
        'lastName': patient.lastName,
        'email': patient.email,
        'phone': patient.phone,
        'nic': patient.nic,
        'dob': patient.dob,
        'gender': patient.gender,
        'appointment_date': date,
        'appointment_time': time,
        'department': doctor.department,
        'doctorId': doctor.id,
        'doctor_firstName': doctor.firstName,
        'doctor_lastName': doctor.lastName,
        'hasVisited': hasVisited,
        'address': address,
      };
}
