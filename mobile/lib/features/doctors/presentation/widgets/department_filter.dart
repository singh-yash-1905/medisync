import 'package:flutter/material.dart';

import '../../../../core/constants/departments.dart';
import '../../../../core/theme/app_colors.dart';

/// Horizontal row of department chips; "All" plus one per department.
class DepartmentFilter extends StatelessWidget {
  const DepartmentFilter({super.key, required this.selected, required this.onSelected});

  final String? selected;
  final ValueChanged<String?> onSelected;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 44,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20),
        children: [
          _chip(label: 'All', icon: Icons.apps_rounded, value: null),
          for (final d in departments) _chip(label: d.name, icon: d.icon, value: d.name),
        ],
      ),
    );
  }

  Widget _chip({required String label, required IconData icon, required String? value}) {
    final isSelected = selected == value;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        avatar: Icon(icon, size: 18, color: isSelected ? AppColors.brand700 : AppColors.ink500),
        showCheckmark: false,
        selected: isSelected,
        onSelected: (_) => onSelected(value),
      ),
    );
  }
}
