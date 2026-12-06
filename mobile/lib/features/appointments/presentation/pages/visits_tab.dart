import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/utils/dates.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../prescriptions/presentation/pages/prescription_screen.dart';
import '../../data/appointment_model.dart';
import '../bloc/visits_bloc.dart';
import '../bloc/visits_event.dart';
import '../bloc/visits_state.dart';
import '../widgets/appointment_card.dart';

/// The patient's visits: Upcoming (can cancel) and Past (can open prescriptions).
class VisitsTab extends StatefulWidget {
  const VisitsTab({super.key, required this.onBook});

  final VoidCallback onBook;

  @override
  State<VisitsTab> createState() => _VisitsTabState();
}

class _VisitsTabState extends State<VisitsTab> {
  // Which list is showing is pure UI state: no other screen cares, so it
  // lives in the widget, not in the BLoC.
  bool _showPast = false;

  Future<void> _confirmCancel(AppointmentModel a) async {
    final yes = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Cancel this visit?'),
        content: Text('${a.doctorName} on ${Dates.long(a.date)}'
            '${a.time.isEmpty ? '' : ' at ${Dates.time(a.time)}'}. '
            'The time will be freed for other patients.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Keep it')),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Cancel visit'),
          ),
        ],
      ),
    );
    if (yes == true && mounted) {
      context.read<VisitsBloc>().add(VisitCancelRequested(a.id));
    }
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<VisitsBloc, VisitsState>(
      listenWhen: (_, current) => current is VisitsLoaded && current.message != null,
      listener: (context, state) => ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text((state as VisitsLoaded).message!))),
      builder: (context, state) {
        final bloc = context.read<VisitsBloc>();

        return switch (state) {
          VisitsInitial() || VisitsLoading() => const Center(child: CircularProgressIndicator()),
          VisitsError(:final message) => MessageView(
              icon: Icons.cloud_off_rounded,
              title: "Couldn't load your visits",
              message: message,
              actionLabel: 'Try again',
              onAction: () => bloc.add(const VisitsRequested()),
            ),
          VisitsLoaded() => _buildList(state, bloc),
        };
      },
    );
  }

  Widget _buildList(VisitsLoaded state, VisitsBloc bloc) {
    final upcoming = state.upcoming;
    final past = state.past;
    final list = _showPast ? past : upcoming;

    return RefreshIndicator(
      onRefresh: () {
        bloc.add(const VisitsRequested());
        return bloc.stream.firstWhere((s) => s is! VisitsLoading);
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 96),
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          SegmentedButton<bool>(
            showSelectedIcon: false,
            segments: [
              ButtonSegment(value: false, label: Text('Upcoming (${upcoming.length})')),
              ButtonSegment(value: true, label: Text('Past (${past.length})')),
            ],
            selected: {_showPast},
            onSelectionChanged: (s) => setState(() => _showPast = s.first),
          ),
          const SizedBox(height: 16),
          if (list.isEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 40),
              child: MessageView(
                icon: _showPast ? Icons.history_rounded : Icons.event_available_rounded,
                title: _showPast ? 'No past visits yet' : 'No upcoming visits',
                message: _showPast
                    ? 'Your completed visits and prescriptions will appear here.'
                    : 'Book a time with a doctor in a few taps.',
                actionLabel: _showPast ? null : 'Book a visit',
                onAction: _showPast ? null : widget.onBook,
              ),
            )
          else
            for (final a in list)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: AppointmentCard(
                  appointment: a,
                  cancelling: state.cancellingId == a.id,
                  onCancel: a.canCancel ? () => _confirmCancel(a) : null,
                  onViewPrescription: a.hasPrescription
                      ? () => PrescriptionScreen.open(context, appointmentId: a.id)
                      : null,
                ),
              ),
        ],
      ),
    );
  }
}
