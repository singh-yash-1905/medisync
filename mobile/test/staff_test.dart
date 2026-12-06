import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:medisync/core/repository/analytics_repo/analytics_repository.dart';
import 'package:medisync/core/repository/appointment_repo/appointment_repository.dart';
import 'package:medisync/core/repository/doctor_repo/doctor_repository.dart';
import 'package:medisync/core/repository/message_repo/message_repository.dart';
import 'package:medisync/core/utils/dates.dart';
import 'package:medisync/features/analytics/presentation/cubit/analytics_cubit.dart';
import 'package:medisync/features/auth/data/user_model.dart';
import 'package:medisync/features/booking/presentation/bloc/booking_bloc.dart';
import 'package:medisync/features/booking/presentation/bloc/booking_event.dart';
import 'package:medisync/features/booking/presentation/bloc/booking_state.dart';
import 'package:medisync/features/front_desk/data/front_desk_models.dart';
import 'package:medisync/features/front_desk/presentation/bloc/front_desk_bloc.dart';
import 'package:medisync/features/front_desk/presentation/bloc/front_desk_event.dart';
import 'package:medisync/features/front_desk/presentation/bloc/front_desk_state.dart';
import 'package:medisync/features/front_desk/presentation/cubit/messages_cubit.dart';

import 'helpers/fake_api.dart';

Map<String, Object> _appt(String id, String status) => {
      '_id': id,
      'firstName': 'Pat',
      'lastName': id.toUpperCase(),
      'appointment_date': '2026-12-07',
      'appointment_time': '10:00',
      'department': 'ENT',
      'doctor': {'firstName': 'Lakshmi', 'lastName': 'Rao'},
      'status': status,
      'patientId': 'p-$id',
      'bookedBy': id == 'a' ? 'p-a' : 'staff-1', // a: booked online, others: front desk
    };

Map<String, Object> _page(List<Map<String, Object>> rows, {int page = 1, int pages = 1}) => {
      'success': true,
      'appointments': rows,
      'page': page,
      'pages': pages,
      'total': rows.length,
      'stats': {'total': 5, 'Pending': 2, 'Accepted': 1, 'today': 3},
    };

Future<FrontDeskState> _until(FrontDeskBloc bloc, bool Function(FrontDeskState) test) =>
    test(bloc.state) ? Future.value(bloc.state) : bloc.stream.firstWhere(test);

void main() {
  group('FrontDeskBloc', () {
    test('loads the first page with clinic-wide counts', () async {
      final api = FakeApi({'GET /appointment/getall': (200, _page([_appt('a', 'Pending'), _appt('b', 'Accepted')]))});
      final bloc = FrontDeskBloc(AppointmentRepository(api.client))..add(const DeskRequested());
      final state = await _until(bloc, (s) => s.status == LoadStatus.loaded);

      expect(state.appointments.map((a) => a.patientName), ['Pat A', 'Pat B']);
      expect(state.appointments.first.bookedOnline, isTrue);
      expect(state.appointments.last.bookedOnline, isFalse);
      expect(state.stats['Pending'], 2);
      expect(api.calls.single.url.queryParameters, {'page': '1', 'limit': '20'});
    });

    test('a filter is sent to the server', () async {
      final api = FakeApi({'GET /appointment/getall': (200, _page([_appt('a', 'Pending')]))});
      final bloc = FrontDeskBloc(AppointmentRepository(api.client))..add(const DeskRequested());
      await _until(bloc, (s) => s.status == LoadStatus.loaded);

      bloc.add(const DeskFilterChanged('Pending'));
      await _until(bloc, (s) => s.filter == 'Pending' && api.calls.length == 2);
      await Future<void>.delayed(Duration.zero);

      expect(api.calls.last.url.queryParameters['status'], 'Pending');
    });

    test('an older search answer never replaces a newer one', () async {
      final api = FakeApi({
        'GET /appointment/getall': (http.Request r) async {
          final q = r.url.queryParameters['search'];
          if (q == 'ra') await Future<void>.delayed(const Duration(milliseconds: 150)); // slow, outdated
          return (200, _page([_appt(q == 'rao' ? 'r' : 'x', 'Pending')]));
        },
      });
      final bloc = FrontDeskBloc(AppointmentRepository(api.client))..add(const DeskRequested());
      await _until(bloc, (s) => s.status == LoadStatus.loaded);

      bloc
        ..add(const DeskSearchChanged('ra'))
        ..add(const DeskSearchChanged('rao'));
      await _until(bloc, (s) => s.search == 'rao' && s.appointments.first.id == 'r');
      await Future<void>.delayed(const Duration(milliseconds: 250));

      expect(bloc.state.appointments.single.id, 'r');
    });

    test('scrolling to the end appends the next page', () async {
      final api = FakeApi({
        'GET /appointment/getall': (http.Request r) => r.url.queryParameters['page'] == '2'
            ? (200, _page([_appt('c', 'Pending')], page: 2, pages: 2))
            : (200, _page([_appt('a', 'Pending'), _appt('b', 'Pending')], pages: 2)),
      });
      final bloc = FrontDeskBloc(AppointmentRepository(api.client))..add(const DeskRequested());
      await _until(bloc, (s) => s.status == LoadStatus.loaded);
      expect(bloc.state.hasMore, isTrue);

      bloc
        ..add(const DeskNextPageRequested())
        ..add(const DeskNextPageRequested()); // a second scroll event while loading is ignored
      final state = await _until(bloc, (s) => s.page == 2 && !s.loadingMore);

      expect(state.appointments.map((a) => a.id), ['a', 'b', 'c']);
      expect(state.hasMore, isFalse);
      expect(api.calls.where((c) => c.url.queryParameters['page'] == '2'), hasLength(1));
    });

    test('changing a status updates the row and the counts', () async {
      final api = FakeApi({
        'GET /appointment/getall': (200, _page([_appt('a', 'Pending')])),
        'PUT /appointment/update/a': (200, {'success': true}),
      });
      final bloc = FrontDeskBloc(AppointmentRepository(api.client))..add(const DeskRequested());
      await _until(bloc, (s) => s.status == LoadStatus.loaded);

      bloc.add(const DeskStatusChanged('a', 'Accepted', 'Pat A'));
      final state = await _until(bloc, (s) => s.message != null);

      expect(state.appointments.single.status, 'Accepted');
      expect(state.stats['Pending'], 1);
      expect(state.stats['Accepted'], 2);
      expect(state.message, 'Pat A: confirmed');
    });
  });

  test('walk-in booking goes to the staff endpoint with the typed details', () async {
    final api = FakeApi({
      'GET /user/doctors': (200, {
        'doctors': [
          {'_id': 'd1', 'firstName': 'Lakshmi', 'lastName': 'Rao', 'doctorDepartment': 'ENT',
           'schedule': {'workingDays': [0, 1, 2, 3, 4, 5, 6]}},
        ],
      }),
      'GET /appointment/slots': (200, {'working': true, 'slots': [{'time': '11:00', 'available': true}]}),
      'POST /appointment/staff/post': (201, {'success': true, 'message': 'Appointment booked for walk-in patient'}),
    });
    final bloc = BookingBloc(DoctorRepository(api.client), AppointmentRepository(api.client), byStaff: true)
      ..add(const BookingStarted(doctorId: 'd1'));
    await bloc.stream.firstWhere((s) => s.slotsStatus == LoadStatus.loaded);

    bloc
      ..add(const BookingTimeSelected('11:00'))
      ..add(const BookingSubmitted(
        patient: UserModel(
          id: '', firstName: 'Walk', lastName: 'Inn', email: 'walk@example.com', phone: '9000000001',
          role: 'Patient', nic: '111122223333', dob: '1990-01-01', gender: 'Male',
        ),
        address: 'MG Road',
        hasVisited: false,
      ));
    final state = await bloc.stream.firstWhere((s) => s.submitStatus == SubmitStatus.success);

    expect(state.message, 'Appointment booked for walk-in patient');
    expect(api.calls.last.url.path, endsWith('/appointment/staff/post'));
    expect((jsonDecode(api.calls.last.body) as Map)['firstName'], 'Walk');
  });

  test('messages: newest first, with the date read from the id', () async {
    // 0x6754d200 seconds = 2024-12-07 22:51 UTC; 0x6754d300 is ~4 minutes later.
    final api = FakeApi({
      'GET /message/getall': (200, {
        'messages': [
          {'_id': '6754d2000000000000000000', 'firstName': 'Old', 'lastName': 'One', 'message': 'first'},
          {'_id': '6754d3000000000000000000', 'firstName': 'New', 'lastName': 'One', 'message': 'second'},
        ],
      }),
    });
    final cubit = MessagesCubit(MessageRepository(api.client));
    await cubit.load();
    final messages = (cubit.state as MessagesLoaded).messages;

    expect(messages.map((m) => m.name), ['New One', 'Old One']);
    expect(messages.last.sentAt, DateTime.fromMillisecondsSinceEpoch(0x6754d200 * 1000));
    expect(ContactMessage.createdAtFromObjectId('not-an-id'), isNull);
  });

  test('analytics: a failing activity feed still shows the numbers', () async {
    final api = FakeApi({
      'GET /analytics/overview': (200, {
        'range': {'days': 7},
        'kpis': {'appointments': 12, 'previousAppointments': 10, 'noShowRate': 8.3},
        'trend': [{'date': '2026-12-06', 'total': 3, 'completed': 2}],
        'byStatus': [{'status': 'Completed', 'count': 7}],
        'byDepartment': [], 'bySource': [], 'doctors': [],
      }),
      'GET /analytics/activity': (500, {'message': 'Audit log unavailable'}),
    });
    final cubit = AnalyticsCubit(AnalyticsRepository(api.client));
    await cubit.load(7);
    final state = cubit.state as AnalyticsLoaded;

    expect(state.days, 7);
    expect(state.overview.kpis.appointments, 12);
    expect(state.overview.kpis.appointmentsChange, closeTo(20, 0.001));
    expect(state.activity, isEmpty);
    expect(api.calls.any((c) => c.url.queryParameters['days'] == '7'), isTrue);
  });

  test('"time ago" labels', () {
    final now = DateTime(2026, 12, 6, 12);
    expect(Dates.ago(now.subtract(const Duration(seconds: 20)), now: now), 'just now');
    expect(Dates.ago(now.subtract(const Duration(minutes: 5)), now: now), '5 min ago');
    expect(Dates.ago(now.subtract(const Duration(hours: 3)), now: now), '3 h ago');
    expect(Dates.ago(now.subtract(const Duration(days: 1, hours: 2)), now: now), 'yesterday');
    expect(Dates.ago(DateTime(2026, 11, 2), now: now), '2 Nov');
  });
}
