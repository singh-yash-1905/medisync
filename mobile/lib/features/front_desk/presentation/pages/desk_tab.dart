import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/status_views.dart';
import '../bloc/front_desk_bloc.dart';
import '../bloc/front_desk_event.dart';
import '../bloc/front_desk_state.dart';
import '../widgets/desk_widgets.dart';

/// Reception's (and the admin's) list of every appointment.
class DeskTab extends StatefulWidget {
  const DeskTab({super.key});

  @override
  State<DeskTab> createState() => _DeskTabState();
}

class _DeskTabState extends State<DeskTab> {
  final _search = TextEditingController();
  final _scroll = ScrollController();
  Timer? _debounce;

  @override
  void initState() {
    super.initState();
    // Infinite scroll: near the bottom, ask for the next page.
    _scroll.addListener(() {
      if (_scroll.position.extentAfter < 400) {
        context.read<FrontDeskBloc>().add(const DeskNextPageRequested());
      }
    });
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    _scroll.dispose();
    super.dispose();
  }

  /// Debounce: wait until the user stops typing for 400 ms, then search once,
  /// instead of sending a request for every letter.
  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      if (mounted) context.read<FrontDeskBloc>().add(DeskSearchChanged(value));
    });
    setState(() {}); // show/hide the clear button
  }

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    return BlocConsumer<FrontDeskBloc, FrontDeskState>(
      listenWhen: (_, current) => current.message != null,
      listener: (context, state) => ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(content: Text(state.message!))),
      builder: (context, state) {
        final bloc = context.read<FrontDeskBloc>();
        return Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 10),
              child: TextField(
                controller: _search,
                onChanged: _onSearchChanged,
                textInputAction: TextInputAction.search,
                decoration: InputDecoration(
                  hintText: 'Search patient, doctor or department',
                  prefixIcon: const Icon(Icons.search_rounded),
                  suffixIcon: _search.text.isEmpty
                      ? null
                      : IconButton(
                          tooltip: 'Clear search',
                          icon: const Icon(Icons.close_rounded),
                          onPressed: () {
                            _search.clear();
                            _debounce?.cancel();
                            bloc.add(const DeskSearchChanged(''));
                            setState(() {});
                          },
                        ),
                ),
              ),
            ),
            StatusFilterBar(
              stats: state.stats,
              selected: state.filter,
              onSelected: (status) => bloc.add(DeskFilterChanged(status)),
            ),
            if (state.status == LoadStatus.loaded)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
                child: Row(
                  children: [
                    Text('${state.total} appointment${state.total == 1 ? '' : 's'}',
                        style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                    const Spacer(),
                    Text('Today: ${state.stats['today'] ?? 0}',
                        style: text.bodySmall?.copyWith(color: AppColors.brand700, fontWeight: FontWeight.w700)),
                  ],
                ),
              ),
            Expanded(child: _list(state, bloc)),
          ],
        );
      },
    );
  }

  Widget _list(FrontDeskState state, FrontDeskBloc bloc) {
    switch (state.status) {
      case LoadStatus.idle || LoadStatus.loading:
        return const Center(child: CircularProgressIndicator());
      case LoadStatus.failure:
        return MessageView(
          icon: Icons.cloud_off_rounded,
          title: "Couldn't load appointments",
          message: 'Check your connection and try again.',
          actionLabel: 'Try again',
          onAction: () => bloc.add(const DeskRequested()),
        );
      case LoadStatus.loaded:
        return RefreshIndicator(
          onRefresh: () {
            bloc.add(const DeskRequested());
            return bloc.stream.firstWhere((s) => s.status != LoadStatus.loading);
          },
          child: state.appointments.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: const [
                    SizedBox(height: 60),
                    MessageView(
                      icon: Icons.event_note_outlined,
                      title: 'Nothing here',
                      message: 'No appointments match this filter or search.',
                    ),
                  ],
                )
              : ListView.separated(
                  controller: _scroll,
                  physics: const AlwaysScrollableScrollPhysics(),
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 96),
                  itemCount: state.appointments.length + (state.hasMore ? 1 : 0),
                  separatorBuilder: (_, _) => const SizedBox(height: 8),
                  itemBuilder: (context, i) {
                    if (i == state.appointments.length) {
                      // The "loading more" row at the end of the list.
                      return const Padding(
                        padding: EdgeInsets.all(16),
                        child: Center(child: CircularProgressIndicator(strokeWidth: 2.4)),
                      );
                    }
                    final a = state.appointments[i];
                    return DeskAppointmentTile(
                      appointment: a,
                      busy: state.busyId == a.id,
                      onTap: () async {
                        final status = await showAppointmentSheet(context, a);
                        if (status != null) bloc.add(DeskStatusChanged(a.id, status, a.patientName));
                      },
                    );
                  },
                ),
        );
    }
  }
}
