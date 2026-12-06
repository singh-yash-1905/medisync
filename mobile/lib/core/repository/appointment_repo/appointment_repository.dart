import '../../../features/appointments/data/appointment_model.dart';
import '../../../features/booking/data/booking_models.dart';
import '../../../features/doctor_day/data/doctor_day_model.dart';
import '../../../features/front_desk/data/front_desk_models.dart';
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
  /// Patients book for themselves; the front desk books for walk-in patients
  /// (linked to the patient's account if one exists with that email).
  Future<String> book(BookingRequest request, {bool byStaff = false}) async {
    final data = await _api.post(byStaff ? '/appointment/staff/post' : '/appointment/post', request.toJson());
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

  // ---- Front desk / Admin ----

  /// One page of all appointments, newest first. `status` and `search`
  /// (patient, doctor, email or department) are optional filters.
  Future<AppointmentsPage> getAll({int page = 1, String? status, String? search}) async {
    final data = await _api.get('/appointment/getall', query: {
      'page': '$page',
      'limit': '20',
      'status': ?status, // '?' = only included when not null (Dart 3.8)
      if (search != null && search.trim().isNotEmpty) 'search': search.trim(),
    });
    return AppointmentsPage.fromJson(data);
  }

  /// Accepted, No-show, ... Staff may change any appointment; a doctor only
  /// their own (the server checks).
  Future<void> updateStatus(String appointmentId, String status) =>
      _api.put('/appointment/update/$appointmentId', {'status': status});
}
