import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../doctors/data/doctor_model.dart';
import '../bloc/booking_bloc.dart';

/// Next two weeks as tappable day cards, plus "Other date" for later days.
/// Days the doctor doesn't work are greyed out.
class DateStrip extends StatelessWidget {
  const DateStrip({super.key, required this.doctor, required this.selected, required this.onSelected});

  final DoctorModel doctor;
  final String? selected;
  final ValueChanged<String> onSelected;

  static const _quickDays = 14;

  Future<void> _pickOtherDate(BuildContext context) async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final last = today.add(const Duration(days: BookingBloc.daysAhead - 1));
    final initial = selected != null ? Dates.parse(selected!) : today;
    final picked = await showDatePicker(
      context: context,
      firstDate: today,
      lastDate: last,
      initialDate: initial.isBefore(today) || initial.isAfter(last) || doctor.isOffOn(Dates.iso(initial))
          ? Dates.parse(BookingBloc.nextOpenDay(doctor))
          : initial,
      selectableDayPredicate: (day) => !doctor.isOffOn(Dates.iso(day)),
      helpText: 'Choose a day',
    );
    if (picked != null) onSelected(Dates.iso(picked));
  }

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final days = [
      for (var i = 0; i < _quickDays; i++) DateTime(now.year, now.month, now.day + i),
    ];
    final selectedIsLater = selected != null && !days.any((d) => Dates.iso(d) == selected);

    return SizedBox(
      height: 78,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        children: [
          for (final (i, day) in days.indexed)
            _DayCard(
              top: i == 0 ? 'Today' : i == 1 ? 'Tomorrow' : DateFormat('EEE').format(day),
              bottom: DateFormat('d MMM').format(day),
              selected: Dates.iso(day) == selected,
              enabled: !doctor.isOffOn(Dates.iso(day)),
              onTap: () => onSelected(Dates.iso(day)),
            ),
          _DayCard(
            top: selectedIsLater ? DateFormat('EEE').format(Dates.parse(selected!)) : 'Other',
            bottom: selectedIsLater ? Dates.short(selected!) : 'date…',
            icon: Icons.calendar_month_rounded,
            selected: selectedIsLater,
            enabled: true,
            onTap: () => _pickOtherDate(context),
          ),
        ],
      ),
    );
  }
}

class _DayCard extends StatelessWidget {
  const _DayCard({
    required this.top,
    required this.bottom,
    required this.selected,
    required this.enabled,
    required this.onTap,
    this.icon,
  });

  final String top;
  final String bottom;
  final bool selected;
  final bool enabled;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final fg = !enabled
        ? AppColors.ink300
        : selected
            ? Colors.white
            : AppColors.ink900;

    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: Material(
        color: selected ? AppColors.brand600 : AppColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: selected ? AppColors.brand600 : AppColors.border),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: enabled ? onTap : null,
          child: SizedBox(
            width: 74,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                if (icon != null && !selected)
                  Icon(icon, size: 18, color: AppColors.brand600)
                else
                  Text(top,
                      style: text.labelMedium?.copyWith(
                          color: selected ? Colors.white70 : fg, fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                Text(bottom,
                    style: text.titleSmall?.copyWith(color: fg, fontWeight: FontWeight.w800)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
