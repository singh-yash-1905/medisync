import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:medisync/core/repository/appointment_repo/appointment_repository.dart';
import 'package:medisync/core/repository/doctor_repo/doctor_repository.dart';
import 'package:medisync/features/auth/data/user_model.dart';
import 'package:medisync/features/booking/presentation/bloc/booking_bloc.dart';
import 'package:medisync/features/booking/presentation/bloc/booking_event.dart';
import 'package:medisync/features/booking/presentation/bloc/booking_state.dart';

import 'helpers/fake_api.dart';

// Works every day, so the "next open day" is always today.
Map<String, Object> _doctor(String id, String first, String department) => {
      '_id': id,
      'firstName': first,
      'lastName': 'Test',
      'doctorDepartment': department,
      'schedule': {'workingDays': [0, 1, 2, 3, 4, 5, 6], 'unavailableDates': []},
    };

final _doctors = {
  'success': true,
  'doctors': [_doctor('d1', 'Rohan', 'Cardiology'), _doctor('d2', 'Meera', 'Cardiology')],
};

final _slots = {
  'success': true,
  'working': true,
  'slots': [
    {'time': '10:00', 'available': true},
    {'time': '10:30', 'available': false},
  ],
};

const _patient = UserModel(
  id: 'p1',
  firstName: 'Priya',
  lastName: 'Sharma',
  email: 'priya@example.com',
  phone: '9876543210',
  role: 'Patient',
  nic: '123412341234',
  dob: '2000-02-02',
  gender: 'Female',
);

BookingBloc _bloc(FakeApi api) =>
    BookingBloc(DoctorRepository(api.client), AppointmentRepository(api.client));

/// Waits until the bloc reaches a state that passes [test].
Future<BookingState> _until(BookingBloc bloc, bool Function(BookingState) test) =>
    test(bloc.state) ? Future.value(bloc.state) : bloc.stream.firstWhere(test);

void main() {
  test('opening from a doctor preselects them, picks a day and loads its slots', () async {
    final api = FakeApi({'GET /user/doctors': (200, _doctors), 'GET /appointment/slots': (200, _slots)});
    final bloc = _bloc(api)..add(const BookingStarted(doctorId: 'd2'));

    final state = await _until(bloc, (s) => s.slotsStatus == LoadStatus.loaded);

    expect(state.doctor?.firstName, 'Meera');
    expect(state.department, 'Cardiology');
    expect(state.date, isNotNull);
    expect(state.slotDay?.slots.map((s) => s.time), ['10:00', '10:30']);
    final slotsCall = api.calls.last.url;
    expect(slotsCall.queryParameters, {'doctorId': 'd2', 'date': state.date});
  });

  test('changing department clears the doctor and the slots', () async {
    final api = FakeApi({'GET /user/doctors': (200, _doctors), 'GET /appointment/slots': (200, _slots)});
    final bloc = _bloc(api)..add(const BookingStarted(doctorId: 'd1'));
    await _until(bloc, (s) => s.slotsStatus == LoadStatus.loaded);

    bloc.add(const BookingDepartmentSelected('ENT'));
    final state = await _until(bloc, (s) => s.department == 'ENT');

    expect(state.doctor, isNull);
    expect(state.slotDay, isNull);
    expect(state.canSubmit, isFalse);
  });

  test('a slow answer for an old day is ignored', () async {
    // The server answers the first day SLOWLY (08:00 slots) and the second
    // day at once (10:00 slots), so the old answer arrives last.
    final api = FakeApi({
      'GET /user/doctors': (200, _doctors),
      'GET /appointment/slots': (http.Request request) async {
        if (request.url.queryParameters['date'] == '2099-01-01') {
          await Future<void>.delayed(const Duration(milliseconds: 200));
          return (200, {'working': true, 'slots': [{'time': '08:00', 'available': true}]});
        }
        return (200, _slots);
      },
    });
    final bloc = _bloc(api)..add(const BookingStarted(doctorId: 'd1'));
    await _until(bloc, (s) => s.slotsStatus == LoadStatus.loaded);

    bloc
      ..add(const BookingDateSelected('2099-01-01'))
      ..add(const BookingDateSelected('2099-01-02'));
    final state = await _until(bloc, (s) => s.date == '2099-01-02' && s.slotsStatus == LoadStatus.loaded);

    // Give the slow, outdated answer time to arrive...
    await Future<void>.delayed(const Duration(milliseconds: 300));

    // ...it must not replace the slots of the day the user actually chose.
    expect(bloc.state.date, '2099-01-02');
    expect(bloc.state.slotDay?.slots.map((s) => s.time), ['10:00', '10:30']);
    expect(state.slotDay?.slots.first.time, '10:00');
  });

  test('submitting sends the patient and visit details and succeeds', () async {
    final api = FakeApi({
      'GET /user/doctors': (200, _doctors),
      'GET /appointment/slots': (200, _slots),
      'POST /appointment/post': (200, {'success': true, 'message': 'Appointment requested!'}),
    });
    final bloc = _bloc(api)..add(const BookingStarted(doctorId: 'd1'));
    await _until(bloc, (s) => s.slotsStatus == LoadStatus.loaded);

    bloc
      ..add(const BookingTimeSelected('10:00'))
      ..add(const BookingSubmitted(patient: _patient, address: '21 FC Road, Pune', hasVisited: true));
    final state = await _until(bloc, (s) => s.submitStatus == SubmitStatus.success);

    expect(state.message, 'Appointment requested!');
    final body = jsonDecode(api.calls.last.body) as Map<String, dynamic>;
    expect(body['doctorId'], 'd1');
    expect(body['appointment_time'], '10:00');
    expect(body['nic'], '123412341234');
    expect(body['dob'], '2000-02-02');
    expect(body['address'], '21 FC Road, Pune');
  });

  test('slot taken meanwhile (409): shows the error, clears the time, reloads slots', () async {
    final api = FakeApi({
      'GET /user/doctors': (200, _doctors),
      'GET /appointment/slots': (200, _slots),
      'POST /appointment/post': (409, {'success': false, 'message': 'Sorry, that slot was just taken.'}),
    });
    final bloc = _bloc(api)..add(const BookingStarted(doctorId: 'd1'));
    await _until(bloc, (s) => s.slotsStatus == LoadStatus.loaded);
    final slotCallsBefore = api.calls.where((c) => c.url.path.endsWith('/slots')).length;

    bloc
      ..add(const BookingTimeSelected('10:00'))
      ..add(const BookingSubmitted(patient: _patient, address: 'x', hasVisited: false));
    await _until(bloc, (s) => s.submitStatus == SubmitStatus.failure);
    final state = await _until(bloc, (s) => s.slotsStatus == LoadStatus.loaded && s.time == null);

    expect(state.message, 'Sorry, that slot was just taken.');
    expect(api.calls.where((c) => c.url.path.endsWith('/slots')).length, slotCallsBefore + 1);
  });
}
