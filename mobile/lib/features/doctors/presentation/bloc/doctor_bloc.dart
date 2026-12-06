import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/doctor_repo/doctor_repository.dart';
import 'doctor_event.dart';
import 'doctor_state.dart';

class DoctorBloc extends Bloc<DoctorEvent, DoctorState> {
  DoctorBloc(this._repository) : super(const DoctorInitial()) {
    on<DoctorsRequested>((event, emit) async {
      // Keep the chosen department when refreshing.
      final current = state;
      final department = current is DoctorLoaded ? current.selectedDepartment : null;

      emit(const DoctorLoading());
      try {
        final doctors = await _repository.getDoctors();
        emit(DoctorLoaded(doctors, selectedDepartment: department));
      } on ApiException catch (e) {
        emit(DoctorError(e.message));
      }
    });

    on<DoctorDepartmentSelected>((event, emit) {
      final current = state;
      if (current is DoctorLoaded) {
        emit(DoctorLoaded(current.doctors, selectedDepartment: event.department));
      }
    });
  }

  final DoctorRepository _repository;
}
