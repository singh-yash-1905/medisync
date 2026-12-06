import '../../../../core/utils/load_status.dart';
import '../../../doctors/data/doctor_model.dart';
import '../../data/booking_models.dart';

export '../../../../core/utils/load_status.dart'; // screens using BookingState need it too

enum SubmitStatus { idle, submitting, success, failure }

/// A form keeps many independent choices at once (department, doctor, day,
/// time...), so its state is ONE class with copyWith, not sealed
/// loading/loaded/error classes. See LEARN.md, lesson 10.
class BookingState {
  final LoadStatus doctorsStatus;
  final List<DoctorModel> doctors;
  final String? department;
  final DoctorModel? doctor;
  final String? date;
  final LoadStatus slotsStatus;
  final SlotDay? slotDay;
  final String? time;
  final SubmitStatus submitStatus;
  final String? message; // error text, or the server's confirmation on success

  const BookingState({
    this.doctorsStatus = LoadStatus.idle,
    this.doctors = const [],
    this.department,
    this.doctor,
    this.date,
    this.slotsStatus = LoadStatus.idle,
    this.slotDay,
    this.time,
    this.submitStatus = SubmitStatus.idle,
    this.message,
  });

  List<DoctorModel> get doctorsInDepartment =>
      doctors.where((d) => d.department == department).toList();

  bool get canSubmit =>
      doctor != null && date != null && time != null && submitStatus != SubmitStatus.submitting;

  /// For nullable fields, pass a function: copyWith(doctor: () => null) clears
  /// the doctor, while leaving `doctor` out keeps it. (A plain `DoctorModel?`
  /// parameter couldn't tell "not given" from "set to null".)
  BookingState copyWith({
    LoadStatus? doctorsStatus,
    List<DoctorModel>? doctors,
    String? Function()? department,
    DoctorModel? Function()? doctor,
    String? Function()? date,
    LoadStatus? slotsStatus,
    SlotDay? Function()? slotDay,
    String? Function()? time,
    SubmitStatus? submitStatus,
    String? Function()? message,
  }) {
    return BookingState(
      doctorsStatus: doctorsStatus ?? this.doctorsStatus,
      doctors: doctors ?? this.doctors,
      department: department != null ? department() : this.department,
      doctor: doctor != null ? doctor() : this.doctor,
      date: date != null ? date() : this.date,
      slotsStatus: slotsStatus ?? this.slotsStatus,
      slotDay: slotDay != null ? slotDay() : this.slotDay,
      time: time != null ? time() : this.time,
      submitStatus: submitStatus ?? this.submitStatus,
      message: message != null ? message() : this.message,
    );
  }
}
