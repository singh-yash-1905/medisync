/// Form checks matching the server's rules (Backend/models/userSchema.js),
/// so users see the problem before the request is even sent.
/// Each returns null when the value is fine, or the message to show.
class Validators {
  static String? required(String? value, [String label = 'This field']) =>
      (value == null || value.trim().isEmpty) ? '$label is required' : null;

  static String? email(String? value) {
    if (value == null || value.trim().isEmpty) return 'Email is required';
    final ok = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(value.trim());
    return ok ? null : 'Enter a valid email';
  }

  // Short messages: these fields sit side by side, so long text gets cut off.
  static String? name(String? value) =>
      (value ?? '').trim().length >= 3 ? null : 'At least 3 letters';

  static String? phone(String? value) =>
      RegExp(r'^\d{10}$').hasMatch(value ?? '') ? null : 'Enter a 10-digit mobile number';

  static String? nic(String? value) =>
      RegExp(r'^\d{12}$').hasMatch(value ?? '') ? null : 'Enter all 12 digits';

  static String? newPassword(String? value) =>
      (value ?? '').length >= 10 ? null : 'Use at least 10 characters';
}
