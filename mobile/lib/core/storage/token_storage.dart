import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Keeps the login token in the phone's secure storage (Android Keystore /
/// iOS Keychain), not in plain SharedPreferences, because anyone holding the
/// token can act as the user.
///
/// The role is saved next to it so that, on app start, we know whether to ask
/// the server for the patient profile or the staff profile.
class TokenStorage {
  TokenStorage([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  static const _tokenKey = 'auth_token';
  static const _roleKey = 'auth_role';

  // Reading secure storage is slow-ish, and ApiClient needs the token on every
  // request, so we keep a copy in memory after the first read.
  String? _cachedToken;

  Future<String?> readToken() async =>
      _cachedToken ??= await _storage.read(key: _tokenKey);

  Future<String?> readRole() => _storage.read(key: _roleKey);

  Future<void> save({required String token, required String role}) async {
    _cachedToken = token;
    await _storage.write(key: _tokenKey, value: token);
    await _storage.write(key: _roleKey, value: role);
  }

  Future<void> clear() async {
    _cachedToken = null;
    await _storage.delete(key: _tokenKey);
    await _storage.delete(key: _roleKey);
  }
}
