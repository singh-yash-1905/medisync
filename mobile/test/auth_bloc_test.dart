import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:medisync/core/network/api_client.dart';
import 'package:medisync/core/repository/auth_repo/auth_repository.dart';
import 'package:medisync/features/auth/presentation/bloc/auth_bloc.dart';
import 'package:medisync/features/auth/presentation/bloc/auth_event.dart';
import 'package:medisync/features/auth/presentation/bloc/auth_state.dart';

import 'helpers/fake_token_storage.dart';

const _patient = {
  '_id': 'u1',
  'firstName': 'Priya',
  'lastName': 'Sharma',
  'email': 'priya@example.com',
  'phone': '9876543210',
  'role': 'Patient',
};

/// A tiny fake server: maps "METHOD /path" to (status, body).
AuthBloc _blocWith(FakeTokenStorage tokens, Map<String, (int, Object)> routes) {
  final client = MockClient((request) async {
    final key = '${request.method} ${request.url.path.replaceFirst('/api/v1', '')}';
    final (status, body) = routes[key] ?? (404, {'message': 'Not found'});
    return http.Response(jsonEncode(body), status);
  });
  final api = ApiClient(tokenStorage: tokens, httpClient: client);
  return AuthBloc(AuthRepository(api, tokens));
}

void main() {
  late FakeTokenStorage tokens;

  setUp(() => tokens = FakeTokenStorage());

  test('no saved token on start -> Unauthenticated', () async {
    final bloc = _blocWith(tokens, {});
    bloc.add(const AuthStarted());
    await expectLater(bloc.stream, emits(isA<Unauthenticated>()));
  });

  test('saved token on start -> Authenticated with the profile', () async {
    tokens
      ..token = 't'
      ..role = 'Patient';
    final bloc = _blocWith(tokens, {
      'GET /user/patient/me': (200, {'success': true, 'user': _patient}),
    });
    bloc.add(const AuthStarted());
    await expectLater(
      bloc.stream,
      emits(isA<Authenticated>().having((s) => s.user.firstName, 'name', 'Priya')),
    );
  });

  test('expired token on start -> Unauthenticated and the token is cleared', () async {
    tokens
      ..token = 'old'
      ..role = 'Doctor';
    final bloc = _blocWith(tokens, {
      'GET /user/staff/me': (401, {'message': 'Please log in to continue'}),
    });
    bloc.add(const AuthStarted());
    await expectLater(bloc.stream, emits(isA<Unauthenticated>()));
    expect(tokens.token, isNull);
  });

  test('patient login saves the token and emits Authenticated', () async {
    final bloc = _blocWith(tokens, {
      'POST /user/login': (201, {'success': true, 'user': _patient, 'token': 'jwt-123'}),
    });
    bloc.add(const AuthLoginRequested(email: 'priya@example.com', password: 'pw', asStaff: false));
    await expectLater(bloc.stream, emitsInOrder([isA<AuthLoading>(), isA<Authenticated>()]));
    expect(tokens.token, 'jwt-123');
    expect(tokens.role, 'Patient');
  });

  test("wrong password -> AuthFailure with the server's message", () async {
    final bloc = _blocWith(tokens, {
      'POST /user/staff/login': (400, {'success': false, 'message': 'Invalid Email Or Password!'}),
    });
    bloc.add(const AuthLoginRequested(email: 'x@y.co', password: 'bad', asStaff: true));
    await expectLater(
      bloc.stream,
      emitsInOrder([
        isA<AuthLoading>(),
        isA<AuthFailure>().having((s) => s.message, 'message', 'Invalid Email Or Password!'),
      ]),
    );
    expect(tokens.token, isNull);
  });

  test('logout forgets the token', () async {
    tokens
      ..token = 't'
      ..role = 'Patient';
    final bloc = _blocWith(tokens, {});
    bloc.add(const AuthLogoutRequested());
    await expectLater(bloc.stream, emits(isA<Unauthenticated>()));
    expect(tokens.token, isNull);
  });
}
