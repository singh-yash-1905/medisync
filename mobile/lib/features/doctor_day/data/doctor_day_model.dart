/// A doctor's day, from GET /appointment/doctor/today?date=YYYY-MM-DD.
class DoctorDay {
  final String date;
  final bool isToday;
  final DayStats stats;
  final List<QueuePatient> patients; // in time order
  final List<FollowUp> followUps;

  const DoctorDay({
    required this.date,
    required this.isToday,
    required this.stats,
    this.patients = const [],
    this.followUps = const [],
  });

  factory DoctorDay.fromJson(Map<String, dynamic> json) => DoctorDay(
        date: json['date'] as String? ?? '',
        isToday: json['isToday'] == true,
        stats: DayStats.fromJson(json['stats'] as Map<String, dynamic>? ?? {}),
        patients: (json['patients'] as List<dynamic>? ?? [])
            .map((p) => QueuePatient.fromJson(p as Map<String, dynamic>))
            .toList(),
        followUps: (json['followUps'] as List<dynamic>? ?? [])
            .map((f) => FollowUp.fromJson(f as Map<String, dynamic>))
            .toList(),
      );

  /// The first confirmed patient not yet seen: who to call in next.
  QueuePatient? get nextPatient => patients.where((p) => p.status == 'Accepted').firstOrNull;

  DoctorDay withStatus(String appointmentId, String status) => DoctorDay(
        date: date,
        isToday: isToday,
        stats: stats,
        patients: [
          for (final p in patients) p.id == appointmentId ? p.copyWith(status: status) : p,
        ],
        followUps: followUps,
      );
}

class DayStats {
  final int total;
  final int seen;
  final int waiting;
  final int toConfirm;

  const DayStats({this.total = 0, this.seen = 0, this.waiting = 0, this.toConfirm = 0});

  factory DayStats.fromJson(Map<String, dynamic> json) => DayStats(
        total: (json['total'] as num?)?.toInt() ?? 0,
        seen: (json['seen'] as num?)?.toInt() ?? 0,
        waiting: (json['waiting'] as num?)?.toInt() ?? 0,
        toConfirm: (json['toConfirm'] as num?)?.toInt() ?? 0,
      );

  /// Counts straight from the list, so they stay right after a status change.
  factory DayStats.of(List<QueuePatient> patients) {
    int count(String status) => patients.where((p) => p.status == status).length;
    return DayStats(
      total: patients.length,
      seen: count('Completed'),
      waiting: count('Accepted'),
      toConfirm: count('Pending'),
    );
  }
}

/// One appointment in the doctor's queue, with a short patient summary
/// (so the doctor doesn't have to ask "have you been here before?").
class QueuePatient {
  final String id; // appointment id
  final String firstName;
  final String lastName;
  final String phone;
  final String gender;
  final int? age;
  final String time; // "HH:MM"
  final String status;
  final int previousVisits;
  final String? lastVisitDate;
  final String? lastDiagnosis;
  final String? allergies;

  const QueuePatient({
    required this.id,
    required this.firstName,
    required this.lastName,
    this.phone = '',
    this.gender = '',
    this.age,
    this.time = '',
    required this.status,
    this.previousVisits = 0,
    this.lastVisitDate,
    this.lastDiagnosis,
    this.allergies,
  });

  factory QueuePatient.fromJson(Map<String, dynamic> json) {
    final last = json['lastVisit'] as Map<String, dynamic>?;
    final allergies = (json['allergies'] as String? ?? '').trim();
    return QueuePatient(
      id: json['_id'] as String? ?? '',
      firstName: json['firstName'] as String? ?? '',
      lastName: json['lastName'] as String? ?? '',
      phone: json['phone']?.toString() ?? '',
      gender: json['gender'] as String? ?? '',
      age: (json['age'] as num?)?.toInt(),
      time: json['appointment_time'] as String? ?? '',
      status: json['status'] as String? ?? 'Pending',
      previousVisits: (json['previousVisits'] as num?)?.toInt() ?? 0,
      lastVisitDate: last?['date'] as String?,
      lastDiagnosis: last?['diagnosis'] as String?,
      allergies: allergies.isEmpty ? null : allergies,
    );
  }

  String get fullName => '$firstName $lastName'.trim();

  String get initials =>
      '${firstName.isEmpty ? '' : firstName[0]}${lastName.isEmpty ? '' : lastName[0]}'
          .toUpperCase();

  /// "34 yrs · Female · 2 earlier visits"
  String get summary => [
        if (age != null) '$age yrs',
        if (gender.isNotEmpty) gender,
        previousVisits == 0
            ? 'First visit'
            : '$previousVisits earlier visit${previousVisits == 1 ? '' : 's'}',
      ].join(' · ');

  QueuePatient copyWith({String? status}) => QueuePatient(
        id: id,
        firstName: firstName,
        lastName: lastName,
        phone: phone,
        gender: gender,
        age: age,
        time: time,
        status: status ?? this.status,
        previousVisits: previousVisits,
        lastVisitDate: lastVisitDate,
        lastDiagnosis: lastDiagnosis,
        allergies: allergies,
      );
}

/// A patient the doctor asked to come back around now, who hasn't booked yet.
class FollowUp {
  final String appointmentId;
  final String name;
  final String phone;
  final String diagnosis;
  final String lastVisit;
  final String followUpDate;
  final bool overdue;

  const FollowUp({
    required this.appointmentId,
    required this.name,
    this.phone = '',
    this.diagnosis = '',
    this.lastVisit = '',
    required this.followUpDate,
    this.overdue = false,
  });

  factory FollowUp.fromJson(Map<String, dynamic> json) => FollowUp(
        appointmentId: json['appointmentId']?.toString() ?? '',
        name: json['name'] as String? ?? '',
        phone: json['phone']?.toString() ?? '',
        diagnosis: json['diagnosis'] as String? ?? '',
        lastVisit: json['lastVisit'] as String? ?? '',
        followUpDate: json['followUpDate'] as String? ?? '',
        overdue: json['overdue'] == true,
      );
}
