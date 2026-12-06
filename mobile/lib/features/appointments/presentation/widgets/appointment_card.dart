import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../../core/constants/departments.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../data/appointment_model.dart';
import 'status_chip.dart';

class AppointmentCard extends StatelessWidget {
  const AppointmentCard({
    super.key,
    required this.appointment,
    this.cancelling = false,
    this.onCancel,
    this.onViewPrescription,
  });

  final AppointmentModel appointment;
  final bool cancelling;
  final VoidCallback? onCancel;
  final VoidCallback? onViewPrescription;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final a = appointment;
    final date = a.date.length == 10 ? Dates.parse(a.date) : null;
    final when = [
      if (date != null) DateFormat('EEE').format(date),
      if (a.time.isNotEmpty) Dates.time(a.time),
    ].join(' · ');
    final hasActions = onCancel != null || onViewPrescription != null;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Calendar-style date tile
                Container(
                  width: 56,
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  decoration: BoxDecoration(
                    color: AppColors.brand50,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    children: [
                      Text(date == null ? '--' : DateFormat('d').format(date),
                          style: text.titleLarge?.copyWith(
                              fontWeight: FontWeight.w800, color: AppColors.brand800, height: 1.1)),
                      Text(date == null ? '' : DateFormat('MMM').format(date).toUpperCase(),
                          style: text.labelSmall?.copyWith(
                              color: AppColors.brand700, fontWeight: FontWeight.w700)),
                    ],
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(a.doctorName,
                          style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          Icon(departmentIcon(a.department), size: 15, color: AppColors.brand600),
                          const SizedBox(width: 5),
                          Flexible(
                            child: Text(a.department,
                                style: text.bodyMedium?.copyWith(color: AppColors.ink700)),
                          ),
                        ],
                      ),
                      if (when.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(when, style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                      ],
                      const SizedBox(height: 8),
                      StatusChip(a.status),
                    ],
                  ),
                ),
              ],
            ),
            if (hasActions) ...[
              const SizedBox(height: 10),
              const Divider(),
              const SizedBox(height: 6),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  if (onCancel != null)
                    cancelling
                        ? const Padding(
                            padding: EdgeInsets.all(10),
                            child: SizedBox(
                                width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2)),
                          )
                        : TextButton(
                            onPressed: onCancel,
                            style: TextButton.styleFrom(foregroundColor: AppColors.error),
                            child: const Text('Cancel visit'),
                          ),
                  if (onViewPrescription != null) ...[
                    const SizedBox(width: 8),
                    FilledButton.tonalIcon(
                      onPressed: onViewPrescription,
                      style: FilledButton.styleFrom(minimumSize: const Size(0, 40)),
                      icon: const Icon(Icons.description_outlined, size: 18),
                      label: const Text('Prescription'),
                    ),
                  ],
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
