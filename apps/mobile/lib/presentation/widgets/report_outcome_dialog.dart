// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';

/// Where the resident goes after a report was sent or saved.
enum ReportFlowNext { home, myReports, textIt }

/// Tells the resident what happened to their report: sent (with its incident
/// ID, once the server has assigned it) or saved on the phone to send later.
///
/// However it is closed (a button, Back, or a tap outside) it returns a
/// [ReportFlowNext], [ReportFlowNext.home] when dismissed, so the caller always
/// resets the form and leaves the screen instead of showing a blank form.
Future<ReportFlowNext> showReportOutcomeDialog(
  BuildContext context, {
  required bool sent,
  required String municipality,
  bool connectionDropped = false,
  Stream<String?>? incidentId,
  String? priorityNote,
  String? smsHotline,
}) async {
  final result = await showDialog<ReportFlowNext>(
    context: context,
    builder: (ctx) => AlertDialog(
      icon: Icon(
        sent ? Icons.check_circle_rounded : Icons.save_alt_rounded,
        color: sent ? AppColors.success : AppColors.info,
        size: 40,
      ),
      title: Text(AppStrings.get(sent ? 'rpSentTitle' : 'rpSavedTitle')),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (sent) ...[
              IncidentReferenceLine(incidentId: incidentId),
              const SizedBox(height: 12),
            ],
            Text(
              sent
                  ? AppStrings.get(
                      'rpSentBody',
                    ).replaceAll('{town}', municipality)
                  : AppStrings.get(
                      connectionDropped ? 'rpDroppedBody' : 'rpSavedBody',
                    ),
            ),
            if (priorityNote != null) ...[
              const SizedBox(height: 8),
              Text(priorityNote),
            ],
            if (!sent && smsHotline != null) ...[
              const SizedBox(height: 8),
              Text(AppStrings.get('rpSmsAlsoExplain')),
            ],
          ],
        ),
      ),
      actions: [
        if (!sent && smsHotline != null)
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(ReportFlowNext.textIt),
            child: Text(AppStrings.get('rpSmsAlsoButton')),
          ),
        if (sent)
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(ReportFlowNext.myReports),
            child: Text(AppStrings.get('rpGoMyReports')),
          ),
        FilledButton(
          onPressed: () => Navigator.of(ctx).pop(ReportFlowNext.home),
          child: Text(AppStrings.get('rpDone')),
        ),
      ],
    ),
  );
  return result ?? ReportFlowNext.home;
}

/// Leaves the report screen after [showReportOutcomeDialog]: to My Reports,
/// or back to the screen it was opened from (Home).
void leaveReportScreen(BuildContext context, ReportFlowNext next) {
  final nav = Navigator.of(context);
  if (next == ReportFlowNext.myReports) {
    nav.pushReplacementNamed('/status');
  } else if (nav.canPop()) {
    nav.pop();
  }
}

/// "Reference number: NV-…" once the server has assigned the incident ID
/// (a few seconds after the report arrives); until then, where to find it.
class IncidentReferenceLine extends StatelessWidget {
  final Stream<String?>? incidentId;
  const IncidentReferenceLine({super.key, this.incidentId});

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<String?>(
      stream: incidentId,
      builder: (context, snap) {
        final id = snap.data;
        if (id == null || id.isEmpty) {
          return Text(
            AppStrings.get('rpReferencePending'),
            style: const TextStyle(fontStyle: FontStyle.italic),
          );
        }
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              AppStrings.get('rpReferenceLabel'),
              style: const TextStyle(fontSize: 13),
            ),
            SelectableText(
              id,
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w700,
                letterSpacing: 0.5,
              ),
            ),
          ],
        );
      },
    );
  }
}
