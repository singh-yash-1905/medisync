import 'dart:math' as math;

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../data/analytics_models.dart';

/// A headline number with a label (and an optional note under it).
class KpiTile extends StatelessWidget {
  const KpiTile({super.key, required this.label, required this.value, this.note, this.noteColor});

  final String label;
  final String value;
  final String? note;
  final Color? noteColor;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: text.labelMedium?.copyWith(color: AppColors.ink500)),
            const SizedBox(height: 4),
            Text(value, style: text.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
            if (note != null)
              Text(note!,
                  style: text.bodySmall?.copyWith(
                      color: noteColor ?? AppColors.ink500, fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
  }
}

/// Appointments per day: one series, so no legend (the section title names it).
/// Tap or drag across it to read exact numbers.
class TrendChart extends StatelessWidget {
  const TrendChart({super.key, required this.trend});

  final List<DayCount> trend;

  @override
  Widget build(BuildContext context) {
    if (trend.isEmpty) return const SizedBox.shrink();
    final text = Theme.of(context).textTheme;
    final maxY = trend.map((d) => d.total).fold(0, math.max);
    // Four whole-number gridlines (0, 2, 4, 6, 8...): a step like 1.25 would
    // round to labels that skip numbers.
    final step = math.max(1, (maxY * 1.2 / 4).ceil());
    final top = (step * 4).toDouble();
    final labelEvery = math.max(1, (trend.length / 4).ceil()); // ~4 date labels

    return SizedBox(
      height: 190,
      child: LineChart(
        LineChartData(
          minY: 0,
          maxY: top,
          gridData: FlGridData(
            drawVerticalLine: false,
            horizontalInterval: step.toDouble(),
            getDrawingHorizontalLine: (_) => const FlLine(color: AppColors.border, strokeWidth: 1),
          ),
          borderData: FlBorderData(show: false),
          titlesData: FlTitlesData(
            topTitles: const AxisTitles(),
            rightTitles: const AxisTitles(),
            leftTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                reservedSize: 28,
                interval: step.toDouble(),
                getTitlesWidget: (value, meta) => Text(value.round().toString(),
                    style: text.labelSmall?.copyWith(color: AppColors.ink500)),
              ),
            ),
            bottomTitles: AxisTitles(
              sideTitles: SideTitles(
                showTitles: true,
                reservedSize: 22,
                interval: 1,
                getTitlesWidget: (value, meta) {
                  final i = value.toInt();
                  if (i < 0 || i >= trend.length || i % labelEvery != 0) return const SizedBox.shrink();
                  return Padding(
                    padding: const EdgeInsets.only(top: 4),
                    child: Text(Dates.short(trend[i].date),
                        style: text.labelSmall?.copyWith(color: AppColors.ink500)),
                  );
                },
              ),
            ),
          ),
          lineTouchData: LineTouchData(
            touchTooltipData: LineTouchTooltipData(
              getTooltipColor: (_) => AppColors.ink900,
              maxContentWidth: 240,
              fitInsideHorizontally: true,
              getTooltipItems: (spots) => [
                for (final s in spots)
                  LineTooltipItem(
                    '${Dates.long(trend[s.x.toInt()].date)}\n',
                    const TextStyle(color: Colors.white70, fontSize: 11),
                    children: [
                      TextSpan(
                        text: '${trend[s.x.toInt()].total} appointments · ${trend[s.x.toInt()].completed} seen',
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 12),
                      ),
                    ],
                  ),
              ],
            ),
          ),
          lineBarsData: [
            LineChartBarData(
              spots: [for (final (i, d) in trend.indexed) FlSpot(i.toDouble(), d.total.toDouble())],
              isCurved: true,
              preventCurveOverShooting: true,
              color: AppColors.brand600,
              barWidth: 2,
              dotData: const FlDotData(show: false),
              belowBarData: BarAreaData(show: true, color: AppColors.brand600.withValues(alpha: 0.08)),
            ),
          ],
        ),
      ),
    );
  }
}

/// Label, thin bar, value: one row per item. One hue = "how many" (magnitude);
/// the number is always written, so the bar is never the only clue.
class BarRows extends StatelessWidget {
  const BarRows({super.key, required this.items, this.colorOf, this.labelOf, this.valueLabel});

  final List<NamedCount> items;
  final Color Function(String name)? colorOf; // e.g. status colours
  final String Function(String name)? labelOf; // e.g. "Pending" -> "To confirm"
  final String Function(NamedCount item)? valueLabel;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final max = items.map((i) => i.count).fold(0, math.max);
    if (items.isEmpty) {
      return Text('No data for this period.', style: text.bodyMedium?.copyWith(color: AppColors.ink500));
    }
    return Column(
      children: [
        for (final item in items)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Row(
              children: [
                SizedBox(
                  width: 112,
                  child: Text(labelOf?.call(item.name) ?? item.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: text.bodySmall?.copyWith(color: AppColors.ink700)),
                ),
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: LinearProgressIndicator(
                      value: max == 0 ? 0 : item.count / max,
                      minHeight: 8,
                      color: colorOf?.call(item.name) ?? AppColors.brand600,
                      backgroundColor: AppColors.border.withValues(alpha: 0.5),
                    ),
                  ),
                ),
                SizedBox(
                  width: 44,
                  child: Text(valueLabel?.call(item) ?? '${item.count}',
                      textAlign: TextAlign.right,
                      style: text.bodySmall?.copyWith(fontWeight: FontWeight.w700)),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// One doctor's load: utilisation = booked share of the slots they offered.
class DoctorLoadTile extends StatelessWidget {
  const DoctorLoadTile({super.key, required this.doctor});

  final DoctorLoad doctor;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final d = doctor;
    final pct = NumberFormat('##0.#');
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(d.name, style: text.bodyMedium?.copyWith(fontWeight: FontWeight.w700)),
              ),
              Text('${d.appointments} visit${d.appointments == 1 ? '' : 's'}', style: text.bodySmall?.copyWith(color: AppColors.ink500)),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(
                    value: (d.utilisation / 100).clamp(0, 1),
                    minHeight: 8,
                    color: AppColors.brand600,
                    backgroundColor: AppColors.border.withValues(alpha: 0.5),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              SizedBox(
                width: 96,
                child: Text('${pct.format(d.utilisation)}% booked',
                    textAlign: TextAlign.right, style: text.bodySmall?.copyWith(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
          Text('${d.department} · no-show ${pct.format(d.noShowRate)}%',
              style: text.bodySmall?.copyWith(color: AppColors.ink500)),
        ],
      ),
    );
  }
}

/// Status colours (reserved for status; the name is always shown next to them).
Color statusColor(String status) => switch (status) {
      'Pending' => const Color(0xFFD97706),
      'Accepted' => AppColors.brand600,
      'Completed' => const Color(0xFF2563EB),
      'Rejected' || 'No-show' => AppColors.error,
      _ => AppColors.ink300, // Cancelled
    };

/// The staff-facing word for each status (same as the chips).
String statusLabel(String status) => switch (status) {
      'Pending' => 'To confirm',
      'Accepted' => 'Confirmed',
      'Completed' => 'Seen',
      'Rejected' => 'Declined',
      _ => status,
    };
