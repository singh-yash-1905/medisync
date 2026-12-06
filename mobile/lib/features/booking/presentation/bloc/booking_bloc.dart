import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/network/api_exception.dart';
import '../../../../core/repository/appointment_repo/appointment_repository.dart';
import '../../../../core/repository/doctor_repo/doctor_repository.dart';
import '../../../../core/utils/dates.dart';
import '../../../doctors/data/doctor_model.dart';
import '../../data/booking_models.dart';
import 'booking_event.dart';
import 'booking_state.dart';

/// The booking form's ViewModel: department -> doctor -> day -> time -> confirm.
class BookingBloc extends Bloc<BookingEvent, BookingState> {
  BookingBloc(this._doctors, this._appointments, {this.byStaff = false}) : super(const BookingState()) {
    on<BookingStarted>(_onStarted);
    on<BookingDepartmentSelected>(_onDepartmentSelected);
    on<BookingDoctorSelected>((event, emit) => _selectDoctor(event.doctor, emit));
    on<BookingDateSelected>((event, emit) async {
      emit(state.copyWith(date: () => event.date, time: () => null));
      await _loadSlots(emit);
    });
    on<BookingTimeSelected>((event, emit) => emit(state.copyWith(time: () => event.time)));
    on<BookingSlotsRetried>((event, emit) => _loadSlots(emit));
    on<BookingSubmitted>(_onSubmitted);
  }

  final DoctorRepository _doctors;
  final AppointmentRepository _appointments;
  final bool byStaff; // front desk booking for a walk-in patient

  /// How far ahead patients can book.
  static const daysAhead = 60;

  Future<void> _onStarted(BookingStarted event, Emitter<BookingState> emit) async {
    emit(state.copyWith(doctorsStatus: LoadStatus.loading));
    try {
      final doctors = await _doctors.getDoctors();
      emit(state.copyWith(doctorsStatus: LoadStatus.loaded, doctors: doctors));
      final preselected = doctors.where((d) => d.id == event.doctorId).firstOrNull;
      if (preselected != null) await _selectDoctor(preselected, emit);
    } on ApiException catch (e) {
      emit(state.copyWith(doctorsStatus: LoadStatus.failure, message: () => e.message));
    }
  }

  void _onDepartmentSelected(BookingDepartmentSelected event, Emitter<BookingState> emit) {
    if (event.department == state.department) return;
    // A new department means a new doctor: forget the old choices.
    emit(state.copyWith(
      department: () => event.department,
      doctor: () => null,
      time: () => null,
      slotDay: () => null,
      slotsStatus: LoadStatus.idle,
    ));
  }

  Future<void> _selectDoctor(DoctorModel doctor, Emitter<BookingState> emit) async {
    // Keep the chosen day if this doctor works then; otherwise jump to their next working day.
    final current = state.date;
    final date = current != null && !doctor.isOffOn(current) ? current : nextOpenDay(doctor);
    emit(state.copyWith(
      department: () => doctor.department,
      doctor: () => doctor,
      date: () => date,
      time: () => null,
    ));
    await _loadSlots(emit);
  }

  Future<void> _loadSlots(Emitter<BookingState> emit) async {
    final doctor = state.doctor;
    final date = state.date;
    if (doctor == null || date == null) return;

    emit(state.copyWith(slotsStatus: LoadStatus.loading, slotDay: () => null));
    try {
      final day = await _appointments.getSlots(doctorId: doctor.id, date: date);
      // The user may have picked another doctor or day while we waited.
      // Drop this answer if it's for an old choice (see LEARN.md, lesson 11).
      if (state.doctor?.id != doctor.id || state.date != date) return;
      emit(state.copyWith(slotsStatus: LoadStatus.loaded, slotDay: () => day));
    } on ApiException catch (e) {
      if (state.doctor?.id != doctor.id || state.date != date) return;
      emit(state.copyWith(slotsStatus: LoadStatus.failure, message: () => e.message));
    }
  }

  Future<void> _onSubmitted(BookingSubmitted event, Emitter<BookingState> emit) async {
    final doctor = state.doctor;
    final date = state.date;
    final time = state.time;
    if (doctor == null || date == null || time == null) return;

    emit(state.copyWith(submitStatus: SubmitStatus.submitting, message: () => null));
    try {
      final message = await _appointments.book(BookingRequest(
        patient: event.patient,
        doctor: doctor,
        date: date,
        time: time,
        address: event.address,
        hasVisited: event.hasVisited,
      ), byStaff: byStaff);
      emit(state.copyWith(submitStatus: SubmitStatus.success, message: () => message));
    } on ApiException catch (e) {
      emit(state.copyWith(submitStatus: SubmitStatus.failure, message: () => e.message));
      // 409 = someone else took the slot a moment ago: show fresh slots.
      if (e.statusCode == 409) {
        emit(state.copyWith(time: () => null));
        await _loadSlots(emit);
      }
    }
  }

  /// The first day from today (within [daysAhead]) the doctor works.
  static String nextOpenDay(DoctorModel doctor) {
    final today = DateTime.now();
    for (var i = 0; i < daysAhead; i++) {
      final day = Dates.iso(DateTime(today.year, today.month, today.day + i));
      if (!doctor.isOffOn(day)) return day;
    }
    return Dates.iso(today);
  }
}
