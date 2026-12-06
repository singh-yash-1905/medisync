import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/utils/phone.dart';
import '../../../appointments/data/appointment_model.dart';
import '../../../appointments/presentation/widgets/status_chip.dart';

/// Status filters with live counts. `null` = all.
class StatusFilterBar extends StatelessWidget {
  const StatusFilterBar({super.key, required this.stats, required this.selected, required this.onSelected});

  final Map<String, int> stats;
  final String? selected;
  final ValueChanged<String?> onSelected;

  static const _filters = [
    (null, 'All', 'total'),
    ('Pending', 'To confirm', 'Pending'),
    ('Accepted', 'Confirmed', 'Accepted'),
    ('Completed', 'Seen', 'Completed'),
    ('No-show', 'No-show', 'No-show'),
    ('Cancelled', 'Cancelled', 'Cancelled'),
    ('Rejected', 'Declined', 'Rejected'),
  ];

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 44,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        children: [
          for (final (status, label, statKey) in _filters)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                label: Text('$label  ${stats[statKey] ?? 0}'),
                showCheckmark: false,
                selected: selected == status,
                onSelected: (_) => onSelected(status),
              ),
            ),
        ],
      ),
    );
  }
}

class DeskAppointmentTile extends StatelessWidget {
  const DeskAppointmentTile({super.key, required this.appointment, required this.busy, required this.onTap});

  final AppointmentModel appointment;
  final bool busy;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final a = appointment;
    final date = a.date.length == 10 ? Dates.parse(a.date) : null;

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: busy ? null : onTap,
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              Container(
                width: 52,
                padding: const EdgeInsets.symmetric(vertical: 6),
                decoration: BoxDecoration(color: AppColors.brand50, borderRadius: BorderRadius.circular(10)),
                child: Column(
                  children: [
                    Text(date == null ? '--' : DateFormat('d').format(date),
                        style: text.titleMedium?.copyWith(fontWeight: FontWeight.w800, color: AppColors.brand800)),
                    Text(date == null ? '' : DateFormat('MMM').format(date).toUpperCase(),
                        style: text.labelSmall?.copyWith(color: AppColors.brand700, fontWeight: FontWeight.w700)),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(a.patientName,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                    Text('${a.doctorName} · ${a.department}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: text.bodySmall?.copyWith(color: AppColors.ink700)),
                    Text(
                      [if (a.time.isNotEmpty) Dates.time(a.time), a.bookedOnline ? 'Online' : 'Front desk'].join(' · '),
                      style: text.bodySmall?.copyWith(color: AppColors.ink500),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              busy
                  ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
                  : StatusChip(a.status, forStaff: true),
            ],
          ),
        ),
      ),
    );
  }
}

/// Bottom sheet with the appointment's details, contact buttons and the
/// status changes that make sense now. Returns the chosen status, or null.
Future<String?> showAppointmentSheet(BuildContext context, AppointmentModel a) {
  final actions = switch (a.status) {
    'Pending' => [('Accepted', 'Confirm', Icons.check_rounded), ('Rejected', 'Decline', Icons.block_rounded)],
    'Accepted' => [('No-show', "Didn't come", Icons.person_off_outlined), ('Cancelled', 'Cancel visit', Icons.event_busy_rounded)],
    _ => <(String, String, IconData)>[],
  };

  return showModalBottomSheet<String>(
    context: context,
    showDragHandle: true,
    isScrollControlled: true,
    builder: (sheetContext) {
      final text = Theme.of(sheetContext).textTheme;
      Widget row(IconData icon, String value) => Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Row(
              children: [
                Icon(icon, size: 18, color: AppColors.ink500),
                const SizedBox(width: 10),
                Expanded(child: Text(value, style: text.bodyMedium)),
              ],
            ),
          );

      return SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(a.patientName,
                        style: text.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                  ),
                  StatusChip(a.status, forStaff: true),
                ],
              ),
              const SizedBox(height: 14),
              row(Icons.event_rounded,
                  [if (a.date.length == 10) Dates.long(a.date), if (a.time.isNotEmpty) Dates.time(a.time)].join(' · ')),
              row(Icons.medical_services_outlined, '${a.doctorName} · ${a.department}'),
              row(Icons.storefront_outlined, a.bookedOnline ? 'Booked online by the patient' : 'Booked at the front desk'),
              const SizedBox(height: 6),
              Row(
                children: [
                  if (a.phone.isNotEmpty)
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => openDialer(a.phone),
                        icon: const Icon(Icons.call_rounded),
                        label: const Text('Call'),
                      ),
                    ),
                  if (a.phone.isNotEmpty && a.email.isNotEmpty) const SizedBox(width: 10),
                  if (a.email.isNotEmpty)
                    Expanded(
                      child: OutlinedButton.icon(
                        onPressed: () => openEmail(a.email, subject: 'Your MediSync appointment'),
                        icon: const Icon(Icons.mail_outline_rounded),
                        label: const Text('Email'),
                      ),
                    ),
                ],
              ),
              if (actions.isNotEmpty) ...[
                const SizedBox(height: 18),
                Text('Change status', style: text.labelLarge?.copyWith(color: AppColors.ink500)),
                const SizedBox(height: 8),
                Row(
                  children: [
                    for (final (i, (status, label, icon)) in actions.indexed) ...[
                      if (i > 0) const SizedBox(width: 10),
                      Expanded(
                        child: i == 0
                            ? FilledButton.icon(
                                onPressed: () => Navigator.pop(sheetContext, status),
                                icon: Icon(icon),
                                label: Text(label),
                              )
                            : OutlinedButton.icon(
                                onPressed: () => Navigator.pop(sheetContext, status),
                                style: OutlinedButton.styleFrom(foregroundColor: AppColors.error),
                                icon: Icon(icon),
                                label: Text(label),
                              ),
                      ),
                    ],
                  ],
                ),
              ],
            ],
          ),
        ),
      );
    },
  );
}
