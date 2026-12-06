/// The one error type every repository throws. `message` is already
/// user-friendly (it comes from the server, e.g. "Invalid Email Or Password!"),
/// so BLoCs can show it directly.
class ApiException implements Exception {
  final String message;
  final int? statusCode;

  const ApiException(this.message, {this.statusCode});

  /// 401: the login token is missing, expired or invalid.
  bool get isUnauthorized => statusCode == 401;

  @override
  String toString() => message;
}
