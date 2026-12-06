class ApiConstants {
  // The live server by default. To use a server on your PC instead, run:
  //   flutter run --dart-define=API_URL=http://10.0.2.2:4000/api/v1
  // (10.0.2.2 is "your PC" as seen from the Android emulator.)
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'https://medisync-88z4.onrender.com/api/v1',
  );

  // Render's free plan sleeps when idle and needs up to ~60s to wake up,
  // so the first request of the day can be slow.
  static const Duration timeout = Duration(seconds: 75);
}
