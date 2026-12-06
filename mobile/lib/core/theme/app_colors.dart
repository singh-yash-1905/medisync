import 'package:flutter/material.dart';

/// Same palette as the MediSync website (frontend/src/App.css), so the app
/// and the site feel like one product: calm teal on a faint mint background.
class AppColors {
  // Brand (teal)
  static const Color brand50 = Color(0xFFF0FDFA);
  static const Color brand100 = Color(0xFFCCFBF1);
  static const Color brand200 = Color(0xFF99F6E4);
  static const Color brand500 = Color(0xFF14B8A6);
  static const Color brand600 = Color(0xFF0D9488); // primary buttons
  static const Color brand700 = Color(0xFF0F766E);
  static const Color brand800 = Color(0xFF115E59);

  // Text ("ink"): slate instead of pure black, less glare
  static const Color ink900 = Color(0xFF1E293B);
  static const Color ink700 = Color(0xFF334155);
  static const Color ink500 = Color(0xFF64748B);
  static const Color ink300 = Color(0xFFCBD5E1);

  // Surfaces
  static const Color background = Color(0xFFF6F9F8);
  static const Color surface = Colors.white;
  static const Color border = Color(0xFFE2E8F0);

  // Status
  static const Color success = Color(0xFF10B981);
  static const Color warning = Color(0xFFF59E0B);
  static const Color error = Color(0xFFDC2626);
}
