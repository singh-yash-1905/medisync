/// GET /analytics/overview?days=7|30|90 (Admin only).
class ClinicOverview {
  final int days;
  final Kpis kpis;
  final List<DayCount> trend; // one entry per day in the range
  final List<NamedCount> byStatus;
  final List<NamedCount> byDepartment;
  final List<NamedCount> bySource; // Online / Front desk
  final List<DoctorLoad> doctors;

  const ClinicOverview({
    required this.days,
    required this.kpis,
    this.trend = const [],
    this.byStatus = const [],
    this.byDepartment = const [],
    this.bySource = const [],
    this.doctors = const [],
  });

  factory ClinicOverview.fromJson(Map<String, dynamic> json) {
    List<NamedCount> counts(String key, String nameField) => (json[key] as List<dynamic>? ?? [])
        .map((e) => e as Map<String, dynamic>)
        .map((e) => NamedCount(e[nameField]?.toString() ?? 'Other', _int(e['count'])))
        .toList();

    return ClinicOverview(
      days: _int((json['range'] as Map<String, dynamic>?)?['days'], 30),
      kpis: Kpis.fromJson(json['kpis'] as Map<String, dynamic>? ?? {}),
      trend: (json['trend'] as List<dynamic>? ?? [])
          .map((e) => e as Map<String, dynamic>)
          .map((e) => DayCount(e['date']?.toString() ?? '', _int(e['total']), _int(e['completed'])))
          .toList(),
      byStatus: counts('byStatus', 'status'),
      byDepartment: counts('byDepartment', 'department'),
      bySource: counts('bySource', 'source'),
      doctors: (json['doctors'] as List<dynamic>? ?? [])
          .map((e) => DoctorLoad.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class Kpis {
  final int appointments;
  final int previousAppointments; // same length of time just before
  final double completionRate; // % of finished visits where the patient came
  final double noShowRate;
  final double cancellationRate;
  final int pendingReview;
  final int newPatients;
  final int upcoming7;

  const Kpis({
    this.appointments = 0,
    this.previousAppointments = 0,
    this.completionRate = 0,
    this.noShowRate = 0,
    this.cancellationRate = 0,
    this.pendingReview = 0,
    this.newPatients = 0,
    this.upcoming7 = 0,
  });

  factory Kpis.fromJson(Map<String, dynamic> json) => Kpis(
        appointments: _int(json['appointments']),
        previousAppointments: _int(json['previousAppointments']),
        completionRate: _double(json['completionRate']),
        noShowRate: _double(json['noShowRate']),
        cancellationRate: _double(json['cancellationRate']),
        pendingReview: _int(json['pendingReview']),
        newPatients: _int(json['newPatients']),
        upcoming7: _int(json['upcoming7']),
      );

  /// Change vs the previous period, in percent (null when there's nothing to compare).
  double? get appointmentsChange => previousAppointments == 0
      ? null
      : (appointments - previousAppointments) / previousAppointments * 100;
}

class DayCount {
  final String date;
  final int total;
  final int completed;

  const DayCount(this.date, this.total, this.completed);
}

class NamedCount {
  final String name;
  final int count;

  const NamedCount(this.name, this.count);
}

class DoctorLoad {
  final String name;
  final String department;
  final int appointments;
  final double utilisation; // % of offered slots that were booked
  final double noShowRate;

  const DoctorLoad({
    required this.name,
    required this.department,
    this.appointments = 0,
    this.utilisation = 0,
    this.noShowRate = 0,
  });

  factory DoctorLoad.fromJson(Map<String, dynamic> json) => DoctorLoad(
        name: json['name']?.toString() ?? '',
        department: json['department']?.toString() ?? '',
        appointments: _int(json['appointments']),
        utilisation: _double(json['utilisation']),
        noShowRate: _double(json['noShowRate']),
      );
}

/// One line of the admin's activity feed (GET /analytics/activity).
class ActivityEntry {
  final String actorName;
  final String actorRole;
  final String summary;
  final DateTime? at;

  const ActivityEntry({required this.actorName, this.actorRole = '', required this.summary, this.at});

  factory ActivityEntry.fromJson(Map<String, dynamic> json) => ActivityEntry(
        actorName: json['actorName']?.toString() ?? 'Someone',
        actorRole: json['actorRole']?.toString() ?? '',
        summary: json['summary']?.toString() ?? json['action']?.toString() ?? '',
        at: DateTime.tryParse(json['at']?.toString() ?? '')?.toLocal(),
      );
}

int _int(Object? v, [int fallback = 0]) => v is num ? v.toInt() : fallback;
double _double(Object? v) => v is num ? v.toDouble() : 0;
