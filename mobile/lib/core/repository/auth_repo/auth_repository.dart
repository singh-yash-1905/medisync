import '../../../features/auth/data/register_request.dart';
import '../../../features/auth/data/user_model.dart';
import '../../network/api_client.dart';
import '../../network/api_exception.dart';
import '../../storage/token_storage.dart';

class AuthRepository {
  AuthRepository(this._api, this._tokens);

  final ApiClient _api;
  final TokenStorage _tokens;

  Future<UserModel> loginPatient(String email, String password) => _signIn(
      '/user/login', {'email': email, 'password': password, 'role': 'Patient'});

  Future<UserModel> loginStaff(String email, String password) =>
      _signIn('/user/staff/login', {'email': email, 'password': password});

  Future<UserModel> register(RegisterRequest request) =>
      _signIn('/user/patient/register', request.toJson());

  /// One-tap login as the shared demo account for a role (public demo only).
  Future<UserModel> demoLogin(String role) =>
      _signIn('/demo/login', {'role': role});

  Future<bool> isDemoEnabled() async {
    final data = await _api.get('/demo');
    return data['enabled'] == true;
  }

  /// The user from the saved token, or null if nobody is logged in (or the
  /// token has expired). Called once when the app starts.
  Future<UserModel?> currentUser() async {
    final role = await _tokens.readRole();
    if (role == null) return null;
    try {
      final data =
          await _api.get(role == 'Patient' ? '/user/patient/me' : '/user/staff/me');
      return UserModel.fromJson(data['user'] as Map<String, dynamic>);
    } on ApiException catch (e) {
      if (!e.isUnauthorized) rethrow; // offline: keep the token, try again later
      await _tokens.clear();
      return null;
    }
  }

  /// A JWT lives only on the phone, so logging out = forgetting it.
  Future<void> logout() => _tokens.clear();

  // Login, register and demo login all answer { user, token }.
  Future<UserModel> _signIn(String path, Map<String, dynamic> body) async {
    final data = await _api.post(path, body);
    final user = UserModel.fromJson(data['user'] as Map<String, dynamic>);
    await _tokens.save(token: data['token'] as String, role: user.role);
    return user;
  }
}
