import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:medisync/core/network/api_client.dart';
import 'package:medisync/core/network/api_exception.dart';

import 'helpers/fake_token_storage.dart';

void main() {
  late FakeTokenStorage tokens;

  setUp(() => tokens = FakeTokenStorage());

  test('sends the mobile header and the bearer token', () async {
    late http.Request sent;
    final api = ApiClient(
      tokenStorage: tokens..token = 'abc',
      httpClient: MockClient((request) async {
        sent = request;
        return http.Response('{"success":true}', 200);
      }),
    );

    await api.get('/user/patient/me');

    expect(sent.url.path, endsWith('/api/v1/user/patient/me'));
    expect(sent.headers['X-Client'], 'mobile');
    expect(sent.headers['Authorization'], 'Bearer abc');
  });

  test('sends JSON bodies and no Authorization header when logged out', () async {
    late http.Request sent;
    final api = ApiClient(
      tokenStorage: tokens,
      httpClient: MockClient((request) async {
        sent = request;
        return http.Response('{"success":true}', 201);
      }),
    );

    await api.post('/user/staff/login', {'email': 'a@b.co', 'password': 'x'});

    expect(sent.headers.containsKey('Authorization'), isFalse);
    expect(sent.headers['Content-Type'], startsWith('application/json'));
    expect(jsonDecode(sent.body), {'email': 'a@b.co', 'password': 'x'});
  });

  test("turns an error response into ApiException with the server's message", () async {
    final api = ApiClient(
      tokenStorage: tokens,
      httpClient: MockClient((_) async =>
          http.Response('{"success":false,"message":"Invalid Email Or Password!"}', 400)),
    );

    expect(
      () => api.post('/user/login', {}),
      throwsA(isA<ApiException>()
          .having((e) => e.message, 'message', 'Invalid Email Or Password!')
          .having((e) => e.statusCode, 'statusCode', 400)),
    );
  });

  test('a network failure becomes a friendly ApiException', () async {
    final api = ApiClient(
      tokenStorage: tokens,
      httpClient: MockClient((_) async => throw http.ClientException('offline')),
    );

    expect(
      () => api.get('/user/doctors'),
      throwsA(isA<ApiException>().having((e) => e.message, 'message', contains('internet'))),
    );
  });
}
