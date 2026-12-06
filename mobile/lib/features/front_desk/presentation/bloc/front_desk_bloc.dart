import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/appointment_repo/appointment_repository.dart';
import 'front_desk_event.dart';
import 'front_desk_state.dart';

/// ViewModel for the reception "Desk": every appointment, filterable,
/// searchable and paged (20 at a time, more as you scroll).
class FrontDeskBloc extends Bloc<FrontDeskEvent, FrontDeskState> {
  FrontDeskBloc(this._repository) : super(const FrontDeskState()) {
    on<DeskRequested>((event, emit) => _loadFirstPage(emit));

    on<DeskFilterChanged>((event, emit) {
      if (event.status == state.filter) return null;
      emit(state.copyWith(filter: () => event.status));
      return _loadFirstPage(emit);
    });

    on<DeskSearchChanged>((event, emit) {
      final query = event.query.trim();
      if (query == state.search) return null;
      emit(state.copyWith(search: query));
      return _loadFirstPage(emit);
    });

    on<DeskNextPageRequested>(_onNextPage);
    on<DeskStatusChanged>(_onStatusChanged);
  }

  final AppointmentRepository _repository;
  int _latestRequest = 0; // lesson 18: only the newest answer counts

  Future<void> _loadFirstPage(Emitter<FrontDeskState> emit) async {
    final request = ++_latestRequest;
    // Keep the old rows on screen while a refresh loads (no flash), unless nothing is shown yet.
    emit(state.copyWith(status: state.appointments.isEmpty ? LoadStatus.loading : state.status));
    try {
      final result = await _repository.getAll(page: 1, status: state.filter, search: state.search);
      if (request != _latestRequest) return; // a newer filter/search was chosen meanwhile
      emit(state.copyWith(
        status: LoadStatus.loaded,
        appointments: result.appointments,
        page: result.page,
        pages: result.pages,
        total: result.total,
        stats: result.stats,
      ));
    } on ApiException catch (e) {
      if (request != _latestRequest) return;
      emit(state.copyWith(
        status: state.appointments.isEmpty ? LoadStatus.failure : LoadStatus.loaded,
        message: e.message,
      ));
    }
  }

  Future<void> _onNextPage(DeskNextPageRequested event, Emitter<FrontDeskState> emit) async {
    if (!state.hasMore || state.loadingMore || state.status != LoadStatus.loaded) return;
    final request = _latestRequest; // a filter change would make this page stale
    emit(state.copyWith(loadingMore: true));
    try {
      final result = await _repository.getAll(page: state.page + 1, status: state.filter, search: state.search);
      if (request != _latestRequest) return;
      emit(state.copyWith(
        appointments: [...state.appointments, ...result.appointments],
        page: result.page,
        pages: result.pages,
        total: result.total,
        loadingMore: false,
      ));
    } on ApiException catch (e) {
      if (request != _latestRequest) return;
      emit(state.copyWith(loadingMore: false, message: e.message));
    }
  }

  Future<void> _onStatusChanged(DeskStatusChanged event, Emitter<FrontDeskState> emit) async {
    emit(state.copyWith(busyId: () => event.appointmentId));
    try {
      await _repository.updateStatus(event.appointmentId, event.status);
      final old = state.appointments.firstWhere((a) => a.id == event.appointmentId);
      emit(state.copyWith(
        busyId: () => null,
        appointments: [
          for (final a in state.appointments)
            a.id == event.appointmentId ? a.copyWith(status: event.status) : a,
        ],
        // Keep the counts at the top right without reloading everything.
        stats: {
          ...state.stats,
          old.status: (state.stats[old.status] ?? 1) - 1,
          event.status: (state.stats[event.status] ?? 0) + 1,
        },
        message: '${event.patientName}: ${_label(event.status)}',
      ));
    } on ApiException catch (e) {
      emit(state.copyWith(busyId: () => null, message: e.message));
    }
  }

  static String _label(String status) => switch (status) {
        'Accepted' => 'confirmed',
        'Rejected' => 'declined',
        'Cancelled' => 'cancelled',
        'Completed' => 'marked as seen',
        'No-show' => 'marked as no-show',
        _ => 'set to $status',
      };
}
