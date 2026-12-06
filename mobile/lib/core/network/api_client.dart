import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../storage/token_storage.dart';
import 'api_constants.dart';
import 'api_exception.dart';

/// The only class that talks HTTP. It does the repeated work once, so every
/// repository method can be a single line:
///   1. builds the URL from ApiConstants.baseUrl + path
///   2. adds the headers (JSON, "X-Client: mobile", the Bearer token)
///   3. decodes the JSON response
///   4. turns any failure into an ApiException with a readable message
class ApiClient {
  ApiClient({required TokenStorage tokenStorage, http.Client? httpClient})
      : _tokens = tokenStorage,
        _http = httpClient ?? http.Client();

  final TokenStorage _tokens;
  final http.Client _http;

  Future<Map<String, dynamic>> get(String path, {Map<String, String>? query}) =>
      _send('GET', path, query: query);

  Future<Map<String, dynamic>> post(String path, [Map<String, dynamic>? body]) =>
      _send('POST', path, body: body);

  Future<Map<String, dynamic>> put(String path, [Map<String, dynamic>? body]) =>
      _send('PUT', path, body: body);

  Future<Map<String, dynamic>> _send(
    String method,
    String path, {
    Map<String, dynamic>? body,
    Map<String, String>? query,
  }) async {
    final uri = Uri.parse('${ApiConstants.baseUrl}$path')
        .replace(queryParameters: query);

    final request = http.Request(method, uri)
      ..headers['Accept'] = 'application/json'
      // Tells the server "I'm the app": login then returns the token in the
      // body (browsers get an HttpOnly cookie instead).
      ..headers['X-Client'] = 'mobile';

    final token = await _tokens.readToken();
    if (token != null) request.headers['Authorization'] = 'Bearer $token';

    if (body != null) {
      request.headers['Content-Type'] = 'application/json';
      request.body = jsonEncode(body);
    }

    // Log the call, never the token or the body (passwords, health data).
    if (kDebugMode) debugPrint('API → $method $path');

    final http.Response response;
    try {
      final streamed = await _http.send(request).timeout(ApiConstants.timeout);
      response = await http.Response.fromStream(streamed);
    } on TimeoutException {
      throw const ApiException(
        'The server is taking too long. It may be waking up, please try again.',
      );
    } on http.ClientException {
      throw const ApiException(
        'Could not reach the server. Check your internet connection.',
      );
    }

    final data = _decode(response.body);
    if (response.statusCode >= 200 && response.statusCode < 300) return data;

    throw ApiException(
      data['message'] as String? ??
          'Something went wrong (error ${response.statusCode})',
      statusCode: response.statusCode,
    );
  }

  /// Every MediSync endpoint answers with a JSON object; anything else
  /// (an HTML error page from a proxy, an empty body) becomes {}.
  Map<String, dynamic> _decode(String body) {
    try {
      final decoded = jsonDecode(body);
      return decoded is Map<String, dynamic> ? decoded : {};
    } on FormatException {
      return {};
    }
  }
}
