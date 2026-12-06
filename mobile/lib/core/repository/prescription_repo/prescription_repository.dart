import '../../../features/consultation/data/consultation_models.dart';
import '../../../features/prescriptions/data/prescription_model.dart';
import '../../network/api_client.dart';

class PrescriptionRepository {
  PrescriptionRepository(this._api);

  final ApiClient _api;

  /// Patient: the prescription written for one of their own visits.
  Future<PrescriptionModel> getForAppointment(String appointmentId) async {
    final data = await _api.get('/prescription/patient/appointment/$appointmentId');
    return PrescriptionModel.fromJson(data['prescription'] as Map<String, dynamic>);
  }

  /// Doctor: the visit, any prescription already written, and the patient's
  /// earlier visits. The two requests run at the same time (Future.wait).
  Future<Consultation> getConsultation(String appointmentId) async {
    final [visitData, historyData] = await Future.wait([
      _api.get('/prescription/appointment/$appointmentId'),
      _api.get('/prescription/history/$appointmentId'),
    ]);
    final existing = visitData['prescription'] as Map<String, dynamic>?;
    return Consultation(
      visit: VisitInfo.fromJson(visitData['appointment'] as Map<String, dynamic>),
      existing: existing == null ? null : PrescriptionDraft.fromJson(existing),
      history: (historyData['history'] as List<dynamic>? ?? [])
          .map((v) => HistoryVisit.fromJson(v as Map<String, dynamic>))
          .toList(),
      knownAllergies: historyData['allergies'] as String? ?? '',
    );
  }

  /// Doctor: save (create or update). The server also marks the visit Completed.
  Future<String> save(String appointmentId, PrescriptionDraft draft) async {
    final data = await _api.put('/prescription/appointment/$appointmentId', draft.toJson());
    return data['message'] as String? ?? 'Prescription saved';
  }
}
