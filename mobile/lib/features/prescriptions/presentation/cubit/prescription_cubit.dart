import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/prescription_repo/prescription_repository.dart';
import '../../data/prescription_model.dart';

sealed class PrescriptionState {
  const PrescriptionState();
}

class PrescriptionLoading extends PrescriptionState {
  const PrescriptionLoading();
}

class PrescriptionLoaded extends PrescriptionState {
  final PrescriptionModel prescription;

  const PrescriptionLoaded(this.prescription);
}

class PrescriptionError extends PrescriptionState {
  final String message;

  const PrescriptionError(this.message);
}

/// Loads one prescription. Only one action ("load"), so a Cubit is enough.
class PrescriptionCubit extends Cubit<PrescriptionState> {
  PrescriptionCubit(this._repository, this.appointmentId) : super(const PrescriptionLoading());

  final PrescriptionRepository _repository;
  final String appointmentId;

  Future<void> load() async {
    emit(const PrescriptionLoading());
    try {
      emit(PrescriptionLoaded(await _repository.getForAppointment(appointmentId)));
    } on ApiException catch (e) {
      emit(PrescriptionError(e.message));
    }
  }
}
