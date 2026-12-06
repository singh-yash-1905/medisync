import '../../../../core/utils/load_status.dart';
import '../../../appointments/data/appointment_model.dart';

export '../../../../core/utils/load_status.dart';

/// A filterable, paged list: many things at once (filter, search, pages
/// loaded, a row being updated), so one class with copyWith (lesson 10).
class FrontDeskState {
  final LoadStatus status;
  final List<AppointmentModel> appointments; // all pages loaded so far
  final int page;
  final int pages;
  final int total; // matching the filter
  final Map<String, int> stats; // clinic-wide counts
  final String? filter; // status, null = all
  final String search;
  final bool loadingMore;
  final String? busyId;
  final String? message; // one-off snackbar text

  const FrontDeskState({
    this.status = LoadStatus.idle,
    this.appointments = const [],
    this.page = 0,
    this.pages = 1,
    this.total = 0,
    this.stats = const {},
    this.filter,
    this.search = '',
    this.loadingMore = false,
    this.busyId,
    this.message,
  });

  bool get hasMore => page < pages;

  FrontDeskState copyWith({
    LoadStatus? status,
    List<AppointmentModel>? appointments,
    int? page,
    int? pages,
    int? total,
    Map<String, int>? stats,
    String? Function()? filter,
    String? search,
    bool? loadingMore,
    String? Function()? busyId,
    String? message,
  }) =>
      FrontDeskState(
        status: status ?? this.status,
        appointments: appointments ?? this.appointments,
        page: page ?? this.page,
        pages: pages ?? this.pages,
        total: total ?? this.total,
        stats: stats ?? this.stats,
        filter: filter != null ? filter() : this.filter,
        search: search ?? this.search,
        loadingMore: loadingMore ?? this.loadingMore,
        busyId: busyId != null ? busyId() : this.busyId,
        message: message, // one-off: cleared unless given
      );
}
