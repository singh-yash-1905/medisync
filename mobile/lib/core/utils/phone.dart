import 'package:url_launcher/url_launcher.dart';

/// Opens the phone's dialer with the number filled in (the user still taps
/// "call", so nothing is dialled by surprise). Returns false if it couldn't.
Future<bool> openDialer(String phone) {
  final digits = phone.replaceAll(RegExp(r'[^0-9+]'), '');
  if (digits.isEmpty) return Future.value(false);
  final number = digits.length == 10 ? '+91$digits' : digits;
  return launchUrl(Uri(scheme: 'tel', path: number));
}

/// Opens the email app with the address (and optionally a subject) filled in.
Future<bool> openEmail(String email, {String? subject}) {
  if (email.isEmpty) return Future.value(false);
  return launchUrl(Uri(
    scheme: 'mailto',
    path: email,
    // Built with Uri so spaces etc. are encoded correctly.
    query: subject == null ? null : 'subject=${Uri.encodeComponent(subject)}',
  ));
}
