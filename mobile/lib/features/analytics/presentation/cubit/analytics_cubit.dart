import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/analytics_repo/analytics_repository.dart';
import '../../data/analytics_models.dart';

sealed class AnalyticsState {
  final int days; // the chosen range: 7, 30 or 90

  const AnalyticsState(this.days);
}

class AnalyticsLoading extends AnalyticsState {
  const AnalyticsLoading(super.days);
}

class AnalyticsLoaded extends AnalyticsState {
  final ClinicOverview overview;
  final List<ActivityEntry> activity;

  const AnalyticsLoaded(super.days, this.overview, this.activity);
}

class AnalyticsError extends AnalyticsState {
  final String message;

  const AnalyticsError(super.days, this.message);
}

/// The admin's overview. Loads the numbers and the activity feed together.
class AnalyticsCubit extends Cubit<AnalyticsState> {
  AnalyticsCubit(this._repository) : super(const AnalyticsLoading(30));

  final AnalyticsRepository _repository;
  int _latestRequest = 0;

  Future<void> load([int? days]) async {
    final range = days ?? state.days;
    final request = ++_latestRequest;
    // Changing the range shows a spinner; a refresh of the same range keeps the screen.
    if (state is! AnalyticsLoaded || range != state.days) emit(AnalyticsLoading(range));
    // Start both requests at once. The activity feed is a nice extra: if it
    // fails, show the numbers with an empty feed instead of an error screen.
    final activityFuture = _repository.getActivity().onError<ApiException>((_, _) => []);
    try {
      final overview = await _repository.getOverview(days: range);
      final activity = await activityFuture;
      if (request == _latestRequest) emit(AnalyticsLoaded(range, overview, activity));
    } on ApiException catch (e) {
      if (request == _latestRequest) emit(AnalyticsError(range, e.message));
    }
  }
}
