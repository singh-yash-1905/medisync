sealed class DoctorEvent {
  const DoctorEvent();
}

/// Load (or reload, on pull-to-refresh) the doctor list.
class DoctorsRequested extends DoctorEvent {
  const DoctorsRequested();
}

/// Show only one department's doctors; null shows everyone.
class DoctorDepartmentSelected extends DoctorEvent {
  final String? department;

  const DoctorDepartmentSelected(this.department);
}
