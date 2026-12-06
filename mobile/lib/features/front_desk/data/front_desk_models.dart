import '../../appointments/data/appointment_model.dart';

/// One page of GET /appointment/getall, plus the counts for the whole clinic.
class AppointmentsPage {
  final List<AppointmentModel> appointments;
  final int page;
  final int pages;
  final int total; // matching the filter
  final Map<String, int> stats; // Pending, Accepted, ..., total, today

  const AppointmentsPage({
    required this.appointments,
    required this.page,
    required this.pages,
    required this.total,
    this.stats = const {},
  });

  factory AppointmentsPage.fromJson(Map<String, dynamic> json) => AppointmentsPage(
        appointments: (json['appointments'] as List<dynamic>? ?? [])
            .map((a) => AppointmentModel.fromJson(a as Map<String, dynamic>))
            .toList(),
        page: (json['page'] as num?)?.toInt() ?? 1,
        pages: (json['pages'] as num?)?.toInt() ?? 1,
        total: (json['total'] as num?)?.toInt() ?? 0,
        stats: {
          for (final MapEntry(:key, :value) in (json['stats'] as Map<String, dynamic>? ?? {}).entries)
            if (value is num) key: value.toInt(),
        },
      );
}

/// A message sent through the website's contact form.
class ContactMessage {
  final String id;
  final String name;
  final String email;
  final String phone;
  final String message;
  final DateTime? sentAt;

  const ContactMessage({
    required this.id,
    required this.name,
    this.email = '',
    this.phone = '',
    required this.message,
    this.sentAt,
  });

  factory ContactMessage.fromJson(Map<String, dynamic> json) {
    final id = json['_id']?.toString() ?? '';
    return ContactMessage(
      id: id,
      name: '${json['firstName'] ?? ''} ${json['lastName'] ?? ''}'.trim(),
      email: json['email']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      message: json['message']?.toString() ?? '',
      sentAt: createdAtFromObjectId(id),
    );
  }

  /// Messages have no date field, but a MongoDB ObjectId starts with the
  /// creation time: its first 8 hex characters are seconds since 1970.
  static DateTime? createdAtFromObjectId(String id) {
    if (id.length != 24) return null;
    final seconds = int.tryParse(id.substring(0, 8), radix: 16);
    return seconds == null ? null : DateTime.fromMillisecondsSinceEpoch(seconds * 1000);
  }
}
