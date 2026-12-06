import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/constants/departments.dart';
import '../../../../core/repository/appointment_repo/appointment_repository.dart';
import '../../../../core/repository/doctor_repo/doctor_repository.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/utils/validators.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../auth/data/user_model.dart';
import '../../../doctors/data/doctor_model.dart';
import '../bloc/booking_bloc.dart';
import '../bloc/booking_event.dart';
import '../bloc/booking_state.dart';
import '../widgets/date_strip.dart';
import '../widgets/slot_picker.dart';
import '../widgets/walk_in_fields.dart';

/// Book a visit. Returns the server's confirmation message when booked
/// (Navigator.pop(context, message)), or null if the user backs out.
///
/// Two modes, one screen: a patient books for themself (`patient` given, their
/// details come from their profile), or the front desk books a walk-in
/// (`patient` null, the receptionist types the details in).
class BookingScreen extends StatelessWidget {
  const BookingScreen({super.key, this.patient, this.doctor});

  final UserModel? patient;
  final DoctorModel? doctor; // set when opened from a doctor's "Book" button

  /// Opens the screen with its own BookingBloc. The bloc lives exactly as long
  /// as this screen: BlocProvider(create:) closes it when the screen is popped.
  static Future<String?> open(BuildContext context, {UserModel? patient, DoctorModel? doctor}) {
    return Navigator.of(context).push<String>(MaterialPageRoute(
      builder: (_) => BlocProvider(
        create: (context) => BookingBloc(
          context.read<DoctorRepository>(),
          context.read<AppointmentRepository>(),
          byStaff: patient == null,
        )..add(BookingStarted(doctorId: doctor?.id)),
        child: BookingScreen(patient: patient, doctor: doctor),
      ),
    ));
  }

  @override
  Widget build(BuildContext context) => _BookingView(patient: patient);
}

class _BookingView extends StatefulWidget {
  const _BookingView({required this.patient});

  final UserModel? patient; // null = front desk booking a walk-in

  @override
  State<_BookingView> createState() => _BookingViewState();
}

class _BookingViewState extends State<_BookingView> {
  final _formKey = GlobalKey<FormState>();
  final _address = TextEditingController();
  final _walkIn = WalkInControllers();
  bool _hasVisited = false;

  bool get _isWalkIn => widget.patient == null;

  @override
  void dispose() {
    _address.dispose();
    _walkIn.dispose();
    super.dispose();
  }

  void _submit() {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    context.read<BookingBloc>().add(BookingSubmitted(
          patient: widget.patient ?? _walkIn.toPatient(),
          address: _address.text.trim(),
          hasVisited: _hasVisited,
        ));
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<BookingBloc, BookingState>(
      listenWhen: (previous, current) => previous.submitStatus != current.submitStatus,
      listener: (context, state) {
        if (state.submitStatus == SubmitStatus.success) {
          Navigator.of(context).pop(state.message);
        } else if (state.submitStatus == SubmitStatus.failure && state.message != null) {
          ScaffoldMessenger.of(context)
            ..hideCurrentSnackBar()
            ..showSnackBar(SnackBar(content: Text(state.message!)));
        }
      },
      builder: (context, state) {
        final bloc = context.read<BookingBloc>();
        final doctor = state.doctor;

        return Scaffold(
          appBar: AppBar(title: Text(_isWalkIn ? 'Book for a patient' : 'Book a visit')),
          body: switch (state.doctorsStatus) {
            LoadStatus.idle || LoadStatus.loading => const Center(child: CircularProgressIndicator()),
            LoadStatus.failure => MessageView(
                icon: Icons.cloud_off_rounded,
                title: "Couldn't load doctors",
                message: state.message ?? 'Please try again.',
                actionLabel: 'Try again',
                onAction: () => bloc.add(const BookingStarted()),
              ),
            LoadStatus.loaded => Form(
                key: _formKey,
                child: ListView(
                  padding: const EdgeInsets.only(bottom: 24),
                  children: [
                    const _Step(number: 1, title: 'Department'),
                    _DepartmentChips(
                      selected: state.department,
                      onSelected: (d) => bloc.add(BookingDepartmentSelected(d)),
                    ),
                    const _Step(number: 2, title: 'Doctor'),
                    _DoctorList(
                      department: state.department,
                      doctors: state.doctorsInDepartment,
                      selected: doctor,
                      onSelected: (d) => bloc.add(BookingDoctorSelected(d)),
                    ),
                    if (doctor != null) ...[
                      const _Step(number: 3, title: 'Day'),
                      DateStrip(
                        doctor: doctor,
                        selected: state.date,
                        onSelected: (d) => bloc.add(BookingDateSelected(d)),
                      ),
                      const _Step(number: 4, title: 'Time'),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        child: _SlotsSection(state: state),
                      ),
                      _Step(number: 5, title: _isWalkIn ? "Patient's details" : 'Your details'),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        child: Column(
                          children: [
                            if (_isWalkIn) ...[
                              WalkInFields(controllers: _walkIn),
                              const SizedBox(height: 12),
                            ],
                            _PatientDetails(
                              patient: widget.patient,
                              address: _address,
                              hasVisited: _hasVisited,
                              onHasVisitedChanged: (v) => setState(() => _hasVisited = v),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ],
                ),
              ),
          },
          bottomNavigationBar: state.doctorsStatus == LoadStatus.loaded
              ? _ConfirmBar(state: state, onConfirm: _submit)
              : null,
        );
      },
    );
  }
}

class _Step extends StatelessWidget {
  const _Step({required this.number, required this.title});

  final int number;
  final String title;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 22, 20, 10),
      child: Row(
        children: [
          CircleAvatar(
            radius: 12,
            backgroundColor: AppColors.brand100,
            child: Text('$number',
                style: const TextStyle(
                    fontSize: 12, fontWeight: FontWeight.w800, color: AppColors.brand800)),
          ),
          const SizedBox(width: 10),
          Text(title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }
}

class _DepartmentChips extends StatelessWidget {
  const _DepartmentChips({required this.selected, required this.onSelected});

  final String? selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final d in departments)
            ChoiceChip(
              avatar: Icon(d.icon,
                  size: 18, color: d.name == selected ? AppColors.brand700 : AppColors.ink500),
              label: Text(d.name),
              showCheckmark: false,
              selected: d.name == selected,
              onSelected: (_) => onSelected(d.name),
            ),
        ],
      ),
    );
  }
}

class _DoctorList extends StatelessWidget {
  const _DoctorList({
    required this.department,
    required this.doctors,
    required this.selected,
    required this.onSelected,
  });

  final String? department;
  final List<DoctorModel> doctors;
  final DoctorModel? selected;
  final ValueChanged<DoctorModel> onSelected;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    if (department == null || doctors.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        child: Text(
          department == null ? 'Choose a department to see its doctors.' : 'No doctors in $department yet.',
          style: text.bodyMedium?.copyWith(color: AppColors.ink500),
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Column(
        children: [
          for (final d in doctors)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Material(
                color: d.id == selected?.id ? AppColors.brand50 : AppColors.surface,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                  side: BorderSide(
                    color: d.id == selected?.id ? AppColors.brand500 : AppColors.border,
                    width: d.id == selected?.id ? 1.6 : 1,
                  ),
                ),
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () => onSelected(d),
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Row(
                      children: [
                        InitialsAvatar(initials: d.initials, imageUrl: d.avatarUrl, radius: 22),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(d.displayName,
                                  style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                              if (d.workingDaysLabel.isNotEmpty)
                                Text(d.workingDaysLabel,
                                    style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                            ],
                          ),
                        ),
                        Icon(
                          d.id == selected?.id
                              ? Icons.radio_button_checked_rounded
                              : Icons.radio_button_off_rounded,
                          color: d.id == selected?.id ? AppColors.brand600 : AppColors.ink300,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _SlotsSection extends StatelessWidget {
  const _SlotsSection({required this.state});

  final BookingState state;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final muted = text.bodyMedium?.copyWith(color: AppColors.ink500);
    final bloc = context.read<BookingBloc>();
    final day = state.slotDay;

    return switch (state.slotsStatus) {
      LoadStatus.idle || LoadStatus.loading => const Padding(
          padding: EdgeInsets.symmetric(vertical: 16),
          child: Center(child: CircularProgressIndicator()),
        ),
      LoadStatus.failure => Row(
          children: [
            Expanded(child: Text(state.message ?? "Couldn't load times.", style: muted)),
            TextButton(onPressed: () => bloc.add(const BookingSlotsRetried()), child: const Text('Retry')),
          ],
        ),
      LoadStatus.loaded when day == null || !day.working =>
        Text('${day?.reason ?? 'The doctor is not available'}. Please pick another day.', style: muted),
      LoadStatus.loaded when !day!.hasFreeSlot =>
        Text('No free times left on ${Dates.long(state.date!)}. Please pick another day.', style: muted),
      LoadStatus.loaded => SlotPicker(
          day: day!,
          selected: state.time,
          onSelected: (t) => bloc.add(BookingTimeSelected(t)),
        ),
    };
  }
}

class _PatientDetails extends StatelessWidget {
  const _PatientDetails({
    required this.patient,
    required this.address,
    required this.hasVisited,
    required this.onHasVisitedChanged,
  });

  final UserModel? patient; // null for a walk-in (details typed above)
  final TextEditingController address;
  final bool hasVisited;
  final ValueChanged<bool> onHasVisitedChanged;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (patient case final p?) ...[
          Card(
            child: ListTile(
              leading: InitialsAvatar(initials: p.initials, radius: 20),
              title: Text(p.fullName, style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text('+91 ${p.phone} · ${p.email}', maxLines: 1, overflow: TextOverflow.ellipsis),
            ),
          ),
          const SizedBox(height: 4),
          Text('From your profile', style: text.bodySmall?.copyWith(color: AppColors.ink500)),
          const SizedBox(height: 14),
        ],
        TextFormField(
          controller: address,
          minLines: 1,
          maxLines: 3,
          textCapitalization: TextCapitalization.sentences,
          decoration: const InputDecoration(
            labelText: 'Address',
            hintText: 'House no., street, city',
            prefixIcon: Icon(Icons.home_outlined),
          ),
          validator: (v) => Validators.required(v, 'Address'),
        ),
        SwitchListTile(
          value: hasVisited,
          onChanged: onHasVisitedChanged,
          contentPadding: EdgeInsets.zero,
          title: Text(patient == null ? 'Has visited this clinic before' : "I've visited this clinic before"),
        ),
      ],
    );
  }
}

/// Sticky bottom bar: a one-line summary of the choice + Confirm.
class _ConfirmBar extends StatelessWidget {
  const _ConfirmBar({required this.state, required this.onConfirm});

  final BookingState state;
  final VoidCallback onConfirm;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final submitting = state.submitStatus == SubmitStatus.submitting;
    final summary = state.canSubmit || submitting
        ? '${Dates.long(state.date!)} · ${Dates.time(state.time!)} · ${state.doctor!.displayName}'
        : state.doctor == null
            ? 'Choose a doctor'
            : 'Choose a time';

    return Material(
      color: AppColors.surface,
      elevation: 8,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(summary,
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: text.bodySmall?.copyWith(color: AppColors.ink700, fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              FilledButton(
                onPressed: state.canSubmit ? onConfirm : null,
                child: submitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white),
                      )
                    : const Text('Confirm booking'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
