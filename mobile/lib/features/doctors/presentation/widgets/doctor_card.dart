import 'package:flutter/material.dart';

import '../../../../core/constants/departments.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/status_views.dart';
import '../../data/doctor_model.dart';

class DoctorCard extends StatelessWidget {
  const DoctorCard({super.key, required this.doctor, this.onBook});

  final DoctorModel doctor;
  final VoidCallback? onBook; // patients only; staff see no button

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final days = doctor.workingDaysLabel;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            InitialsAvatar(initials: doctor.initials, imageUrl: doctor.avatarUrl, radius: 28),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(doctor.displayName,
                      style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Icon(departmentIcon(doctor.department), size: 16, color: AppColors.brand600),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(doctor.department,
                            style: text.bodyMedium?.copyWith(
                                color: AppColors.brand700, fontWeight: FontWeight.w600)),
                      ),
                    ],
                  ),
                  if (days.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text('Available $days',
                        style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                  ],
                ],
              ),
            ),
            if (onBook != null) ...[
              const SizedBox(width: 8),
              FilledButton.tonal(
                onPressed: onBook,
                style: FilledButton.styleFrom(
                  minimumSize: const Size(0, 40),
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                ),
                child: const Text('Book'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
