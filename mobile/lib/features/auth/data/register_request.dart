import 'package:intl/intl.dart';

/// Everything the sign-up form collects, in the shape the API expects
/// (POST /user/patient/register).
class RegisterRequest {
  final String firstName;
  final String lastName;
  final String email;
  final String phone; // exactly 10 digits
  final String nic; // Aadhaar / NIC: exactly 12 digits
  final DateTime dob;
  final String gender; // Male, Female or Others
  final String password; // at least 10 characters

  const RegisterRequest({
    required this.firstName,
    required this.lastName,
    required this.email,
    required this.phone,
    required this.nic,
    required this.dob,
    required this.gender,
    required this.password,
  });

  Map<String, dynamic> toJson() => {
        'firstName': firstName,
        'lastName': lastName,
        'email': email,
        'phone': phone,
        'nic': nic,
        'dob': DateFormat('yyyy-MM-dd').format(dob),
        'gender': gender,
        'password': password,
        // The form only lets you submit after ticking the consent box, and the
        // server records when consent was given (DPDP Act).
        'privacyConsent': true,
      };
}
