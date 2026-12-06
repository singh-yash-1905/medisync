import 'package:url_launcher/url_launcher.dart';

/// Opens the phone's dialer with the number filled in (the user still taps
/// "call", so nothing is dialled by surprise). Returns false if it couldn't.
Future<bool> openDialer(String phone) {
  final digits = phone.replaceAll(RegExp(r'[^0-9+]'), '');
  if (digits.isEmpty) return Future.value(false);
  final number = digits.length == 10 ? '+91$digits' : digits;
  return launchUrl(Uri(scheme: 'tel', path: number));
}
