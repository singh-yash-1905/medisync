import '../../../core/utils/dates.dart';

/// A doctor as shown on the public doctor list (GET /user/doctors).
class DoctorModel {
  final String id;
  final String firstName;
  final String lastName;
  final String department;
  final String? avatarUrl;
  final List<int> workingDays; // 0 = Sunday ... 6 = Saturday
  final List<String> unavailableDates; // leave days, "YYYY-MM-DD"

  const DoctorModel({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.department,
    this.avatarUrl,
    this.workingDays = const [],
    this.unavailableDates = const [],
  });

  factory DoctorModel.fromJson(Map<String, dynamic> json) {
    final schedule = json['schedule'] as Map<String, dynamic>? ?? {};
    return DoctorModel(
      id: json['_id'] as String? ?? '',
      firstName: json['firstName'] as String? ?? '',
      lastName: json['lastName'] as String? ?? '',
      department: json['doctorDepartment'] as String? ?? 'General',
      avatarUrl: (json['docAvatar'] as Map<String, dynamic>?)?['url'] as String?,
      workingDays: (schedule['workingDays'] as List<dynamic>? ?? [])
          .whereType<num>()
          .map((d) => d.toInt())
          .toList(),
      unavailableDates: (schedule['unavailableDates'] as List<dynamic>? ?? [])
          .map((d) => d.toString())
          .toList(),
    );
  }

  String get displayName => 'Dr. $firstName $lastName';

  String get initials =>
      '${firstName.isEmpty ? '' : firstName[0]}${lastName.isEmpty ? '' : lastName[0]}'
          .toUpperCase();

  /// Short label for the card: "Mon–Sat", "Every day", or "Mon, Wed, Fri".
  /// Runs of 3+ days in a row become a range.
  String get workingDaysLabel {
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    final days = workingDays.where((d) => d >= 0 && d < 7).toSet().toList()..sort();
    if (days.length == 7) return 'Every day';

    final parts = <String>[];
    var start = 0;
    for (var i = 1; i <= days.length; i++) {
      // End of a run of consecutive days?
      if (i == days.length || days[i] != days[i - 1] + 1) {
        final run = days.sublist(start, i);
        parts.add(run.length >= 3
            ? '${names[run.first]}–${names[run.last]}'
            : run.map((d) => names[d]).join(', '));
        start = i;
      }
    }
    return parts.join(', ');
  }

  /// Not working that day (weekly day off or on leave). The server has the
  /// final say; this only greys out days in the date picker.
  bool isOffOn(String isoDay) =>
      unavailableDates.contains(isoDay) ||
      (workingDays.isNotEmpty && !workingDays.contains(Dates.weekday(isoDay)));
}
