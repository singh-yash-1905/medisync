import '../../../features/appointments/data/appointment_model.dart';
import '../../../features/booking/data/booking_models.dart';
import '../../../features/doctor_day/data/doctor_day_model.dart';
import '../../network/api_client.dart';

class AppointmentRepository {
  AppointmentRepository(this._api);

  final ApiClient _api;

  /// A doctor's slots for one day, each marked free or taken.
  Future<SlotDay> getSlots({required String doctorId, required String date}) async {
    final data = await _api.get('/appointment/slots', query: {'doctorId': doctorId, 'date': date});
    return SlotDay.fromJson(data);
  }

  /// Books the visit; returns the server's confirmation message.
  Future<String> book(BookingRequest request) async {
    final data = await _api.post('/appointment/post', request.toJson());
    return data['message'] as String? ?? 'Appointment requested!';
  }

  Future<List<AppointmentModel>> getMyAppointments() async {
    final data = await _api.get('/appointment/patient/me');
    return (data['appointments'] as List<dynamic>? ?? [])
        .map((json) => AppointmentModel.fromJson(json as Map<String, dynamic>))
        .toList();
  }

  Future<void> cancel(String appointmentId) =>
      _api.put('/appointment/patient/cancel/$appointmentId');

  // ---- Doctor ----

  /// The doctor's queue for a day (today if no date), with patient summaries
  /// and follow-ups due.
  Future<DoctorDay> getDoctorDay({String? date}) async {
    final data = await _api.get('/appointment/doctor/today', query: date == null ? null : {'date': date});
    return DoctorDay.fromJson(data);
  }

  /// Accepted, No-show, ... (the server checks it's the doctor's own patient).
  Future<void> updateStatus(String appointmentId, String status) =>
      _api.put('/appointment/update/$appointmentId', {'status': status});
}
