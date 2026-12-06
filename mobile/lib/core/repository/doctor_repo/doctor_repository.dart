import '../../../features/doctors/data/doctor_model.dart';
import '../../network/api_client.dart';

class DoctorRepository {
  DoctorRepository(this._api);

  final ApiClient _api;

  Future<List<DoctorModel>> getDoctors() async {
    final data = await _api.get('/user/doctors');
    return (data['doctors'] as List<dynamic>? ?? [])
        .map((json) => DoctorModel.fromJson(json as Map<String, dynamic>))
        .toList();
  }
}
