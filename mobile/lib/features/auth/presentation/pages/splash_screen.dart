import 'package:flutter/material.dart';

import '../../../../core/theme/app_colors.dart';
import '../widgets/brand_header.dart';

/// Shown while AuthBloc checks the saved token (state = AuthInitial).
class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const BrandLogo(size: 84),
              const SizedBox(height: 20),
              Text('MediSync',
                  style: text.headlineMedium?.copyWith(fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text('Your clinic, in your pocket',
                  style: text.bodyLarge?.copyWith(color: AppColors.ink500)),
              const SizedBox(height: 40),
              const SizedBox(
                width: 26,
                height: 26,
                child: CircularProgressIndicator(strokeWidth: 2.6),
              ),
              const SizedBox(height: 16),
              // The free server can take up to a minute to wake up.
              Text('Connecting to the clinic…',
                  style: text.bodySmall?.copyWith(color: AppColors.ink500)),
            ],
          ),
        ),
      ),
    );
  }
}
