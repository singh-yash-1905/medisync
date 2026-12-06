import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';

/// Coloured pill for an appointment status. Patients and staff see different
/// words for the same status ("Awaiting confirmation" vs "To confirm").
class StatusChip extends StatelessWidget {
  const StatusChip(this.status, {super.key, this.forStaff = false});

  final String status;
  final bool forStaff;

  static const _amber = (Color(0xFFFFF7E6), Color(0xFFB45309));
  static const _teal = (AppColors.brand50, AppColors.brand700);
  static const _blue = (Color(0xFFEFF6FF), Color(0xFF1D4ED8));
  static const _red = (Color(0xFFFEF2F2), AppColors.error);
  static const _grey = (Color(0xFFF1F5F9), AppColors.ink500);

  (Color, Color, String) get _style => switch (status) {
        'Pending' => (_amber.$1, _amber.$2, forStaff ? 'To confirm' : 'Awaiting confirmation'),
        'Accepted' => (_teal.$1, _teal.$2, forStaff ? 'Waiting' : 'Confirmed'),
        'Completed' => (_blue.$1, _blue.$2, forStaff ? 'Seen' : 'Completed'),
        'Rejected' => (_red.$1, _red.$2, 'Declined'),
        'No-show' => (_grey.$1, _grey.$2, forStaff ? 'No-show' : 'Missed'),
        _ => (_grey.$1, _grey.$2, status), // Cancelled
      };

  @override
  Widget build(BuildContext context) {
    final (background, foreground, label) = _style;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(999)),
      child: Text(label,
          style: TextStyle(color: foreground, fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}
