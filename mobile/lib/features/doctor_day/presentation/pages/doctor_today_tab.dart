import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/utils/phone.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../auth/data/user_model.dart';
import '../../../consultation/presentation/pages/consultation_screen.dart';
import '../../data/doctor_day_model.dart';
import '../bloc/doctor_day_bloc.dart';
import '../bloc/doctor_day_event.dart';
import '../bloc/doctor_day_state.dart';
import '../widgets/day_widgets.dart';

/// The doctor's home: today's queue, the next patient, and follow-ups due.
class DoctorTodayTab extends StatelessWidget {
  const DoctorTodayTab({super.key, required this.doctor});

  final UserModel doctor;

  static String _greeting() {
    final hour = DateTime.now().hour;
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  }

  Future<void> _openVisit(BuildContext context, String appointmentId) async {
    final bloc = context.read<DoctorDayBloc>();
    final messenger = ScaffoldMessenger.of(context);
    final message = await ConsultationScreen.open(context, appointmentId: appointmentId);
    if (message == null) return; // closed without saving
    bloc.add(DoctorDayRequested(bloc.currentDate)); // the visit is now "Seen"
    messenger
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<DoctorDayBloc, DoctorDayState>(
      listenWhen: (_, current) => current is DoctorDayLoaded && current.message != null,
      listener: (context, state) => ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text((state as DoctorDayLoaded).message!))),
      builder: (context, state) {
        final bloc = context.read<DoctorDayBloc>();
        return RefreshIndicator(
          onRefresh: () {
            bloc.add(DoctorDayRequested(bloc.currentDate));
            return bloc.stream.firstWhere((s) => s is! DoctorDayLoading);
          },
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
            children: [
              _Header(
                title: state is DoctorDayLoaded && !state.day.isToday
                    ? "Dr. ${doctor.lastName}'s day"
                    : '${_greeting()}, Dr. ${doctor.lastName}',
                date: bloc.currentDate,
                onPrevious: () => bloc.add(const DoctorDayShifted(-1)),
                onNext: () => bloc.add(const DoctorDayShifted(1)),
                // Only offer "Today" when looking at (or loading) another day.
                onToday: (bloc.currentDate ?? Dates.todayIso()) == Dates.todayIso()
                    ? null
                    : () => bloc.add(const DoctorDayRequested()),
              ),
              const SizedBox(height: 16),
              ...switch (state) {
                DoctorDayLoading() => [
                    const Padding(
                      padding: EdgeInsets.only(top: 80),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  ],
                DoctorDayError(:final message, :final date) => [
                    MessageView(
                      icon: Icons.cloud_off_rounded,
                      title: "Couldn't load the day",
                      message: message,
                      actionLabel: 'Try again',
                      onAction: () => bloc.add(DoctorDayRequested(date)),
                    ),
                  ],
                DoctorDayLoaded(:final day, :final busyId) =>
                  _dayContent(context, day, busyId, bloc),
              },
            ],
          ),
        );
      },
    );
  }

  List<Widget> _dayContent(BuildContext context, DoctorDay day, String? busyId, DoctorDayBloc bloc) {
    final text = Theme.of(context).textTheme;
    final next = day.isToday ? day.nextPatient : null;
    void setStatus(QueuePatient p, String status) =>
        bloc.add(PatientStatusChanged(p.id, status, p.fullName));

    Widget sectionTitle(String title) => Padding(
          padding: const EdgeInsets.only(top: 22, bottom: 10),
          child: Text(title, style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
        );

    return [
      StatTiles(stats: day.stats),
      if (next != null) ...[
        const SizedBox(height: 16),
        NextPatientCard(
          patient: next,
          busy: busyId == next.id,
          onStart: () => _openVisit(context, next.id),
          onNoShow: () => setStatus(next, 'No-show'),
        ),
      ],
      sectionTitle('Schedule'),
      if (day.patients.isEmpty)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Text('No appointments on this day.',
                textAlign: TextAlign.center, style: text.bodyMedium?.copyWith(color: AppColors.ink500)),
          ),
        )
      else
        for (final p in day.patients)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: QueueTile(
              patient: p,
              busy: busyId == p.id,
              onAccept: () => setStatus(p, 'Accepted'),
              onStart: () => _openVisit(context, p.id),
              onNoShow: () => setStatus(p, 'No-show'),
              onOpen: () => _openVisit(context, p.id),
            ),
          ),
      if (day.followUps.isNotEmpty) ...[
        sectionTitle('Follow-ups due (${day.followUps.length})'),
        Text('Patients you asked to come back around now who haven\'t booked yet.',
            style: text.bodySmall?.copyWith(color: AppColors.ink500)),
        const SizedBox(height: 10),
        for (final f in day.followUps)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: FollowUpTile(
              followUp: f,
              onCall: f.phone.isEmpty ? null : () => openDialer(f.phone),
            ),
          ),
      ],
    ];
  }
}

class _Header extends StatelessWidget {
  const _Header({
    required this.title,
    required this.date,
    required this.onPrevious,
    required this.onNext,
    required this.onToday,
  });

  final String title;
  final String? date;
  final VoidCallback onPrevious;
  final VoidCallback onNext;
  final VoidCallback? onToday; // null when already on today

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: text.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        Row(
          children: [
            IconButton.outlined(
              tooltip: 'Previous day',
              onPressed: onPrevious,
              icon: const Icon(Icons.chevron_left_rounded),
            ),
            Expanded(
              child: Text(
                date == null || date!.length != 10 ? 'Today' : Dates.long(date!),
                textAlign: TextAlign.center,
                style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700, color: AppColors.ink700),
              ),
            ),
            if (onToday != null)
              TextButton(onPressed: onToday, child: const Text('Today')),
            IconButton.outlined(
              tooltip: 'Next day',
              onPressed: onNext,
              icon: const Icon(Icons.chevron_right_rounded),
            ),
          ],
        ),
      ],
    );
  }
}
