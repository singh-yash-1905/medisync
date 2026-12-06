import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/repository/prescription_repo/prescription_repository.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/widgets/status_views.dart';
import '../../data/prescription_model.dart';
import '../cubit/prescription_cubit.dart';

/// A prescription laid out like the printed one: doctor header, vitals,
/// diagnosis, medicines, advice and follow-up.
class PrescriptionScreen extends StatelessWidget {
  const PrescriptionScreen({super.key});

  static Future<void> open(BuildContext context, {required String appointmentId}) {
    return Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => BlocProvider(
        create: (context) =>
            PrescriptionCubit(context.read<PrescriptionRepository>(), appointmentId)..load(),
        child: const PrescriptionScreen(),
      ),
    ));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Prescription')),
      body: BlocBuilder<PrescriptionCubit, PrescriptionState>(
        builder: (context, state) => switch (state) {
          PrescriptionLoading() => const Center(child: CircularProgressIndicator()),
          PrescriptionError(:final message) => MessageView(
              icon: Icons.description_outlined,
              title: "Couldn't open the prescription",
              message: message,
              actionLabel: 'Try again',
              onAction: () => context.read<PrescriptionCubit>().load(),
            ),
          PrescriptionLoaded(:final prescription) => _PrescriptionBody(prescription),
        },
      ),
    );
  }
}

class _PrescriptionBody extends StatelessWidget {
  const _PrescriptionBody(this.p);

  final PrescriptionModel p;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
      children: [
        // Doctor header (the letterhead)
        Container(
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [AppColors.brand600, AppColors.brand800],
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(p.doctorName,
                  style: text.titleLarge?.copyWith(color: Colors.white, fontWeight: FontWeight.w800)),
              if (p.qualifications != null)
                Text(p.qualifications!, style: text.bodyMedium?.copyWith(color: Colors.white70)),
              const SizedBox(height: 6),
              Text(
                [
                  p.department,
                  if (p.registrationNumber != null) 'Reg. No. ${p.registrationNumber}',
                ].join(' · '),
                style: text.bodySmall?.copyWith(color: Colors.white70),
              ),
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 12),
                child: Divider(color: Colors.white24),
              ),
              Row(
                children: [
                  Expanded(child: _HeaderFact(label: 'Patient', value: p.patientName)),
                  _HeaderFact(
                    label: 'Visit',
                    value: p.visitDate.length == 10 ? Dates.long(p.visitDate) : p.visitDate,
                  ),
                ],
              ),
            ],
          ),
        ),
        if (p.vitals.isNotEmpty) ...[
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final MapEntry(:key, :value) in p.vitals.entries)
                Chip(
                  avatar: const Icon(Icons.monitor_heart_outlined, size: 16, color: AppColors.brand600),
                  label: Text('$key  $value'),
                ),
            ],
          ),
        ],
        if (p.allergies != null) ...[
          const SizedBox(height: 14),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFFFF7E6),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFFCD34D)),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.warning_amber_rounded, color: Color(0xFFB45309)),
                const SizedBox(width: 10),
                Expanded(
                  child: Text('Allergies: ${p.allergies}',
                      style: text.bodyMedium?.copyWith(
                          color: const Color(0xFF92400E), fontWeight: FontWeight.w600)),
                ),
              ],
            ),
          ),
        ],
        if (p.complaints != null) _Section(title: 'Complaints', child: Text(p.complaints!)),
        _Section(
          title: 'Diagnosis',
          child: Text(p.diagnosis, style: text.bodyLarge?.copyWith(fontWeight: FontWeight.w700)),
        ),
        _Section(
          title: 'Medicines',
          child: p.medicines.isEmpty
              ? Text('No medicines prescribed.', style: text.bodyMedium?.copyWith(color: AppColors.ink500))
              : Column(
                  children: [
                    for (final (i, m) in p.medicines.indexed) _MedicineTile(index: i + 1, medicine: m),
                  ],
                ),
        ),
        if (p.advice != null) _Section(title: 'Advice', child: Text(p.advice!)),
        if (p.followUpDate != null) ...[
          const SizedBox(height: 18),
          Card(
            color: AppColors.brand50,
            child: ListTile(
              leading: const Icon(Icons.event_repeat_rounded, color: AppColors.brand700),
              title: const Text('Follow-up visit', style: TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text(
                  p.followUpDate!.length == 10 ? Dates.long(p.followUpDate!) : p.followUpDate!),
            ),
          ),
        ],
        const SizedBox(height: 24),
        Text(
          'Issued through MediSync. Show this screen to your pharmacist.',
          textAlign: TextAlign.center,
          style: text.bodySmall?.copyWith(color: AppColors.ink500),
        ),
      ],
    );
  }
}

class _HeaderFact extends StatelessWidget {
  const _HeaderFact({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: text.labelSmall?.copyWith(color: Colors.white60)),
        Text(value,
            style: text.bodyMedium?.copyWith(color: Colors.white, fontWeight: FontWeight.w700)),
      ],
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title.toUpperCase(),
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: AppColors.ink500, fontWeight: FontWeight.w700, letterSpacing: 0.8)),
          const SizedBox(height: 8),
          child,
        ],
      ),
    );
  }
}

class _MedicineTile extends StatelessWidget {
  const _MedicineTile({required this.index, required this.medicine});

  final int index;
  final MedicineModel medicine;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final m = medicine;
    final details = [m.frequencyLabel, m.duration].whereType<String>().toList();

    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CircleAvatar(
                radius: 14,
                backgroundColor: AppColors.brand100,
                child: Text('$index',
                    style: const TextStyle(
                        fontSize: 12, fontWeight: FontWeight.w800, color: AppColors.brand800)),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      [m.name, if (m.dosage != null) m.dosage].join('  '),
                      style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700),
                    ),
                    if (details.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(details.join(' · '),
                          style: text.bodyMedium?.copyWith(color: AppColors.brand700)),
                    ],
                    if (m.instructions != null) ...[
                      const SizedBox(height: 2),
                      Text(m.instructions!,
                          style: text.bodySmall?.copyWith(
                              color: AppColors.ink500, fontStyle: FontStyle.italic)),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
