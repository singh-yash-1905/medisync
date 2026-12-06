import '../../../features/front_desk/data/front_desk_models.dart';
import '../../network/api_client.dart';

class MessageRepository {
  MessageRepository(this._api);

  final ApiClient _api;

  /// Contact-form messages, newest first.
  Future<List<ContactMessage>> getAll() async {
    final data = await _api.get('/message/getall');
    final messages = (data['messages'] as List<dynamic>? ?? [])
        .map((m) => ContactMessage.fromJson(m as Map<String, dynamic>))
        .toList();
    // Newer ObjectIds sort after older ones, so this is "newest first".
    return messages..sort((a, b) => b.id.compareTo(a.id));
  }
}
