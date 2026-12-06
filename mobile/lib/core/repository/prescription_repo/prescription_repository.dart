import '../../../features/prescriptions/data/prescription_model.dart';
import '../../network/api_client.dart';

class PrescriptionRepository {
  PrescriptionRepository(this._api);

  final ApiClient _api;

  /// The prescription written for one of the patient's own visits.
  Future<PrescriptionModel> getForAppointment(String appointmentId) async {
    final data = await _api.get('/prescription/patient/appointment/$appointmentId');
    return PrescriptionModel.fromJson(data['prescription'] as Map<String, dynamic>);
  }
}
