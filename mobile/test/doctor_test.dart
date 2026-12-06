import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:medisync/core/repository/appointment_repo/appointment_repository.dart';
import 'package:medisync/core/repository/prescription_repo/prescription_repository.dart';
import 'package:medisync/features/consultation/data/consultation_models.dart';
import 'package:medisync/features/consultation/presentation/cubit/consultation_cubit.dart';
import 'package:medisync/features/doctor_day/data/doctor_day_model.dart';
import 'package:medisync/features/doctor_day/presentation/bloc/doctor_day_bloc.dart';
import 'package:medisync/features/doctor_day/presentation/bloc/doctor_day_event.dart';
import 'package:medisync/features/doctor_day/presentation/bloc/doctor_day_state.dart';

import 'helpers/fake_api.dart';

Map<String, Object?> _patient(String id, String time, String status, {String allergies = ''}) => {
      '_id': id,
      'firstName': 'Pat',
      'lastName': id.toUpperCase(),
      'appointment_time': time,
      'status': status,
      'age': 34,
      'gender': 'Female',
      'previousVisits': 2,
      'lastVisit': {'date': '2026-11-16', 'diagnosis': 'Hypertension'},
      'allergies': allergies,
    };

Map<String, Object> _day(String date) => {
      'success': true,
      'date': date,
      'isToday': false,
      'stats': {'total': 2, 'seen': 0, 'waiting': 1, 'toConfirm': 1},
      'patients': [_patient('a', '10:00', 'Accepted', allergies: 'Penicillin'), _patient('b', '10:30', 'Pending')],
      'followUps': [],
    };

void main() {
  group('DoctorDayBloc', () {
    test('loads the day, and finds the next patient', () async {
      final api = FakeApi({'GET /appointment/doctor/today': (200, _day('2026-12-07'))});
      final bloc = DoctorDayBloc(AppointmentRepository(api.client))..add(const DoctorDayRequested());
      final state = await bloc.stream.firstWhere((s) => s is DoctorDayLoaded) as DoctorDayLoaded;

      expect(state.day.patients, hasLength(2));
      expect(state.day.nextPatient?.id, 'a');
      expect(state.day.patients.first.allergies, 'Penicillin');
      expect(state.day.patients.last.allergies, isNull); // "" from the API means none
    });

    test('confirming a patient updates their status and the counts', () async {
      final api = FakeApi({
        'GET /appointment/doctor/today': (200, _day('2026-12-07')),
        'PUT /appointment/update/b': (200, {'success': true}),
      });
      final bloc = DoctorDayBloc(AppointmentRepository(api.client))..add(const DoctorDayRequested());
      await bloc.stream.firstWhere((s) => s is DoctorDayLoaded);

      bloc.add(const PatientStatusChanged('b', 'Accepted', 'Pat B'));
      final state = await bloc.stream
          .firstWhere((s) => s is DoctorDayLoaded && s.message != null) as DoctorDayLoaded;

      expect(jsonDecode(api.calls.last.body), {'status': 'Accepted'});
      expect(state.day.patients.last.status, 'Accepted');
      expect(state.day.stats.waiting, 2);
      expect(state.day.stats.toConfirm, 0);
      expect(state.message, 'Pat B confirmed');
    });

    test('two quick "next day" taps land on the day after tomorrow, never an older day', () async {
      final api = FakeApi({
        'GET /appointment/doctor/today': (http.Request r) async {
          final date = r.url.queryParameters['date'] ?? '2026-12-07';
          // The first "next" answers slowly, so it arrives after the second.
          if (date == '2026-12-08') await Future<void>.delayed(const Duration(milliseconds: 150));
          return (200, _day(date));
        },
      });
      final bloc = DoctorDayBloc(AppointmentRepository(api.client))..add(const DoctorDayRequested('2026-12-07'));
      await bloc.stream.firstWhere((s) => s is DoctorDayLoaded);

      bloc
        ..add(const DoctorDayShifted(1))
        ..add(const DoctorDayShifted(1));
      await bloc.stream.firstWhere((s) => s is DoctorDayLoaded && s.day.date == '2026-12-09');
      await Future<void>.delayed(const Duration(milliseconds: 250)); // let the slow answer arrive

      expect((bloc.state as DoctorDayLoaded).day.date, '2026-12-09');
      expect(bloc.currentDate, '2026-12-09');
    });
  });

  group('ConsultationCubit', () {
    final routes = {
      'GET /prescription/appointment/v1': (200, {
        'success': true,
        'appointment': {
          '_id': 'v1',
          'firstName': 'Priya',
          'lastName': 'Sharma',
          'gender': 'Female',
          'dob': '1992-03-10T00:00:00.000Z',
          'appointment_date': '2026-12-07',
          'appointment_time': '10:00',
          'status': 'Accepted',
        },
        'prescription': null,
      }),
      'GET /prescription/history/v1': (200, {
        'success': true,
        'allergies': 'Penicillin',
        'history': [
          {
            '_id': 'old',
            'date': '2026-11-16',
            'status': 'Completed',
            'department': 'Cardiology',
            'doctor': 'Rohan Mehta',
            'prescription': {
              'diagnosis': 'Hypertension, stage 1',
              'medicines': [
                {'name': 'Amlodipine', 'dosage': '5 mg', 'frequency': '1-0-0', 'duration': '30 days'},
              ],
            },
          },
        ],
      }),
    };

    test('loads the visit and history together', () async {
      final api = FakeApi({...routes});
      final cubit = ConsultationCubit(PrescriptionRepository(api.client), 'v1');
      await cubit.load();

      final data = cubit.state.data!;
      expect(cubit.state.status, ConsultationStatus.ready);
      expect(data.visit.patientName, 'Priya Sharma');
      expect(data.visit.age, 34);
      expect(data.existing, isNull);
      expect(data.knownAllergies, 'Penicillin');
      expect(data.lastWithPrescription?.draft?.medicines.single.name, 'Amlodipine');
    });

    test('saving sends the draft, without empty medicine rows', () async {
      final api = FakeApi({
        ...routes,
        'PUT /prescription/appointment/v1': (201, {'success': true, 'message': 'Prescription saved and visit marked completed'}),
      });
      final cubit = ConsultationCubit(PrescriptionRepository(api.client), 'v1');
      await cubit.load();

      await cubit.save(const PrescriptionDraft(
        diagnosis: 'Hypertension, controlled',
        medicines: [MedicineDraft(name: 'Amlodipine', dosage: '5 mg'), MedicineDraft()],
        followUpDate: '2027-01-06',
      ));

      expect(cubit.state.saveStatus, SaveStatus.saved);
      expect(cubit.state.message, 'Prescription saved and visit marked completed');
      final body = jsonDecode(api.calls.last.body) as Map<String, dynamic>;
      expect(body['diagnosis'], 'Hypertension, controlled');
      expect(body['medicines'], hasLength(1));
      expect(body['followUpDate'], '2027-01-06');
    });

    test('no diagnosis: fails without calling the server', () async {
      final api = FakeApi({...routes});
      final cubit = ConsultationCubit(PrescriptionRepository(api.client), 'v1');
      await cubit.load();
      final callsBefore = api.calls.length;

      await cubit.save(const PrescriptionDraft(diagnosis: '  '));

      expect(cubit.state.saveStatus, SaveStatus.failed);
      expect(cubit.state.message, 'Please enter a diagnosis');
      expect(api.calls.length, callsBefore);
      expect(cubit.state.status, ConsultationStatus.ready); // the loaded data is kept
    });
  });

  test('queue patient summary reads naturally', () {
    final p = QueuePatient.fromJson(_patient('a', '10:00', 'Accepted'));
    expect(p.summary, '34 yrs · Female · 2 earlier visits');
    expect(QueuePatient.fromJson({..._patient('b', '', 'Pending'), 'previousVisits': 0}).summary,
        '34 yrs · Female · First visit');
  });
}
