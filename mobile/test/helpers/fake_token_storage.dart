import 'package:medisync/core/storage/token_storage.dart';

/// In-memory TokenStorage for tests (the real one needs a phone's keystore).
class FakeTokenStorage implements TokenStorage {
  String? token;
  String? role;

  @override
  Future<String?> readToken() async => token;

  @override
  Future<String?> readRole() async => role;

  @override
  Future<void> save({required String token, required String role}) async {
    this.token = token;
    this.role = role;
  }

  @override
  Future<void> clear() async {
    token = null;
    role = null;
  }
}
