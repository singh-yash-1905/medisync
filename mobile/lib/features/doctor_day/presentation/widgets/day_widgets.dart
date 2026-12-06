import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../appointments/presentation/widgets/status_chip.dart';
import '../../data/doctor_day_model.dart';

/// Four small number tiles: Patients, Seen, Waiting, To confirm.
class StatTiles extends StatelessWidget {
  const StatTiles({super.key, required this.stats});

  final DayStats stats;

  @override
  Widget build(BuildContext context) {
    final tiles = [
      ('Patients', stats.total, Icons.groups_rounded, AppColors.brand600),
      ('Seen', stats.seen, Icons.how_to_reg_rounded, AppColors.success),
      ('Waiting', stats.waiting, Icons.schedule_rounded, const Color(0xFF0284C7)),
      ('To confirm', stats.toConfirm, Icons.event_available_rounded, const Color(0xFFD97706)),
    ];
    final text = Theme.of(context).textTheme;
    return Row(
      children: [
        for (final (i, (label, value, icon, color)) in tiles.indexed) ...[
          if (i > 0) const SizedBox(width: 8),
          Expanded(
            child: Card(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 6),
                child: Column(
                  children: [
                    Icon(icon, size: 20, color: color),
                    const SizedBox(height: 4),
                    Text('$value', style: text.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                    Text(label,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: text.labelSmall?.copyWith(color: AppColors.ink500)),
                  ],
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

/// The highlighted "who's next" card with the main actions.
class NextPatientCard extends StatelessWidget {
  const NextPatientCard({
    super.key,
    required this.patient,
    required this.busy,
    required this.onStart,
    required this.onNoShow,
  });

  final QueuePatient patient;
  final bool busy;
  final VoidCallback onStart;
  final VoidCallback onNoShow;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(18),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.brand600, AppColors.brand800],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'NEXT PATIENT${patient.time.isEmpty ? '' : ' · ${Dates.time(patient.time)}'}',
            style: text.labelMedium?.copyWith(
                color: Colors.white70, fontWeight: FontWeight.w700, letterSpacing: 0.8),
          ),
          const SizedBox(height: 6),
          Text(patient.fullName,
              style: text.headlineSmall?.copyWith(color: Colors.white, fontWeight: FontWeight.w800)),
          const SizedBox(height: 2),
          Text(patient.summary, style: text.bodyMedium?.copyWith(color: Colors.white70)),
          if (patient.allergies != null) ...[
            const SizedBox(height: 10),
            _AllergyPill(patient.allergies!, onDark: true),
          ],
          if (patient.lastDiagnosis != null) ...[
            const SizedBox(height: 10),
            Text(
              'Last visit${patient.lastVisitDate == null ? '' : ' ${Dates.short(patient.lastVisitDate!)}'}: '
              '${patient.lastDiagnosis}',
              style: text.bodyMedium?.copyWith(color: Colors.white),
            ),
          ],
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: FilledButton.icon(
                  onPressed: busy ? null : onStart,
                  style: FilledButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: AppColors.brand800,
                  ),
                  icon: const Icon(Icons.medical_services_rounded),
                  label: const Text('Start visit'),
                ),
              ),
              const SizedBox(width: 10),
              OutlinedButton(
                onPressed: busy ? null : onNoShow,
                style: OutlinedButton.styleFrom(
                  foregroundColor: Colors.white,
                  side: const BorderSide(color: Colors.white54),
                  minimumSize: const Size(0, 52),
                ),
                child: const Text("Didn't come"),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// One row of the day's schedule with the action that fits its status.
class QueueTile extends StatelessWidget {
  const QueueTile({
    super.key,
    required this.patient,
    required this.busy,
    required this.onAccept,
    required this.onStart,
    required this.onNoShow,
    required this.onOpen,
  });

  final QueuePatient patient;
  final bool busy;
  final VoidCallback onAccept;
  final VoidCallback onStart;
  final VoidCallback onNoShow;
  final VoidCallback onOpen; // view / edit the prescription of a seen patient

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final p = patient;
    final dimmed = p.status == 'No-show';

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 64,
                  child: Text(p.time.isEmpty ? '—' : Dates.time(p.time),
                      style: text.titleSmall?.copyWith(
                          fontWeight: FontWeight.w800,
                          color: dimmed ? AppColors.ink300 : AppColors.brand700)),
                ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(p.fullName,
                          style: text.titleMedium?.copyWith(
                              fontWeight: FontWeight.w700,
                              color: dimmed ? AppColors.ink500 : AppColors.ink900)),
                      Text(p.summary, style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                      if (p.allergies != null) ...[
                        const SizedBox(height: 6),
                        _AllergyPill(p.allergies!),
                      ],
                    ],
                  ),
                ),
                StatusChip(p.status, forStaff: true),
              ],
            ),
            if (_hasActions) ...[
              const SizedBox(height: 10),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: busy
                    ? const [
                        Padding(
                          padding: EdgeInsets.all(8),
                          child: SizedBox(
                              width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)),
                        ),
                      ]
                    : _actions(),
              ),
            ],
          ],
        ),
      ),
    );
  }

  bool get _hasActions => const ['Pending', 'Accepted', 'Completed'].contains(patient.status);

  List<Widget> _actions() => switch (patient.status) {
        'Pending' => [
            FilledButton.tonal(
              onPressed: onAccept,
              style: FilledButton.styleFrom(minimumSize: const Size(0, 40)),
              child: const Text('Confirm'),
            ),
          ],
        'Accepted' => [
            TextButton(onPressed: onNoShow, child: const Text("Didn't come")),
            const SizedBox(width: 6),
            FilledButton(
              onPressed: onStart,
              style: FilledButton.styleFrom(minimumSize: const Size(0, 40)),
              child: const Text('Start visit'),
            ),
          ],
        'Completed' => [
            OutlinedButton.icon(
              onPressed: onOpen,
              style: OutlinedButton.styleFrom(minimumSize: const Size(0, 40)),
              icon: const Icon(Icons.description_outlined, size: 18),
              label: const Text('Prescription'),
            ),
          ],
        _ => const [],
      };
}

/// A patient due back for a follow-up, with tap-to-call.
class FollowUpTile extends StatelessWidget {
  const FollowUpTile({super.key, required this.followUp, required this.onCall});

  final FollowUp followUp;
  final VoidCallback? onCall;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final f = followUp;
    return Card(
      child: ListTile(
        leading: InitialsAvatar(
          initials: f.name.split(' ').where((w) => w.isNotEmpty).take(2).map((w) => w[0]).join().toUpperCase(),
          radius: 20,
        ),
        title: Text(f.name, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(
          '${f.diagnosis}\n${f.overdue ? 'Was due' : 'Due'} ${f.followUpDate.length == 10 ? Dates.short(f.followUpDate) : f.followUpDate}',
          style: text.bodySmall?.copyWith(color: f.overdue ? AppColors.error : AppColors.ink500),
        ),
        isThreeLine: true,
        trailing: onCall == null
            ? null
            : IconButton.filledTonal(
                tooltip: 'Call ${f.name}',
                onPressed: onCall,
                icon: const Icon(Icons.call_rounded),
              ),
      ),
    );
  }
}

class _AllergyPill extends StatelessWidget {
  const _AllergyPill(this.allergies, {this.onDark = false});

  final String allergies;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: onDark ? Colors.white : const Color(0xFFFFF7E6),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.warning_amber_rounded, size: 15, color: Color(0xFFB45309)),
          const SizedBox(width: 5),
          Flexible(
            child: Text('Allergy: $allergies',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                    color: Color(0xFF92400E), fontSize: 12, fontWeight: FontWeight.w700)),
          ),
        ],
      ),
    );
  }
}
