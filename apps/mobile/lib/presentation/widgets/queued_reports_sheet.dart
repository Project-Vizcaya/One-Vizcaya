// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/constants/app_constants.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';
import '../../core/utils/color_utils.dart';
import '../../core/utils/toast_utils.dart';
import '../../data/services/offline_queue_service.dart';
import '../../domain/enums/report_category.dart';

/// The reports saved on this phone (Home → "N reports saved" banner).
///
/// A report still waiting for signal says so. A report the server refused
/// for good says "Not sent" and offers Call (opens the dialer, never dials),
/// Edit (reopens the form with it) and Delete. Deleting, one or all, always
/// asks first and says how many unsent reports will be lost.
class QueuedReportsSheet extends StatefulWidget {
  final List<Map<String, dynamic>> queue;

  const QueuedReportsSheet({super.key, required this.queue});

  static Future<void> show(BuildContext context) async {
    final queue = await OfflineQueueService().getQueue();
    if (!context.mounted) return;
    await showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => QueuedReportsSheet(queue: queue),
    );
  }

  @override
  State<QueuedReportsSheet> createState() => _QueuedReportsSheetState();
}

class _QueuedReportsSheetState extends State<QueuedReportsSheet> {
  late final List<Map<String, dynamic>> _queue = [...widget.queue];

  String _plural(String one, String many, int n) =>
      AppStrings.get(n == 1 ? one : many).replaceAll('{n}', '$n');

  Future<bool> _confirm(String title, String body, String action) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: Text(body),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: Text(AppStrings.get('cancel')),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.emergency,
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(action),
          ),
        ],
      ),
    );
    return ok == true;
  }

  Future<void> _delete(Map<String, dynamic> item) async {
    final ok = await _confirm(
      AppStrings.get('rpDeleteOneTitle'),
      AppStrings.get('rpDeleteBody'),
      AppStrings.get('rpDelete'),
    );
    if (!ok) return;
    await OfflineQueueService().discard(item['queueId'] as String);
    if (!mounted) return;
    setState(() => _queue.remove(item));
    if (_queue.isEmpty) Navigator.of(context).pop();
  }

  Future<void> _clearAll() async {
    final ok = await _confirm(
      _plural('rpClearTitleOne', 'rpClearTitleMany', _queue.length),
      AppStrings.get('rpDeleteBody'),
      AppStrings.get('rpDelete'),
    );
    if (!ok) return;
    await OfflineQueueService().clearQueue();
    if (mounted) Navigator.of(context).pop();
  }

  void _edit(Map<String, dynamic> item) {
    final nav = Navigator.of(context);
    nav.pop();
    nav.pushNamed('/report', arguments: {'editQueueItem': item});
  }

  Future<void> _call(Map<String, dynamic> item) async {
    final town = item['municipality'] as String? ?? '';
    final townLine = AppConstants.smsHotlineFor(town);
    final numbers = <(String, String)>[
      (AppConstants.pdrrmoHotlineLabel, AppConstants.pdrrmoHotline),
      ('911', '911'),
      if (townLine != null) (town, townLine),
    ];
    final number = await showDialog<String>(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: Text(AppStrings.get('rpCallWho')),
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(24, 0, 24, 8),
            child: Text(
              AppStrings.get('rpCallNote'),
              style: const TextStyle(fontSize: 13),
            ),
          ),
          for (final (label, n) in numbers)
            SimpleDialogOption(
              onPressed: () => Navigator.of(ctx).pop(n),
              child: ConstrainedBox(
                constraints: const BoxConstraints(minHeight: 48),
                child: Row(
                  children: [
                    const Icon(Icons.call_rounded),
                    const SizedBox(width: 12),
                    Expanded(child: Text(label == n ? n : '$label · $n')),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
    if (number == null) return;
    // tel: opens the dialer with the number filled in; the resident still
    // presses Call. Nothing is dialled automatically.
    try {
      if (await launchUrl(Uri(scheme: 'tel', path: number))) return;
    } catch (_) {}
    ToastUtils.showError(
      AppStrings.get('rpDialerFailed').replaceAll('{number}', number),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final muted = theme.colorScheme.onSurfaceVariant;
    final warn = ColorUtils.readableAccentOf(context, AppColors.warning);
    final danger = ColorUtils.readableAccentOf(context, AppColors.emergency);
    return Container(
      decoration: BoxDecoration(
        color: theme.colorScheme.surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(24)),
      ),
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).padding.bottom + 16,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const SizedBox(height: 12),
          Container(
            width: 40,
            height: 4,
            decoration: BoxDecoration(
              color: theme.dividerColor,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          const SizedBox(height: 16),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Row(
              children: [
                const Icon(Icons.outbox_rounded, size: 22),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    AppStrings.get(
                      'rpQueueTitle',
                    ).replaceAll('{n}', '${_queue.length}'),
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 8),
          if (_queue.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Text(
                AppStrings.get('rpQueueEmpty'),
                style: TextStyle(color: muted),
              ),
            )
          else
            Flexible(
              child: ListView.separated(
                shrinkWrap: true,
                padding: const EdgeInsets.symmetric(horizontal: 20),
                itemCount: _queue.length,
                separatorBuilder: (_, _) => const Divider(height: 24),
                itemBuilder: (context, index) {
                  final item = _queue[index];
                  final notSent = OfflineQueueService.isNotSent(item);
                  final category = ReportCategory.fromString(
                    item['category'] as String? ?? '',
                  );
                  final description = item['description'] as String? ?? '';
                  final status = notSent ? danger : warn;
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: Text(
                              category.label,
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 14,
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 3,
                            ),
                            decoration: BoxDecoration(
                              color: status.withValues(alpha: 0.10),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(
                                color: status.withValues(alpha: 0.5),
                              ),
                            ),
                            child: Text(
                              AppStrings.get(
                                notSent ? 'rpQueueNotSent' : 'rpQueueWaiting',
                              ),
                              style: TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                                color: status,
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (description.isNotEmpty) ...[
                        const SizedBox(height: 2),
                        Text(
                          description,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontSize: 13, color: muted),
                        ),
                      ],
                      if (notSent) ...[
                        const SizedBox(height: 6),
                        Text(
                          AppStrings.get('rpQueueNotSentHelp'),
                          style: const TextStyle(fontSize: 13, height: 1.35),
                        ),
                        const SizedBox(height: 4),
                        Wrap(
                          spacing: 4,
                          children: [
                            TextButton.icon(
                              onPressed: () => _call(item),
                              icon: const Icon(Icons.call_rounded, size: 18),
                              label: Text(AppStrings.get('rpCall')),
                            ),
                            TextButton.icon(
                              onPressed: () => _edit(item),
                              icon: const Icon(Icons.edit_outlined, size: 18),
                              label: Text(AppStrings.get('rpEdit')),
                            ),
                            TextButton.icon(
                              style: TextButton.styleFrom(
                                foregroundColor: danger,
                              ),
                              onPressed: () => _delete(item),
                              icon: const Icon(Icons.delete_outline, size: 18),
                              label: Text(AppStrings.get('rpDelete')),
                            ),
                          ],
                        ),
                      ],
                    ],
                  );
                },
              ),
            ),
          const Divider(height: 24),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: OutlinedButton.icon(
              onPressed: _queue.isEmpty ? null : _clearAll,
              icon: Icon(Icons.delete_outline, color: danger),
              label: Text(
                AppStrings.get('rpClearAll'),
                style: TextStyle(color: danger),
              ),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(double.infinity, 48),
                side: BorderSide(color: danger),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
