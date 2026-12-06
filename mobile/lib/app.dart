import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import 'core/network/api_client.dart';
import 'core/repository/analytics_repo/analytics_repository.dart';
import 'core/repository/appointment_repo/appointment_repository.dart';
import 'core/repository/message_repo/message_repository.dart';
import 'core/repository/auth_repo/auth_repository.dart';
import 'core/repository/doctor_repo/doctor_repository.dart';
import 'core/repository/prescription_repo/prescription_repository.dart';
import 'core/storage/token_storage.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/presentation/bloc/auth_bloc.dart';
import 'features/auth/presentation/bloc/auth_event.dart';
import 'features/auth/presentation/bloc/auth_state.dart';
import 'features/auth/presentation/cubit/demo_cubit.dart';
import 'features/auth/presentation/pages/login_screen.dart';
import 'features/auth/presentation/pages/splash_screen.dart';
import 'features/home/presentation/pages/home_shell.dart';

class MediSyncApp extends StatelessWidget {
  const MediSyncApp({super.key, required this.apiClient, required this.tokenStorage});

  // Created once in main() and passed in, so a rebuild never makes new ones.
  final ApiClient apiClient;
  final TokenStorage tokenStorage;

  @override
  Widget build(BuildContext context) {
    // 1. Repositories (Model layer): one instance each, shared by every BLoC.
    return MultiRepositoryProvider(
      providers: [
        RepositoryProvider(create: (_) => AuthRepository(apiClient, tokenStorage)),
        RepositoryProvider(create: (_) => DoctorRepository(apiClient)),
        RepositoryProvider(create: (_) => AppointmentRepository(apiClient)),
        RepositoryProvider(create: (_) => PrescriptionRepository(apiClient)),
        RepositoryProvider(create: (_) => MessageRepository(apiClient)),
        RepositoryProvider(create: (_) => AnalyticsRepository(apiClient)),
      ],
      // 2. App-wide BLoCs (ViewModels). Feature BLoCs are created by their screens.
      child: MultiBlocProvider(
        providers: [
          BlocProvider(
            create: (context) =>
                AuthBloc(context.read<AuthRepository>())..add(const AuthStarted()),
          ),
          BlocProvider(
            create: (context) => DemoCubit(context.read<AuthRepository>())..load(),
          ),
        ],
        child: MaterialApp(
          title: 'MediSync',
          debugShowCheckedModeBanner: false,
          theme: AppTheme.light(),
          navigatorKey: _navigatorKey,
          home: const AuthGate(),
        ),
      ),
    );
  }
}

final _navigatorKey = GlobalKey<NavigatorState>();

/// Decides the first screen from the auth state, so no screen ever has to
/// "navigate to home after login": logging in or out simply swaps the screen.
class AuthGate extends StatelessWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocConsumer<AuthBloc, AuthState>(
      // On login/logout, close pushed pages (e.g. Register) so the swapped
      // screen underneath is visible.
      listenWhen: (previous, current) =>
          (current is Authenticated) != (previous is Authenticated),
      listener: (_, _) => _navigatorKey.currentState?.popUntil((route) => route.isFirst),
      // Loading/failure don't change the screen, so skip those rebuilds.
      buildWhen: (_, current) => current is! AuthLoading && current is! AuthFailure,
      builder: (context, state) => switch (state) {
        AuthInitial() => const SplashScreen(),
        Authenticated(:final user) => HomeShell(key: ValueKey(user.id), user: user),
        _ => const LoginScreen(),
      },
    );
  }
}
