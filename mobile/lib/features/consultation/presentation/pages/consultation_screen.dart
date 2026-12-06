import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/repository/prescription_repo/prescription_repository.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../appointments/presentation/widgets/status_chip.dart';
import '../../data/consultation_models.dart';
import '../cubit/consultation_cubit.dart';
import '../widgets/medicine_editor.dart';

/// The doctor sees the patient and writes the prescription. Returns the
/// server's message when saved (the visit is then "Completed"), else null.
class ConsultationScreen extends StatelessWidget {
  const ConsultationScreen({super.key});

  static Future<String?> open(BuildContext context, {required String appointmentId}) {
    return Navigator.of(context).push<String>(MaterialPageRoute(
      builder: (_) => BlocProvider(
        create: (context) =>
            ConsultationCubit(context.read<PrescriptionRepository>(), appointmentId)..load(),
        child: const ConsultationScreen(),
      ),
    ));
  }

  @override
  Widget build(BuildContext context) => const _ConsultationView();
}

class _ConsultationView extends StatefulWidget {
  const _ConsultationView();

  @override
  State<_ConsultationView> createState() => _ConsultationViewState();
}

class _ConsultationViewState extends State<_ConsultationView> {
  final _formKey = GlobalKey<FormState>();
  final _vitals = {for (final k in PrescriptionDraft.vitalKeys) k: TextEditingController()};
  final _allergies = TextEditingController();
  final _complaints = TextEditingController();
  final _diagnosis = TextEditingController();
  final _advice = TextEditingController();
  final _medicines = <MedicineRowControllers>[];
  String? _followUpDate;
  bool _filled = false;

  @override
  void dispose() {
    for (final c in [..._vitals.values, _allergies, _complaints, _diagnosis, _advice]) {
      c.dispose();
    }
    for (final m in _medicines) {
      m.dispose();
    }
    super.dispose();
  }

  /// Fill the form once the data arrives: the saved prescription when
  /// editing, otherwise just the allergies already on record.
  void _fill(Consultation data) {
    if (_filled) return;
    _filled = true;
    final draft = data.existing;
    if (draft != null) {
      _setFrom(draft, overwrite: true);
    } else {
      _allergies.text = data.knownAllergies;
      _medicines.add(MedicineRowControllers());
    }
  }

  void _setFrom(PrescriptionDraft d, {required bool overwrite}) {
    void put(TextEditingController c, String value) {
      if (overwrite || c.text.trim().isEmpty) c.text = value;
    }

    // Vitals, complaints and follow-up belong to one visit: restored when
    // editing it, never copied from an older visit.
    if (overwrite) {
      d.vitals.forEach((k, v) => _vitals[k]?.text = v);
      _complaints.text = d.complaints;
      _followUpDate = d.followUpDate;
    }
    put(_allergies, d.allergies);
    put(_diagnosis, d.diagnosis);
    put(_advice, d.advice);
    if (d.medicines.isNotEmpty) {
      for (final m in _medicines) {
        m.dispose();
      }
      _medicines
        ..clear()
        ..addAll(d.medicines.map(MedicineRowControllers.new));
    }
  }

  /// "Copy last prescription": most repeat visits (BP, diabetes, thyroid...)
  /// continue the same medicines. Fills empty fields and replaces medicines.
  void _copyLast(HistoryVisit visit) {
    setState(() => _setFrom(visit.draft!, overwrite: false));
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(const SnackBar(content: Text('Copied from the last visit. Check and adjust before saving.')));
  }

  void _save() {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    context.read<ConsultationCubit>().save(PrescriptionDraft(
          vitals: {for (final e in _vitals.entries) e.key: e.value.text.trim()},
          allergies: _allergies.text.trim(),
          complaints: _complaints.text.trim(),
          diagnosis: _diagnosis.text.trim(),
          medicines: [for (final m in _medicines) m.toDraft()],
          advice: _advice.text.trim(),
          followUpDate: _followUpDate,
        ));
  }

  Future<void> _pickFollowUp() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      firstDate: now,
      lastDate: now.add(const Duration(days: 365)),
      initialDate: _followUpDate == null ? now.add(const Duration(days: 7)) : Dates.parse(_followUpDate!),
      helpText: 'Follow-up visit',
    );
    if (picked != null) setState(() => _followUpDate = Dates.iso(picked));
  }

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<ConsultationCubit, ConsultationState>(
      listener: (context, state) {
        if (state.status == ConsultationStatus.ready && state.data != null) {
          setState(() => _fill(state.data!));
        }
        if (state.saveStatus == SaveStatus.saved) {
          Navigator.of(context).pop(state.message);
        } else if (state.saveStatus == SaveStatus.failed && state.message != null) {
          ScaffoldMessenger.of(context)
            ..hideCurrentSnackBar()
            ..showSnackBar(SnackBar(content: Text(state.message!)));
        }
      },
      builder: (context, state) {
        final data = state.data;
        return Scaffold(
          appBar: AppBar(title: Text(data == null ? 'Visit' : data.visit.patientName)),
          body: switch (state.status) {
            ConsultationStatus.loading => const Center(child: CircularProgressIndicator()),
            ConsultationStatus.failure => MessageView(
                icon: Icons.cloud_off_rounded,
                title: "Couldn't open this visit",
                message: state.message ?? 'Please try again.',
                actionLabel: 'Try again',
                onAction: () => context.read<ConsultationCubit>().load(),
              ),
            ConsultationStatus.ready => _form(data!),
          },
          bottomNavigationBar: state.status == ConsultationStatus.ready
              ? _SaveBar(
                  editing: data!.existing != null,
                  saving: state.saveStatus == SaveStatus.saving,
                  onSave: _save,
                )
              : null,
        );
      },
    );
  }

  Widget _form(Consultation data) {
    final text = Theme.of(context).textTheme;
    const gap = SizedBox(height: 12);
    final last = data.lastWithPrescription;

    Widget section(String title, {String? hint}) => Padding(
          padding: const EdgeInsets.only(top: 22, bottom: 10),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(title, style: text.titleMedium?.copyWith(fontWeight: FontWeight.w700)),
              if (hint != null) ...[
                const SizedBox(width: 8),
                Flexible(
                  child: Text(hint, style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                ),
              ],
            ],
          ),
        );

    return Form(
      key: _formKey,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
        children: [
          _PatientCard(visit: data.visit, editing: data.existing != null),
          if (data.history.isNotEmpty) ...[
            gap,
            _HistoryCard(
              history: data.history,
              onCopyLast: last == null ? null : () => _copyLast(last),
            ),
          ],
          section('Vitals', hint: 'optional'),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 2.6,
            children: [
              _vitalField('bloodPressure', 'BP', '120/80'),
              _vitalField('pulse', 'Pulse', '72 bpm'),
              _vitalField('temperature', 'Temp', '98.6 °F'),
              _vitalField('weight', 'Weight', '68 kg'),
            ],
          ),
          section('Notes'),
          TextFormField(
            controller: _allergies,
            decoration: const InputDecoration(
              labelText: 'Allergies',
              hintText: 'None known',
              prefixIcon: Icon(Icons.warning_amber_rounded, color: Color(0xFFB45309)),
            ),
          ),
          gap,
          TextFormField(
            controller: _complaints,
            minLines: 1,
            maxLines: 4,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'Complaints', hintText: 'What the patient reports'),
          ),
          gap,
          TextFormField(
            controller: _diagnosis,
            minLines: 1,
            maxLines: 4,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'Diagnosis *'),
            validator: (v) => (v ?? '').trim().isEmpty ? 'Please enter a diagnosis' : null,
          ),
          section('Medicines', hint: 'use generic names (NMC)'),
          for (final (i, row) in _medicines.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: MedicineEditor(
                key: ObjectKey(row),
                index: i + 1,
                row: row,
                onRemove: () => setState(() {
                  _medicines.remove(row);
                  row.dispose();
                }),
              ),
            ),
          OutlinedButton.icon(
            onPressed: _medicines.length >= 20
                ? null
                : () => setState(() => _medicines.add(MedicineRowControllers())),
            icon: const Icon(Icons.add_rounded),
            label: const Text('Add medicine'),
          ),
          section('Advice', hint: 'diet, rest, tests'),
          TextFormField(
            controller: _advice,
            minLines: 2,
            maxLines: 5,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(hintText: 'e.g. Low-salt diet, walk 30 minutes daily'),
          ),
          section('Follow-up'),
          _FollowUpPicker(
            value: _followUpDate,
            onChanged: (date) => setState(() => _followUpDate = date),
            onPickDate: _pickFollowUp,
          ),
        ],
      ),
    );
  }

  Widget _vitalField(String key, String label, String hint) => TextFormField(
        controller: _vitals[key],
        decoration: InputDecoration(labelText: label, hintText: hint),
      );
}

class _PatientCard extends StatelessWidget {
  const _PatientCard({required this.visit, required this.editing});

  final VisitInfo visit;
  final bool editing;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final details = [
      if (visit.age != null) '${visit.age} yrs',
      if (visit.gender.isNotEmpty) visit.gender,
      if (visit.date.length >= 10) Dates.long(visit.date),
      if (visit.time.isNotEmpty) Dates.time(visit.time),
    ].join(' · ');

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(visit.patientName,
                      style: text.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                ),
                StatusChip(visit.status, forStaff: true),
              ],
            ),
            const SizedBox(height: 4),
            Text(details, style: text.bodyMedium?.copyWith(color: AppColors.ink500)),
            if (editing) ...[
              const SizedBox(height: 10),
              Text('Editing the saved prescription.',
                  style: text.bodySmall?.copyWith(color: AppColors.brand700, fontWeight: FontWeight.w600)),
            ],
          ],
        ),
      ),
    );
  }
}

/// Earlier visits, folded by default. Shows what was found and given before.
class _HistoryCard extends StatelessWidget {
  const _HistoryCard({required this.history, required this.onCopyLast});

  final List<HistoryVisit> history;
  final VoidCallback? onCopyLast;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          ExpansionTile(
            leading: const Icon(Icons.history_rounded, color: AppColors.brand600),
            title: Text('Earlier visits (${history.length})',
                style: const TextStyle(fontWeight: FontWeight.w700)),
            shape: const Border(),
            // Left-align the visits (ExpansionTile centres its children by default).
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            expandedAlignment: Alignment.centerLeft,
            childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            children: [
              for (final v in history.take(10))
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${v.date.length >= 10 ? Dates.long(v.date) : v.date} · Dr. ${v.doctor}',
                        style: text.labelLarge?.copyWith(fontWeight: FontWeight.w700),
                      ),
                      if (v.prescription case final p?) ...[
                        Text(p.diagnosis, style: text.bodyMedium),
                        if (p.medicines.isNotEmpty)
                          Text(
                            p.medicines
                                .map((m) => [m.name, m.dosage, m.frequency].whereType<String>().join(' '))
                                .join(' · '),
                            style: text.bodySmall?.copyWith(color: AppColors.ink500),
                          ),
                      ] else
                        Text(v.status == 'Completed' ? 'No prescription written' : v.status,
                            style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                    ],
                  ),
                ),
            ],
          ),
          if (onCopyLast != null)
            Padding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
              child: FilledButton.tonalIcon(
                onPressed: onCopyLast,
                icon: const Icon(Icons.content_copy_rounded, size: 18),
                label: const Text('Copy last prescription'),
              ),
            ),
        ],
      ),
    );
  }
}

class _FollowUpPicker extends StatelessWidget {
  const _FollowUpPicker({required this.value, required this.onChanged, required this.onPickDate});

  final String? value;
  final ValueChanged<String?> onChanged;
  final VoidCallback onPickDate;

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    String inDays(int days) => Dates.iso(DateTime(now.year, now.month, now.day + days));
    final quick = [('1 week', inDays(7)), ('2 weeks', inDays(14)), ('1 month', inDays(30))];
    final isQuick = quick.any((q) => q.$2 == value);

    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        ChoiceChip(
          label: const Text('None'),
          showCheckmark: false,
          selected: value == null,
          onSelected: (_) => onChanged(null),
        ),
        for (final (label, date) in quick)
          ChoiceChip(
            label: Text(label),
            showCheckmark: false,
            selected: value == date,
            onSelected: (_) => onChanged(date),
          ),
        ChoiceChip(
          avatar: const Icon(Icons.calendar_month_rounded, size: 18),
          label: Text(value != null && !isQuick ? Dates.long(value!) : 'Pick date'),
          showCheckmark: false,
          selected: value != null && !isQuick,
          onSelected: (_) => onPickDate(),
        ),
      ],
    );
  }
}

class _SaveBar extends StatelessWidget {
  const _SaveBar({required this.editing, required this.saving, required this.onSave});

  final bool editing;
  final bool saving;
  final VoidCallback onSave;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      elevation: 8,
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
          child: FilledButton.icon(
            onPressed: saving ? null : onSave,
            icon: saving
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white),
                  )
                : const Icon(Icons.check_rounded),
            label: Text(editing ? 'Update prescription' : 'Save & complete visit'),
          ),
        ),
      ),
    );
  }
}
