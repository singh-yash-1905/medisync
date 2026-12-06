import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/theme/app_colors.dart';
import '../bloc/auth_bloc.dart';
import '../bloc/auth_event.dart';
import '../bloc/auth_state.dart';
import '../cubit/demo_cubit.dart';

/// "Explore the demo" buttons, shown only when the server is a public demo.
/// One tap logs in as that role, no password needed (great for recruiters).
class DemoLoginSection extends StatelessWidget {
  const DemoLoginSection({super.key});

  static const _roles = [
    ('Patient', Icons.person_rounded),
    ('Doctor', Icons.medical_services_rounded),
    ('Receptionist', Icons.support_agent_rounded),
    ('Admin', Icons.admin_panel_settings_rounded),
  ];

  @override
  Widget build(BuildContext context) {
    final enabled = context.watch<DemoCubit>().state;
    if (!enabled) return const SizedBox.shrink();

    final loading = context.select((AuthBloc bloc) => bloc.state is AuthLoading);
    final text = Theme.of(context).textTheme;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 28),
        Row(
          children: [
            const Expanded(child: Divider()),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Text('or explore the demo',
                  style: text.labelLarge?.copyWith(color: AppColors.ink500)),
            ),
            const Expanded(child: Divider()),
          ],
        ),
        const SizedBox(height: 16),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 10,
          crossAxisSpacing: 10,
          childAspectRatio: 3.2,
          children: [
            for (final (role, icon) in _roles)
              OutlinedButton.icon(
                onPressed: loading
                    ? null
                    : () => context.read<AuthBloc>().add(AuthDemoLoginRequested(role)),
                icon: Icon(icon, size: 18),
                label: Text(role, overflow: TextOverflow.ellipsis),
              ),
          ],
        ),
      ],
    );
  }
}
