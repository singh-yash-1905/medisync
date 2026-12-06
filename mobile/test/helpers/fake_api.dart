import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:medisync/core/network/api_client.dart';

import 'fake_token_storage.dart';

/// What the fake server answers: (status code, JSON body).
typedef FakeResponse = (int, Object);

/// An ApiClient talking to a fake server. `routes` maps "METHOD /path"
/// (path without /api/v1, no query string) to a response, or to a function of
/// the request when the answer depends on it (e.g. the query parameters).
/// Every request is recorded in `calls` so tests can check what was sent.
class FakeApi {
  FakeApi(this.routes);

  final Map<String, Object> routes; // FakeResponse, or a (possibly async) function of the request
  final calls = <http.Request>[];
  final tokens = FakeTokenStorage();

  late final client = ApiClient(
    tokenStorage: tokens,
    httpClient: MockClient((request) async {
      calls.add(request);
      final key = '${request.method} ${request.url.path.replaceFirst('/api/v1', '')}';
      final route = routes[key];
      final (status, body) = switch (route) {
        FakeResponse r => r,
        // A handler may be async, e.g. to answer slowly.
        Future<FakeResponse> Function(http.Request) handler => await handler(request),
        FakeResponse Function(http.Request) handler => handler(request),
        _ => (404, {'message': 'Not found: $key'}),
      };
      return http.Response(jsonEncode(body), status);
    }),
  );
}
