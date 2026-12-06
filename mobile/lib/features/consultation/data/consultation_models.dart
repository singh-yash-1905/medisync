import '../../prescriptions/data/prescription_model.dart';

/// What the doctor is writing: the editable form of a prescription.
/// Sent to PUT /prescription/appointment/:id.
class PrescriptionDraft {
  final Map<String, String> vitals; // bloodPressure, pulse, temperature, weight
  final String allergies;
  final String complaints;
  final String diagnosis;
  final List<MedicineDraft> medicines;
  final String advice;
  final String? followUpDate; // "YYYY-MM-DD"

  const PrescriptionDraft({
    this.vitals = const {},
    this.allergies = '',
    this.complaints = '',
    this.diagnosis = '',
    this.medicines = const [],
    this.advice = '',
    this.followUpDate,
  });

  static const vitalKeys = ['bloodPressure', 'pulse', 'temperature', 'weight'];

  factory PrescriptionDraft.fromJson(Map<String, dynamic> json) {
    final vitals = json['vitals'] as Map<String, dynamic>? ?? {};
    String text(Object? v) => v?.toString() ?? '';
    final followUp = text(json['followUpDate']);
    return PrescriptionDraft(
      vitals: {for (final k in vitalKeys) k: text(vitals[k])},
      allergies: text(json['allergies']),
      complaints: text(json['complaints']),
      diagnosis: text(json['diagnosis']),
      medicines: (json['medicines'] as List<dynamic>? ?? [])
          .map((m) => MedicineDraft.fromJson(m as Map<String, dynamic>))
          .toList(),
      advice: text(json['advice']),
      followUpDate: followUp.isEmpty ? null : followUp,
    );
  }

  Map<String, dynamic> toJson() => {
        'vitals': vitals,
        'allergies': allergies,
        'complaints': complaints,
        'diagnosis': diagnosis,
        // Empty rows left in the form are dropped (the server ignores them too).
        'medicines': [for (final m in medicines) if (m.name.trim().isNotEmpty) m.toJson()],
        'advice': advice,
        'followUpDate': followUpDate ?? '',
      };
}

class MedicineDraft {
  final String name;
  final String dosage;
  final String frequency;
  final String duration;
  final String instructions;

  const MedicineDraft({
    this.name = '',
    this.dosage = '',
    this.frequency = '',
    this.duration = '',
    this.instructions = '',
  });

  factory MedicineDraft.fromJson(Map<String, dynamic> json) => MedicineDraft(
        name: json['name']?.toString() ?? '',
        dosage: json['dosage']?.toString() ?? '',
        frequency: json['frequency']?.toString() ?? '',
        duration: json['duration']?.toString() ?? '',
        instructions: json['instructions']?.toString() ?? '',
      );

  Map<String, dynamic> toJson() => {
        'name': name.trim(),
        'dosage': dosage.trim(),
        'frequency': frequency.trim(),
        'duration': duration.trim(),
        'instructions': instructions.trim(),
      };
}

/// The visit being treated (from GET /prescription/appointment/:id).
class VisitInfo {
  final String appointmentId;
  final String patientName;
  final String gender;
  final String? dob; // "YYYY-MM-DD"
  final String date;
  final String time;
  final String status;

  const VisitInfo({
    required this.appointmentId,
    required this.patientName,
    this.gender = '',
    this.dob,
    required this.date,
    this.time = '',
    required this.status,
  });

  factory VisitInfo.fromJson(Map<String, dynamic> json) {
    final dob = json['dob']?.toString();
    return VisitInfo(
      appointmentId: json['_id'] as String? ?? '',
      patientName: '${json['firstName'] ?? ''} ${json['lastName'] ?? ''}'.trim(),
      gender: json['gender'] as String? ?? '',
      dob: dob == null || dob.length < 10 ? null : dob.substring(0, 10),
      date: json['appointment_date']?.toString() ?? '',
      time: json['appointment_time'] as String? ?? '',
      status: json['status'] as String? ?? '',
    );
  }

  /// Age in whole years on the visit day.
  int? get age {
    if (dob == null || date.length < 10) return null;
    final born = DateTime.parse(dob!);
    final on = DateTime.parse(date.substring(0, 10));
    var years = on.year - born.year;
    if (on.month < born.month || (on.month == born.month && on.day < born.day)) years--;
    return years < 0 ? null : years;
  }
}

/// One earlier visit of the same patient, with its prescription if any.
class HistoryVisit {
  final String date;
  final String status;
  final String department;
  final String doctor;
  final Map<String, dynamic>? prescriptionJson;

  const HistoryVisit({
    required this.date,
    required this.status,
    required this.department,
    required this.doctor,
    this.prescriptionJson,
  });

  factory HistoryVisit.fromJson(Map<String, dynamic> json) => HistoryVisit(
        date: json['date']?.toString() ?? '',
        status: json['status'] as String? ?? '',
        department: json['department'] as String? ?? '',
        doctor: json['doctor'] as String? ?? '',
        prescriptionJson: json['prescription'] as Map<String, dynamic>?,
      );

  /// For showing it (readable labels).
  PrescriptionModel? get prescription =>
      prescriptionJson == null ? null : PrescriptionModel.fromJson(prescriptionJson!);

  /// For copying it into today's form (raw values).
  PrescriptionDraft? get draft =>
      prescriptionJson == null ? null : PrescriptionDraft.fromJson(prescriptionJson!);
}

/// Everything the consultation screen needs, loaded together.
class Consultation {
  final VisitInfo visit;
  final PrescriptionDraft? existing; // already written (editing), or null
  final List<HistoryVisit> history; // newest first
  final String knownAllergies; // latest recorded, carried forward

  const Consultation({
    required this.visit,
    this.existing,
    this.history = const [],
    this.knownAllergies = '',
  });

  /// The most recent earlier visit that has a prescription ("copy last").
  HistoryVisit? get lastWithPrescription =>
      history.where((v) => v.prescriptionJson != null).firstOrNull;
}
