import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../auth/data/user_model.dart';
import '../../../auth/presentation/bloc/auth_bloc.dart';
import '../../../auth/presentation/bloc/auth_event.dart';

class ProfileTab extends StatelessWidget {
  const ProfileTab({super.key, required this.user});

  final UserModel user;

  Future<void> _confirmLogout(BuildContext context) async {
    final yes = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Log out?'),
        content: const Text('You will need to sign in again to see your account.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Log out'),
          ),
        ],
      ),
    );
    if (yes == true && context.mounted) {
      context.read<AuthBloc>().add(const AuthLogoutRequested());
    }
  }

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                InitialsAvatar(initials: user.initials, imageUrl: user.avatarUrl, radius: 40),
                const SizedBox(height: 14),
                Text(user.displayName,
                    textAlign: TextAlign.center,
                    style: text.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppColors.brand50,
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: AppColors.brand100),
                  ),
                  child: Text(user.role,
                      style: text.labelLarge?.copyWith(
                          color: AppColors.brand700, fontWeight: FontWeight.w700)),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        Card(
          child: Column(
            children: [
              _InfoTile(icon: Icons.mail_outline_rounded, label: 'Email', value: user.email),
              const Divider(indent: 56),
              _InfoTile(
                icon: Icons.phone_outlined,
                label: 'Mobile',
                value: user.phone.isEmpty ? '—' : '+91 ${user.phone}',
              ),
              if (user.department != null) ...[
                const Divider(indent: 56),
                _InfoTile(
                  icon: Icons.local_hospital_outlined,
                  label: 'Department',
                  value: user.department!,
                ),
              ],
            ],
          ),
        ),
        const SizedBox(height: 24),
        OutlinedButton.icon(
          onPressed: () => _confirmLogout(context),
          style: OutlinedButton.styleFrom(foregroundColor: AppColors.error),
          icon: const Icon(Icons.logout_rounded),
          label: const Text('Log out'),
        ),
      ],
    );
  }
}

class _InfoTile extends StatelessWidget {
  const _InfoTile({required this.icon, required this.label, required this.value});

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon, color: AppColors.brand600),
      title: Text(label, style: const TextStyle(color: AppColors.ink500, fontSize: 13)),
      subtitle: Text(value,
          style: const TextStyle(
              color: AppColors.ink900, fontSize: 15, fontWeight: FontWeight.w600)),
    );
  }
}
