import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/repository/doctor_repo/doctor_repository.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../auth/data/user_model.dart';
import '../../../doctors/presentation/bloc/doctor_bloc.dart';
import '../../../doctors/presentation/bloc/doctor_event.dart';
import '../../../doctors/presentation/pages/doctors_tab.dart';
import '../../../profile/presentation/pages/profile_tab.dart';

/// One bottom-navigation tab.
class _Tab {
  final String label;
  final IconData icon;
  final IconData selectedIcon;
  final Widget page;

  const _Tab(this.label, this.icon, this.selectedIcon, this.page);
}

/// The logged-in screen. Each role gets its own set of tabs, the same way the
/// website and dashboard show different menus to patients, doctors and staff.
class HomeShell extends StatefulWidget {
  const HomeShell({super.key, required this.user});

  final UserModel user;

  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  int _index = 0;

  List<_Tab> _tabsFor(UserModel user) {
    final profile = _Tab('Profile', Icons.person_outline_rounded, Icons.person_rounded,
        ProfileTab(user: user));
    const doctors = _Tab('Doctors', Icons.medical_services_outlined,
        Icons.medical_services_rounded, DoctorsTab());

    return switch (user.role) {
      'Patient' => [
          _Tab('Home', Icons.home_outlined, Icons.home_rounded,
              DoctorsTab(greetingName: user.firstName)),
          const _Tab(
            'Visits',
            Icons.event_note_outlined,
            Icons.event_note_rounded,
            ComingSoonView(
              icon: Icons.event_available_rounded,
              title: 'Your visits',
              message: 'Booking with time slots, your upcoming visits and prescriptions '
                  'arrive in the next update.',
            ),
          ),
          profile,
        ],
      'Doctor' => [
          const _Tab(
            'Today',
            Icons.today_outlined,
            Icons.today_rounded,
            ComingSoonView(
              icon: Icons.today_rounded,
              title: "Today's patients",
              message: "Your day's queue, patient summaries and prescriptions "
                  'arrive in the next update.',
            ),
          ),
          profile,
        ],
      'Receptionist' => [
          const _Tab(
            'Desk',
            Icons.event_note_outlined,
            Icons.event_note_rounded,
            ComingSoonView(
              icon: Icons.support_agent_rounded,
              title: 'Front desk',
              message: 'Appointments, check-ins and walk-in booking arrive in the next update.',
            ),
          ),
          doctors,
          profile,
        ],
      _ => [
          const _Tab(
            'Overview',
            Icons.insights_outlined,
            Icons.insights_rounded,
            ComingSoonView(
              icon: Icons.insights_rounded,
              title: 'Clinic analytics',
              message: 'Visit numbers, doctor workload and trends arrive in the next update.',
            ),
          ),
          doctors,
          profile,
        ],
    };
  }

  @override
  Widget build(BuildContext context) {
    final tabs = _tabsFor(widget.user);
    final index = _index.clamp(0, tabs.length - 1);

    // DoctorBloc lives as long as the home screen and is created only when a
    // tab first needs it (BlocProvider is lazy by default).
    return BlocProvider(
      create: (context) =>
          DoctorBloc(context.read<DoctorRepository>())..add(const DoctorsRequested()),
      child: Scaffold(
        appBar: AppBar(title: Text(tabs[index].label == 'Home' ? 'MediSync' : tabs[index].label)),
        // IndexedStack keeps every tab alive, so switching tabs doesn't reload them.
        body: IndexedStack(index: index, children: [for (final t in tabs) t.page]),
        bottomNavigationBar: NavigationBar(
          selectedIndex: index,
          onDestinationSelected: (i) => setState(() => _index = i),
          destinations: [
            for (final t in tabs)
              NavigationDestination(
                icon: Icon(t.icon),
                selectedIcon: Icon(t.selectedIcon),
                label: t.label,
              ),
          ],
        ),
      ),
    );
  }
}
