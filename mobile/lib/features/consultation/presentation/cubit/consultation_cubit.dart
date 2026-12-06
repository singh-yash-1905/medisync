import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/prescription_repo/prescription_repository.dart';
import '../../data/consultation_models.dart';

enum ConsultationStatus { loading, ready, failure }

enum SaveStatus { idle, saving, saved, failed }

/// Loads first, then stays "ready" while the doctor edits and saves, so the
/// loaded data must survive a failed save. That's why it's one class with two
/// status enums (lesson 10), not sealed states.
class ConsultationState {
  final ConsultationStatus status;
  final Consultation? data;
  final SaveStatus saveStatus;
  final String? message;

  const ConsultationState({
    this.status = ConsultationStatus.loading,
    this.data,
    this.saveStatus = SaveStatus.idle,
    this.message,
  });

  ConsultationState copyWith({
    ConsultationStatus? status,
    Consultation? data,
    SaveStatus? saveStatus,
    String? message,
  }) =>
      ConsultationState(
        status: status ?? this.status,
        data: data ?? this.data,
        saveStatus: saveStatus ?? this.saveStatus,
        message: message, // one-off: cleared unless given
      );
}

/// The form's text lives in TextEditingControllers in the screen (Flutter's
/// normal way to hold typed text); this Cubit loads the data and saves it.
class ConsultationCubit extends Cubit<ConsultationState> {
  ConsultationCubit(this._repository, this.appointmentId) : super(const ConsultationState());

  final PrescriptionRepository _repository;
  final String appointmentId;

  Future<void> load() async {
    emit(const ConsultationState());
    try {
      final data = await _repository.getConsultation(appointmentId);
      emit(ConsultationState(status: ConsultationStatus.ready, data: data));
    } on ApiException catch (e) {
      emit(ConsultationState(status: ConsultationStatus.failure, message: e.message));
    }
  }

  Future<void> save(PrescriptionDraft draft) async {
    if (state.saveStatus == SaveStatus.saving) return; // ignore double taps
    if (draft.diagnosis.trim().isEmpty) {
      emit(state.copyWith(saveStatus: SaveStatus.failed, message: 'Please enter a diagnosis'));
      return;
    }
    emit(state.copyWith(saveStatus: SaveStatus.saving));
    try {
      final message = await _repository.save(appointmentId, draft);
      emit(state.copyWith(saveStatus: SaveStatus.saved, message: message));
    } on ApiException catch (e) {
      emit(state.copyWith(saveStatus: SaveStatus.failed, message: e.message));
    }
  }
}
