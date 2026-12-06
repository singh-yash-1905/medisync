import '../../data/doctor_model.dart';

sealed class DoctorState {
  const DoctorState();
}

class DoctorInitial extends DoctorState {
  const DoctorInitial();
}

class DoctorLoading extends DoctorState {
  const DoctorLoading();
}

class DoctorLoaded extends DoctorState {
  final List<DoctorModel> doctors;
  final String? selectedDepartment;

  const DoctorLoaded(this.doctors, {this.selectedDepartment});

  /// The doctors the screen should show for the chosen department.
  List<DoctorModel> get visible => selectedDepartment == null
      ? doctors
      : doctors.where((d) => d.department == selectedDepartment).toList();
}

class DoctorError extends DoctorState {
  final String message;

  const DoctorError(this.message);
}
