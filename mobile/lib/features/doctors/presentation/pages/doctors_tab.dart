import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/status_views.dart';
import '../../data/doctor_model.dart';
import '../bloc/doctor_bloc.dart';
import '../bloc/doctor_event.dart';
import '../bloc/doctor_state.dart';
import '../widgets/department_filter.dart';
import '../widgets/doctor_card.dart';

/// Browse doctors by department. Patients see it as their home tab
/// (with a greeting); staff see it as a plain "Doctors" tab.
class DoctorsTab extends StatelessWidget {
  const DoctorsTab({super.key, this.greetingName, this.onBook});

  final String? greetingName;

  /// Set for patients: shows a "Book" button on each doctor card.
  final void Function(DoctorModel doctor)? onBook;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;

    return BlocBuilder<DoctorBloc, DoctorState>(
      builder: (context, state) {
        final bloc = context.read<DoctorBloc>();
        final selected = state is DoctorLoaded ? state.selectedDepartment : null;

        return RefreshIndicator(
          // onRefresh needs a Future: finish when the bloc stops loading.
          onRefresh: () {
            bloc.add(const DoctorsRequested());
            return bloc.stream.firstWhere((s) => s is! DoctorLoading);
          },
          child: CustomScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            slivers: [
              if (greetingName != null)
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Hi, $greetingName',
                            style: text.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                        const SizedBox(height: 4),
                        Text('Which department do you need today?',
                            style: text.bodyLarge?.copyWith(color: AppColors.ink500)),
                      ],
                    ),
                  ),
                ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: DepartmentFilter(
                    selected: selected,
                    onSelected: (d) => bloc.add(DoctorDepartmentSelected(d)),
                  ),
                ),
              ),
              ...switch (state) {
                DoctorInitial() || DoctorLoading() => [
                    const SliverFillRemaining(
                      hasScrollBody: false,
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  ],
                DoctorError(:final message) => [
                    SliverFillRemaining(
                      hasScrollBody: false,
                      child: MessageView(
                        icon: Icons.cloud_off_rounded,
                        title: "Couldn't load doctors",
                        message: message,
                        actionLabel: 'Try again',
                        onAction: () => bloc.add(const DoctorsRequested()),
                      ),
                    ),
                  ],
                DoctorLoaded(:final visible) when visible.isEmpty => [
                    const SliverFillRemaining(
                      hasScrollBody: false,
                      child: MessageView(
                        icon: Icons.person_search_rounded,
                        title: 'No doctors here yet',
                        message: 'Try another department.',
                      ),
                    ),
                  ],
                DoctorLoaded(:final visible) => [
                    SliverPadding(
                      padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
                      sliver: SliverList.separated(
                        itemCount: visible.length,
                        separatorBuilder: (_, _) => const SizedBox(height: 10),
                        itemBuilder: (_, i) => DoctorCard(
                          doctor: visible[i],
                          onBook: onBook == null ? null : () => onBook!(visible[i]),
                        ),
                      ),
                    ),
                  ],
              },
            ],
          ),
        );
      },
    );
  }
}
