import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/repository/appointment_repo/appointment_repository.dart';
import '../../../../core/repository/doctor_repo/doctor_repository.dart';
import '../../../../core/widgets/status_views.dart';
import '../../../appointments/presentation/bloc/visits_bloc.dart';
import '../../../appointments/presentation/bloc/visits_event.dart';
import '../../../appointments/presentation/pages/visits_tab.dart';
import '../../../auth/data/user_model.dart';
import '../../../booking/presentation/pages/booking_screen.dart';
import '../../../doctor_day/presentation/bloc/doctor_day_bloc.dart';
import '../../../doctor_day/presentation/bloc/doctor_day_event.dart';
import '../../../doctor_day/presentation/pages/doctor_today_tab.dart';
import '../../../doctors/data/doctor_model.dart';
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

  // Created here (not with BlocProvider(create:)) because this State also
  // needs it: after a booking we refresh the visits list ourselves.
  // We created it, so we close it in dispose().
  VisitsBloc? _visitsBloc;

  static const _visitsTab = 1; // patient tabs: Home, Visits, Profile

  @override
  void initState() {
    super.initState();
    if (widget.user.isPatient) {
      _visitsBloc = VisitsBloc(context.read<AppointmentRepository>())..add(const VisitsRequested());
    }
  }

  @override
  void dispose() {
    _visitsBloc?.close();
    super.dispose();
  }

  Future<void> _openBooking({DoctorModel? doctor}) async {
    final message = await BookingScreen.open(context, patient: widget.user, doctor: doctor);
    if (message == null || !mounted) return; // backed out without booking

    _visitsBloc?.add(const VisitsRequested());
    setState(() => _index = _visitsTab);
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  List<_Tab> _tabsFor(UserModel user) {
    final profile = _Tab('Profile', Icons.person_outline_rounded, Icons.person_rounded,
        ProfileTab(user: user));
    const doctors = _Tab('Doctors', Icons.medical_services_outlined,
        Icons.medical_services_rounded, DoctorsTab());

    return switch (user.role) {
      'Patient' => [
          _Tab('Home', Icons.home_outlined, Icons.home_rounded,
              DoctorsTab(greetingName: user.firstName, onBook: (d) => _openBooking(doctor: d))),
          _Tab('Visits', Icons.event_note_outlined, Icons.event_note_rounded,
              VisitsTab(onBook: _openBooking)),
          profile,
        ],
      'Doctor' => [
          _Tab('Today', Icons.today_outlined, Icons.today_rounded, DoctorTodayTab(doctor: user)),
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
    final onVisits = widget.user.isPatient && index == _visitsTab;

    Widget shell = Scaffold(
      appBar: AppBar(title: Text(tabs[index].label == 'Home' ? 'MediSync' : tabs[index].label)),
      // IndexedStack keeps every tab alive, so switching tabs doesn't reload them.
      body: IndexedStack(index: index, children: [for (final t in tabs) t.page]),
      floatingActionButton: onVisits
          ? FloatingActionButton.extended(
              onPressed: _openBooking,
              icon: const Icon(Icons.add_rounded),
              label: const Text('Book a visit'),
            )
          : null,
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
    );

    // BlocProvider.value shares a bloc we own; it won't close it for us.
    if (_visitsBloc != null) shell = BlocProvider.value(value: _visitsBloc!, child: shell);

    // These BLoCs live as long as the home screen and are created only when a
    // tab first needs them (BlocProvider is lazy by default).
    return MultiBlocProvider(
      providers: [
        BlocProvider(
          create: (context) =>
              DoctorBloc(context.read<DoctorRepository>())..add(const DoctorsRequested()),
        ),
        BlocProvider(
          create: (context) =>
              DoctorDayBloc(context.read<AppointmentRepository>())..add(const DoctorDayRequested()),
        ),
      ],
      child: shell,
    );
  }
}
