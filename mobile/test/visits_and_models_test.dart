import 'package:flutter_test/flutter_test.dart';
import 'package:medisync/core/repository/appointment_repo/appointment_repository.dart';
import 'package:medisync/core/utils/dates.dart';
import 'package:medisync/features/appointments/data/appointment_model.dart';
import 'package:medisync/features/appointments/presentation/bloc/visits_bloc.dart';
import 'package:medisync/features/appointments/presentation/bloc/visits_event.dart';
import 'package:medisync/features/appointments/presentation/bloc/visits_state.dart';
import 'package:medisync/features/doctors/data/doctor_model.dart';
import 'package:medisync/features/prescriptions/data/prescription_model.dart';

import 'helpers/fake_api.dart';

Map<String, Object> _appt(String id, String date, String status, {bool rx = false}) => {
      '_id': id,
      'appointment_date': date,
      'appointment_time': '10:00',
      'department': 'Cardiology',
      'doctor': {'firstName': 'Rohan', 'lastName': 'Mehta'},
      'status': status,
      'hasPrescription': rx,
    };

void main() {
  group('VisitsBloc', () {
    test('splits visits into upcoming (soonest first) and past (latest first)', () async {
      final api = FakeApi({
        'GET /appointment/patient/me': (200, {
          'success': true,
          'appointments': [
            _appt('a', '2099-05-02', 'Accepted'),
            _appt('b', '2099-05-01', 'Pending'),
            _appt('c', '2020-01-01', 'Completed', rx: true),
            _appt('d', '2099-06-01', 'Cancelled'), // future but cancelled = past
          ],
        }),
      });
      final bloc = VisitsBloc(AppointmentRepository(api.client))..add(const VisitsRequested());
      final state = await bloc.stream.firstWhere((s) => s is VisitsLoaded) as VisitsLoaded;

      expect(state.upcoming.map((a) => a.id), ['b', 'a']);
      expect(state.past.map((a) => a.id), ['d', 'c']);
      expect(state.past.last.hasPrescription, isTrue);
    });

    test('cancelling marks the visit Cancelled and leaves a message', () async {
      final api = FakeApi({
        'GET /appointment/patient/me': (200, {'success': true, 'appointments': [_appt('a', '2099-05-02', 'Pending')]}),
        'PUT /appointment/patient/cancel/a': (200, {'success': true}),
      });
      final bloc = VisitsBloc(AppointmentRepository(api.client))..add(const VisitsRequested());
      await bloc.stream.firstWhere((s) => s is VisitsLoaded);

      bloc.add(const VisitCancelRequested('a'));
      final state = await bloc.stream
          .firstWhere((s) => s is VisitsLoaded && s.message != null) as VisitsLoaded;

      expect(state.appointments.single.status, 'Cancelled');
      expect(state.upcoming, isEmpty);
      expect(state.message, 'Appointment cancelled');
    });

    test("a failed cancel keeps the visit and shows the server's reason", () async {
      final api = FakeApi({
        'GET /appointment/patient/me': (200, {'success': true, 'appointments': [_appt('a', '2099-05-02', 'Pending')]}),
        'PUT /appointment/patient/cancel/a': (400, {'message': 'This appointment is already completed'}),
      });
      final bloc = VisitsBloc(AppointmentRepository(api.client))..add(const VisitsRequested());
      await bloc.stream.firstWhere((s) => s is VisitsLoaded);

      bloc.add(const VisitCancelRequested('a'));
      final state = await bloc.stream
          .firstWhere((s) => s is VisitsLoaded && s.message != null) as VisitsLoaded;

      expect(state.appointments.single.status, 'Pending');
      expect(state.message, 'This appointment is already completed');
    });
  });

  group('models', () {
    test('a doctor is off on non-working weekdays and leave days', () {
      const doctor = DoctorModel(
        id: 'd',
        firstName: 'A',
        lastName: 'B',
        department: 'ENT',
        workingDays: [1, 2, 3, 4, 5], // Mon-Fri
        unavailableDates: ['2026-12-09'],
      );
      expect(doctor.isOffOn('2026-12-06'), isTrue); // Sunday
      expect(doctor.isOffOn('2026-12-07'), isFalse); // Monday
      expect(doctor.isOffOn('2026-12-09'), isTrue); // Wednesday, on leave
    });

    test('working days read as short ranges', () {
      DoctorModel withDays(List<int> days) =>
          DoctorModel(id: 'd', firstName: 'A', lastName: 'B', department: 'ENT', workingDays: days);
      expect(withDays([1, 2, 3, 4, 5, 6]).workingDaysLabel, 'Mon–Sat');
      expect(withDays([0, 1, 2, 3, 4, 5, 6]).workingDaysLabel, 'Every day');
      expect(withDays([1, 3, 5]).workingDaysLabel, 'Mon, Wed, Fri');
      expect(withDays([1, 2, 4, 5, 6]).workingDaysLabel, 'Mon, Tue, Thu–Sat');
    });

    test('prescription doctor names get the Dr. title once', () {
      PrescriptionModel withDoctor(String name) =>
          PrescriptionModel.fromJson({'doctor': {'name': name}, 'diagnosis': 'x'});
      expect(withDoctor('Rohan Mehta').doctorName, 'Dr. Rohan Mehta');
      expect(withDoctor('Dr. Rohan Mehta').doctorName, 'Dr. Rohan Mehta');
      expect(withDoctor('Drishti Rao').doctorName, 'Dr. Drishti Rao'); // a name, not a title
    });

    test('past dates are never upcoming, even if still Pending', () {
      final old = AppointmentModel.fromJson(_appt('x', '2020-01-01', 'Pending'));
      expect(old.isUpcoming, isFalse);
      expect(old.canCancel, isFalse);
    });

    test('medicine frequency 1-0-1 reads as Morning, Night', () {
      const m = MedicineModel(name: 'Paracetamol', frequency: '1-0-1');
      expect(m.frequencyLabel, 'Morning, Night');
      expect(const MedicineModel(name: 'x', frequency: 'SOS').frequencyLabel, 'SOS');
    });

    test('time and date formatting', () {
      expect(Dates.time('14:30'), '2:30 PM');
      expect(Dates.time('00:15'), '12:15 AM');
      expect(Dates.long('2026-12-07'), 'Mon, 7 Dec 2026');
    });
  });
}
