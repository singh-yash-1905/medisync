/// A prescription, as written by the doctor (GET /prescription/patient/appointment/:id).
class PrescriptionModel {
  final String patientName;
  final String doctorName;
  final String department;
  final String? registrationNumber; // NMC registration, printed on every prescription
  final String? qualifications; // "MBBS, MD (Medicine)"
  final String visitDate; // "YYYY-MM-DD"
  final Map<String, String> vitals; // only the ones the doctor filled in
  final String? allergies;
  final String? complaints;
  final String diagnosis;
  final List<MedicineModel> medicines;
  final String? advice;
  final String? followUpDate;

  const PrescriptionModel({
    required this.patientName,
    required this.doctorName,
    required this.department,
    this.registrationNumber,
    this.qualifications,
    required this.visitDate,
    this.vitals = const {},
    this.allergies,
    this.complaints,
    required this.diagnosis,
    this.medicines = const [],
    this.advice,
    this.followUpDate,
  });

  factory PrescriptionModel.fromJson(Map<String, dynamic> json) {
    final patient = json['patient'] as Map<String, dynamic>? ?? {};
    final doctor = json['doctor'] as Map<String, dynamic>? ?? {};
    final rawVitals = json['vitals'] as Map<String, dynamic>? ?? {};
    const vitalLabels = {
      'bloodPressure': 'BP',
      'pulse': 'Pulse',
      'temperature': 'Temp',
      'weight': 'Weight',
    };
    return PrescriptionModel(
      patientName: patient['name'] as String? ?? '',
      doctorName: _withTitle(doctor['name'] as String? ?? ''),
      department: doctor['department'] as String? ?? '',
      registrationNumber: _text(doctor['registrationNumber']),
      qualifications: _text(doctor['qualifications']),
      visitDate: json['visitDate'] as String? ?? '',
      vitals: {
        for (final entry in vitalLabels.entries)
          if (_text(rawVitals[entry.key]) != null) entry.value: _text(rawVitals[entry.key])!,
      },
      allergies: _text(json['allergies']),
      complaints: _text(json['complaints']),
      diagnosis: json['diagnosis'] as String? ?? '',
      medicines: (json['medicines'] as List<dynamic>? ?? [])
          .map((m) => MedicineModel.fromJson(m as Map<String, dynamic>))
          .toList(),
      advice: _text(json['advice']),
      followUpDate: _text(json['followUpDate']),
    );
  }

  /// "Rohan Mehta" -> "Dr. Rohan Mehta" (leaves an existing "Dr." alone).
  static String _withTitle(String name) =>
      name.isEmpty || RegExp(r'^dr\.?\s', caseSensitive: false).hasMatch(name) ? name : 'Dr. $name';

  /// Empty strings from the API become null, so the screen can just check `!= null`.
  static String? _text(Object? value) {
    final s = value?.toString().trim() ?? '';
    return s.isEmpty ? null : s;
  }
}

class MedicineModel {
  final String name;
  final String? dosage; // "500 mg"
  final String? frequency; // "1-0-1" = morning-afternoon-night
  final String? duration; // "5 days"
  final String? instructions; // "After food"

  const MedicineModel({
    required this.name,
    this.dosage,
    this.frequency,
    this.duration,
    this.instructions,
  });

  factory MedicineModel.fromJson(Map<String, dynamic> json) => MedicineModel(
        name: json['name'] as String? ?? '',
        dosage: PrescriptionModel._text(json['dosage']),
        frequency: PrescriptionModel._text(json['frequency']),
        duration: PrescriptionModel._text(json['duration']),
        instructions: PrescriptionModel._text(json['instructions']),
      );

  /// "1-0-1" -> "Morning, Night". Anything else is shown as written.
  String? get frequencyLabel {
    final f = frequency;
    if (f == null) return null;
    final parts = f.split('-');
    if (parts.length != 3 || parts.any((p) => int.tryParse(p) == null)) return f;
    const times = ['Morning', 'Afternoon', 'Night'];
    final taken = [
      for (var i = 0; i < 3; i++)
        if (int.parse(parts[i]) > 0) int.parse(parts[i]) > 1 ? '${times[i]} ×${parts[i]}' : times[i],
    ];
    return taken.isEmpty ? f : taken.join(', ');
  }
}
