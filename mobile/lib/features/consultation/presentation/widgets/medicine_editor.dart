import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../../data/consultation_models.dart';

// Same suggestions as the web dashboard. The doctor can still type anything.
const commonMedicines = [
  'Paracetamol', 'Ibuprofen', 'Amoxicillin', 'Azithromycin', 'Cetirizine', 'Pantoprazole',
  'Omeprazole', 'Metformin', 'Amlodipine', 'Atorvastatin', 'Losartan', 'Aspirin',
  'Ondansetron', 'Domperidone', 'ORS', 'Vitamin D3', 'Calcium + Vitamin D3', 'Salbutamol inhaler',
];
const commonFrequencies = ['1-0-0', '0-0-1', '1-0-1', '1-1-1', '0-1-0', 'SOS'];
const commonInstructions = ['After food', 'Before food', 'At bedtime'];

/// The text controllers for one medicine row. The screen owns a list of these
/// and must call dispose() when a row is removed or the screen closes.
class MedicineRowControllers {
  MedicineRowControllers([MedicineDraft m = const MedicineDraft()])
      : name = TextEditingController(text: m.name),
        dosage = TextEditingController(text: m.dosage),
        frequency = TextEditingController(text: m.frequency),
        duration = TextEditingController(text: m.duration),
        instructions = TextEditingController(text: m.instructions);

  final TextEditingController name;
  final TextEditingController dosage;
  final TextEditingController frequency;
  final TextEditingController duration;
  final TextEditingController instructions;
  final FocusNode nameFocus = FocusNode();

  MedicineDraft toDraft() => MedicineDraft(
        name: name.text,
        dosage: dosage.text,
        frequency: frequency.text,
        duration: duration.text,
        instructions: instructions.text,
      );

  void dispose() {
    for (final c in [name, dosage, frequency, duration, instructions]) {
      c.dispose();
    }
    nameFocus.dispose();
  }
}

class MedicineEditor extends StatelessWidget {
  const MedicineEditor({super.key, required this.index, required this.row, required this.onRemove});

  final int index;
  final MedicineRowControllers row;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    const gap = SizedBox(height: 10);

    return Card(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 6, 6, 14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text('Medicine $index',
                    style: text.labelLarge?.copyWith(color: AppColors.ink500, fontWeight: FontWeight.w700)),
                const Spacer(),
                IconButton(
                  tooltip: 'Remove medicine',
                  onPressed: onRemove,
                  icon: const Icon(Icons.close_rounded, color: AppColors.ink500),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Suggestions appear as you type; any name is allowed.
                  RawAutocomplete<String>(
                    textEditingController: row.name,
                    focusNode: row.nameFocus,
                    optionsBuilder: (value) {
                      final q = value.text.trim().toLowerCase();
                      if (q.isEmpty) return const Iterable<String>.empty();
                      return commonMedicines
                          .where((m) => m.toLowerCase().contains(q) && m.toLowerCase() != q);
                    },
                    fieldViewBuilder: (context, controller, focusNode, onSubmitted) => TextField(
                      controller: controller,
                      focusNode: focusNode,
                      textCapitalization: TextCapitalization.words,
                      decoration: const InputDecoration(labelText: 'Medicine (generic name)'),
                    ),
                    optionsViewBuilder: (context, onSelected, options) => Align(
                      alignment: Alignment.topLeft,
                      child: Material(
                        elevation: 4,
                        borderRadius: BorderRadius.circular(12),
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxHeight: 220, maxWidth: 300),
                          child: ListView(
                            padding: EdgeInsets.zero,
                            shrinkWrap: true,
                            children: [
                              for (final option in options)
                                ListTile(dense: true, title: Text(option), onTap: () => onSelected(option)),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                  gap,
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: row.dosage,
                          decoration: const InputDecoration(labelText: 'Dose', hintText: '500 mg'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: TextField(
                          controller: row.duration,
                          decoration: const InputDecoration(labelText: 'For', hintText: '5 days'),
                        ),
                      ),
                    ],
                  ),
                  gap,
                  TextField(
                    controller: row.frequency,
                    decoration: const InputDecoration(
                      labelText: 'When (morning-afternoon-night)',
                      hintText: '1-0-1',
                    ),
                  ),
                  const SizedBox(height: 6),
                  _QuickPicks(controller: row.frequency, options: commonFrequencies),
                  gap,
                  TextField(
                    controller: row.instructions,
                    decoration: const InputDecoration(labelText: 'Instructions', hintText: 'After food'),
                  ),
                  const SizedBox(height: 6),
                  _QuickPicks(controller: row.instructions, options: commonInstructions),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Small chips under a field: one tap fills it in (faster than typing on a phone).
class _QuickPicks extends StatelessWidget {
  const _QuickPicks({required this.controller, required this.options});

  final TextEditingController controller;
  final List<String> options;

  @override
  Widget build(BuildContext context) {
    // Rebuild the chips when the text changes, so the matching one looks selected.
    return ValueListenableBuilder<TextEditingValue>(
      valueListenable: controller,
      builder: (context, value, _) => Wrap(
        spacing: 6,
        runSpacing: 6,
        children: [
          for (final option in options)
            ChoiceChip(
              label: Text(option),
              visualDensity: VisualDensity.compact,
              showCheckmark: false,
              selected: value.text == option,
              onSelected: (_) => controller.text = option,
            ),
        ],
      ),
    );
  }
}
