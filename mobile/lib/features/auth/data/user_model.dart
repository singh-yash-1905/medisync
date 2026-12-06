/// A logged-in person: a patient or a staff member (Admin, Doctor, Receptionist).
class UserModel {
  final String id;
  final String firstName;
  final String lastName;
  final String email;
  final String phone;
  final String role;
  final String? department; // doctors only
  final String? avatarUrl; // doctors only

  const UserModel({
    required this.id,
    required this.firstName,
    required this.lastName,
    required this.email,
    required this.phone,
    required this.role,
    this.department,
    this.avatarUrl,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id: json['_id'] as String? ?? '',
        firstName: json['firstName'] as String? ?? '',
        lastName: json['lastName'] as String? ?? '',
        email: json['email'] as String? ?? '',
        phone: json['phone']?.toString() ?? '',
        role: json['role'] as String? ?? 'Patient',
        department: json['doctorDepartment'] as String?,
        avatarUrl: (json['docAvatar'] as Map<String, dynamic>?)?['url'] as String?,
      );

  String get fullName => '$firstName $lastName'.trim();

  /// "Dr. Rohan Mehta" for doctors, the plain name for everyone else.
  String get displayName => role == 'Doctor' ? 'Dr. $fullName' : fullName;

  String get initials =>
      '${firstName.isEmpty ? '' : firstName[0]}${lastName.isEmpty ? '' : lastName[0]}'
          .toUpperCase();

  bool get isPatient => role == 'Patient';
}
