import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../data/booking_models.dart';

/// The day's times grouped into Morning / Afternoon / Evening.
/// Taken or past times are shown but can't be tapped.
class SlotPicker extends StatelessWidget {
  const SlotPicker({super.key, required this.day, required this.selected, required this.onSelected});

  final SlotDay day;
  final String? selected;
  final ValueChanged<String> onSelected;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final groups = [
      ('Morning', Icons.wb_twilight_rounded, day.slots.where((s) => s.time.compareTo('12:00') < 0)),
      ('Afternoon', Icons.wb_sunny_outlined,
          day.slots.where((s) => s.time.compareTo('12:00') >= 0 && s.time.compareTo('17:00') < 0)),
      ('Evening', Icons.nights_stay_outlined, day.slots.where((s) => s.time.compareTo('17:00') >= 0)),
    ];
    final free = day.slots.where((s) => s.available).length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('$free of ${day.slots.length} times free',
            style: text.bodySmall?.copyWith(color: AppColors.ink500)),
        for (final (label, icon, slots) in groups)
          if (slots.isNotEmpty) ...[
            const SizedBox(height: 14),
            Row(
              children: [
                Icon(icon, size: 16, color: AppColors.ink500),
                const SizedBox(width: 6),
                Text(label, style: text.labelLarge?.copyWith(color: AppColors.ink700)),
              ],
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final slot in slots)
                  ChoiceChip(
                    label: Text(Dates.time(slot.time)),
                    showCheckmark: false,
                    selected: slot.time == selected,
                    selectedColor: AppColors.brand600,
                    labelStyle: TextStyle(
                      color: slot.time == selected
                          ? Colors.white
                          : slot.available
                              ? AppColors.ink900
                              : AppColors.ink300,
                      fontWeight: FontWeight.w600,
                      decoration: slot.available ? null : TextDecoration.lineThrough,
                    ),
                    onSelected: slot.available ? (_) => onSelected(slot.time) : null,
                  ),
              ],
            ),
          ],
      ],
    );
  }
}
