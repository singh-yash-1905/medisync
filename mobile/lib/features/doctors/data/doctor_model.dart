/// A doctor as shown on the public doctor list (GET /user/doctors).
class DoctorModel {
  final String id;
  final String firstName;
  final String lastName;
  final String department;
  final String? avatarUrl;
  final List<int> workingDays; // 0 = Sunday ... 6 = Saturday

  const DoctorModel({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.department,
    this.avatarUrl,
    this.workingDays = const [],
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
    );
  }

  String get displayName => 'Dr. $firstName $lastName';

  String get initials =>
      '${firstName.isEmpty ? '' : firstName[0]}${lastName.isEmpty ? '' : lastName[0]}'
          .toUpperCase();

  /// "Mon, Tue, Wed" for the card subtitle.
  String get workingDaysLabel {
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    final days = [...workingDays]..sort();
    return days.where((d) => d >= 0 && d < 7).map((d) => names[d]).join(', ');
  }
}
