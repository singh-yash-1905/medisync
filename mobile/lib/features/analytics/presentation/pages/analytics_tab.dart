import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:intl/intl.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/widgets/status_views.dart';
import '../../data/analytics_models.dart';
import '../cubit/analytics_cubit.dart';
import '../widgets/analytics_widgets.dart';

/// The admin's clinic overview for the last 7, 30 or 90 days.
class AnalyticsTab extends StatelessWidget {
  const AnalyticsTab({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<AnalyticsCubit, AnalyticsState>(
      builder: (context, state) {
        final cubit = context.read<AnalyticsCubit>();
        return RefreshIndicator(
          onRefresh: () => cubit.load(),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
            children: [
              SegmentedButton<int>(
                showSelectedIcon: false,
                segments: const [
                  ButtonSegment(value: 7, label: Text('7 days')),
                  ButtonSegment(value: 30, label: Text('30 days')),
                  ButtonSegment(value: 90, label: Text('90 days')),
                ],
                selected: {state.days},
                onSelectionChanged: (s) => cubit.load(s.first),
              ),
              const SizedBox(height: 16),
              ...switch (state) {
                AnalyticsLoading() => [
                    const Padding(
                      padding: EdgeInsets.only(top: 80),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  ],
                AnalyticsError(:final message) => [
                    MessageView(
                      icon: Icons.cloud_off_rounded,
                      title: "Couldn't load the numbers",
                      message: message,
                      actionLabel: 'Try again',
                      onAction: () => cubit.load(),
                    ),
                  ],
                AnalyticsLoaded(:final overview, :final activity) => _content(context, overview, activity),
              },
            ],
          ),
        );
      },
    );
  }

  List<Widget> _content(BuildContext context, ClinicOverview o, List<ActivityEntry> activity) {
    final text = Theme.of(context).textTheme;
    final k = o.kpis;
    final pct = NumberFormat('##0.#');
    final change = k.appointmentsChange;

    Widget section(String title, Widget child, {String? note}) => Padding(
          padding: const EdgeInsets.only(top: 14),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  if (note != null)
                    Text(note, style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                  const SizedBox(height: 14),
                  child,
                ],
              ),
            ),
          ),
        );

    final online = o.bySource.where((s) => s.name == 'Online').fold(0, (sum, s) => sum + s.count);
    final desk = o.bySource.where((s) => s.name != 'Online').fold(0, (sum, s) => sum + s.count);
    final sourceTotal = online + desk;

    return [
      GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        mainAxisSpacing: 10,
        crossAxisSpacing: 10,
        childAspectRatio: 1.45,
        children: [
          KpiTile(
            label: 'Appointments',
            value: '${k.appointments}',
            // Arrow + words, not colour alone.
            note: change == null
                ? 'No earlier data'
                : '${change >= 0 ? '▲' : '▼'} ${pct.format(change.abs())}% vs previous ${o.days} days',
            noteColor: change == null ? null : (change >= 0 ? AppColors.success : AppColors.error),
          ),
          KpiTile(label: 'Patients who came', value: '${pct.format(k.completionRate)}%', note: 'of finished visits'),
          KpiTile(label: 'No-shows', value: '${pct.format(k.noShowRate)}%', note: 'of finished visits'),
          KpiTile(label: 'New patients', value: '${k.newPatients}', note: 'first visit in this period'),
        ],
      ),
      const SizedBox(height: 10),
      Row(
        children: [
          Expanded(child: _Pill(icon: Icons.pending_actions_rounded, text: '${k.pendingReview} to confirm')),
          const SizedBox(width: 8),
          Expanded(child: _Pill(icon: Icons.upcoming_rounded, text: '${k.upcoming7} in next 7 days')),
        ],
      ),
      section('Appointments per day', TrendChart(trend: o.trend), note: 'Tap the chart to see a day'),
      section(
        'By status',
        BarRows(
          items: o.byStatus,
          colorOf: statusColor,
          labelOf: statusLabel,
        ),
        note: 'Cancelled ${pct.format(k.cancellationRate)}% of bookings',
      ),
      section('By department', BarRows(items: o.byDepartment)),
      section(
        'How patients book',
        Row(
          children: [
            Expanded(
              child: KpiTile(
                label: 'Online',
                value: '$online',
                note: sourceTotal == 0 ? null : '${pct.format(online / sourceTotal * 100)}%',
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: KpiTile(
                label: 'Front desk',
                value: '$desk',
                note: sourceTotal == 0 ? null : '${pct.format(desk / sourceTotal * 100)}%',
              ),
            ),
          ],
        ),
      ),
      section(
        'Doctor workload',
        Column(children: [for (final d in o.doctors) DoctorLoadTile(doctor: d)]),
        note: 'Booked = share of offered time slots that were booked',
      ),
      if (activity.isNotEmpty)
        section(
          'Recent activity',
          Column(
            children: [
              for (final a in activity)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Padding(
                        padding: EdgeInsets.only(top: 2),
                        child: Icon(Icons.history_rounded, size: 18, color: AppColors.ink500),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(a.summary, style: text.bodyMedium),
                            Text(
                              [
                                a.actorName,
                                if (a.actorRole.isNotEmpty) a.actorRole,
                                if (a.at != null) Dates.ago(a.at!),
                              ].join(' · '),
                              style: text.bodySmall?.copyWith(color: AppColors.ink500),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
          note: 'Who viewed or changed records (kept for audits)',
        ),
    ];
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.brand50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppColors.brand100),
      ),
      child: Row(
        children: [
          Icon(icon, size: 18, color: AppColors.brand700),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text,
                style: const TextStyle(color: AppColors.brand800, fontWeight: FontWeight.w700, fontSize: 13)),
          ),
        ],
      ),
    );
  }
}
