import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';

/// Coloured pill for an appointment status.
class StatusChip extends StatelessWidget {
  const StatusChip(this.status, {super.key});

  final String status;

  static (Color, Color, String) _style(String status) => switch (status) {
        'Pending' => (const Color(0xFFFFF7E6), const Color(0xFFB45309), 'Awaiting confirmation'),
        'Accepted' => (AppColors.brand50, AppColors.brand700, 'Confirmed'),
        'Completed' => (const Color(0xFFEFF6FF), const Color(0xFF1D4ED8), 'Completed'),
        'Rejected' => (const Color(0xFFFEF2F2), AppColors.error, 'Declined'),
        'No-show' => (const Color(0xFFF1F5F9), AppColors.ink500, 'Missed'),
        _ => (const Color(0xFFF1F5F9), AppColors.ink500, status), // Cancelled
      };

  @override
  Widget build(BuildContext context) {
    final (background, foreground, label) = _style(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(999)),
      child: Text(label,
          style: TextStyle(color: foreground, fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}
