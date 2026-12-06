import '../../../features/analytics/data/analytics_models.dart';
import '../../network/api_client.dart';

class AnalyticsRepository {
  AnalyticsRepository(this._api);

  final ApiClient _api;

  /// Clinic numbers for the last 7, 30 or 90 days.
  Future<ClinicOverview> getOverview({int days = 30}) async {
    final data = await _api.get('/analytics/overview', query: {'days': '$days'});
    return ClinicOverview.fromJson(data);
  }

  /// Who did what recently (prescriptions viewed, visits completed...).
  Future<List<ActivityEntry>> getActivity({int limit = 15}) async {
    final data = await _api.get('/analytics/activity', query: {'limit': '$limit'});
    return (data['entries'] as List<dynamic>? ?? [])
        .map((e) => ActivityEntry.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
