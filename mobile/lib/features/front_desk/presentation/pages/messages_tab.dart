import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';

import '../../../../core/theme/app_colors.dart';
import '../../../../core/utils/dates.dart';
import '../../../../core/utils/phone.dart';
import '../../../../core/widgets/status_views.dart';
import '../../data/front_desk_models.dart';
import '../cubit/messages_cubit.dart';

/// Questions sent through the website's contact form, newest first.
class MessagesTab extends StatelessWidget {
  const MessagesTab({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocBuilder<MessagesCubit, MessagesState>(
      builder: (context, state) {
        final cubit = context.read<MessagesCubit>();
        return switch (state) {
          MessagesLoading() => const Center(child: CircularProgressIndicator()),
          MessagesError(:final message) => MessageView(
              icon: Icons.cloud_off_rounded,
              title: "Couldn't load messages",
              message: message,
              actionLabel: 'Try again',
              onAction: cubit.load,
            ),
          MessagesLoaded(:final messages) => RefreshIndicator(
              onRefresh: cubit.load,
              child: messages.isEmpty
                  ? ListView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      children: [
                        const SizedBox(height: 60),
                        MessageView(
                          icon: Icons.mark_email_read_outlined,
                          title: 'No messages',
                          message: 'Questions sent from the website will appear here.',
                          actionLabel: 'Refresh',
                          onAction: cubit.load,
                        ),
                      ],
                    )
                  : ListView.separated(
                      physics: const AlwaysScrollableScrollPhysics(),
                      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
                      itemCount: messages.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                      itemBuilder: (_, i) => _MessageCard(message: messages[i]),
                    ),
            ),
        };
      },
    );
  }
}

class _MessageCard extends StatefulWidget {
  const _MessageCard({required this.message});

  final ContactMessage message;

  @override
  State<_MessageCard> createState() => _MessageCardState();
}

class _MessageCardState extends State<_MessageCard> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final m = widget.message;

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => setState(() => _expanded = !_expanded),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  InitialsAvatar(
                    initials: m.name.split(' ').where((w) => w.isNotEmpty).take(2).map((w) => w[0]).join().toUpperCase(),
                    radius: 18,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(m.name, style: text.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
                  ),
                  if (m.sentAt != null)
                    Text(Dates.ago(m.sentAt!), style: text.bodySmall?.copyWith(color: AppColors.ink500)),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                m.message,
                maxLines: _expanded ? null : 3,
                overflow: _expanded ? null : TextOverflow.ellipsis,
                style: text.bodyMedium,
              ),
              if (_expanded) ...[
                const SizedBox(height: 12),
                Row(
                  children: [
                    if (m.phone.isNotEmpty)
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: () => openDialer(m.phone),
                          icon: const Icon(Icons.call_rounded),
                          label: const Text('Call'),
                        ),
                      ),
                    if (m.phone.isNotEmpty && m.email.isNotEmpty) const SizedBox(width: 10),
                    if (m.email.isNotEmpty)
                      Expanded(
                        child: FilledButton.tonalIcon(
                          onPressed: () => openEmail(m.email, subject: 'Re: your message to MediSync'),
                          icon: const Icon(Icons.reply_rounded),
                          label: const Text('Reply'),
                        ),
                      ),
                  ],
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
