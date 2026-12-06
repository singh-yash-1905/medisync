import 'package:intl/intl.dart';

/// Dates travel as "YYYY-MM-DD" and times as "HH:MM" (24-hour), exactly like
/// the API stores them, so they sort and compare as plain strings.
class Dates {
  static final _iso = DateFormat('yyyy-MM-dd');

  /// DateTime -> "2026-12-07" (the phone's local calendar day).
  static String iso(DateTime date) => _iso.format(date);

  static String todayIso() => iso(DateTime.now());

  /// "2026-12-07" -> DateTime at local midnight.
  static DateTime parse(String isoDay) => DateTime.parse(isoDay.substring(0, 10));

  /// 0 = Sunday ... 6 = Saturday (the same numbering as the API).
  static int weekday(String isoDay) => parse(isoDay).weekday % 7;

  /// "14:30" -> "2:30 PM"
  static String time(String hhmm) {
    final parts = hhmm.split(':');
    if (parts.length != 2) return hhmm;
    final h = int.tryParse(parts[0]) ?? 0;
    final m = parts[1].padLeft(2, '0');
    return '${h % 12 == 0 ? 12 : h % 12}:$m ${h < 12 ? 'AM' : 'PM'}';
  }

  /// "2026-12-07" -> "Mon, 7 Dec 2026"
  static String long(String isoDay) => DateFormat('EEE, d MMM yyyy').format(parse(isoDay));

  /// "2026-12-07" -> "7 Dec"
  static String short(String isoDay) => DateFormat('d MMM').format(parse(isoDay));

  /// "just now", "5 min ago", "3 h ago", "yesterday", "4 days ago", else "7 Dec".
  static String ago(DateTime time, {DateTime? now}) {
    final diff = (now ?? DateTime.now()).difference(time);
    if (diff.inMinutes < 1) return 'just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes} min ago';
    if (diff.inHours < 24) return '${diff.inHours} h ago';
    if (diff.inDays == 1) return 'yesterday';
    if (diff.inDays < 7) return '${diff.inDays} days ago';
    return DateFormat('d MMM').format(time);
  }
}
