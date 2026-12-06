import '../../../core/utils/dates.dart';

/// One booking, as returned by GET /appointment/patient/me.
class AppointmentModel {
  final String id;
  final String date; // "YYYY-MM-DD"
  final String time; // "HH:MM", empty for very old bookings
  final String department;
  final String doctorName; // "Dr. Rohan Mehta"
  final String status; // Pending, Accepted, Rejected, Cancelled, Completed, No-show
  final bool hasPrescription;

  const AppointmentModel({
    required this.id,
    required this.date,
    required this.time,
    required this.department,
    required this.doctorName,
    required this.status,
    this.hasPrescription = false,
  });

  factory AppointmentModel.fromJson(Map<String, dynamic> json) {
    final doctor = json['doctor'] as Map<String, dynamic>? ?? {};
    final date = json['appointment_date']?.toString() ?? '';
    return AppointmentModel(
      id: json['_id'] as String? ?? '',
      date: date.length >= 10 ? date.substring(0, 10) : date,
      time: json['appointment_time'] as String? ?? '',
      department: json['department'] as String? ?? '',
      doctorName: 'Dr. ${doctor['firstName'] ?? ''} ${doctor['lastName'] ?? ''}'.trim(),
      status: json['status'] as String? ?? 'Pending',
      hasPrescription: json['hasPrescription'] == true,
    );
  }

  /// Still waiting to happen: confirmed or pending, today or later.
  bool get isUpcoming =>
      (status == 'Pending' || status == 'Accepted') && date.compareTo(Dates.todayIso()) >= 0;

  /// The server only lets patients cancel Pending/Accepted bookings.
  bool get canCancel => isUpcoming;

  AppointmentModel copyWith({String? status}) => AppointmentModel(
        id: id,
        date: date,
        time: time,
        department: department,
        doctorName: doctorName,
        status: status ?? this.status,
        hasPrescription: hasPrescription,
      );
}
