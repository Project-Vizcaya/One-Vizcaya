// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../core/constants/app_constants.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';

/// "Help" on the sign-in screen: how sign-in works, what to do when no SMS
/// arrives, and the PDRRMO hotline. The call button only opens the dialer
/// with the number filled in; the resident places the call.
Future<void> showSignInHelp(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (ctx) => const SignInHelpSheet(),
  );
}

class SignInHelpSheet extends StatelessWidget {
  const SignInHelpSheet({super.key});

  /// 09171227150 → 0917 122 7150
  static String get _hotline {
    final n = AppConstants.pdrrmoHotline;
    return n.length == 11
        ? '${n.substring(0, 4)} ${n.substring(4, 7)} ${n.substring(7)}'
        : n;
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    Widget section(String title, String body) => Padding(
      padding: const EdgeInsets.only(top: 18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppStrings.get(title),
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 6),
          Text(
            AppStrings.get(body),
            style: TextStyle(
              fontSize: 15,
              height: 1.5,
              color: theme.colorScheme.onSurface,
            ),
          ),
        ],
      ),
    );

    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              AppStrings.get('helpTitle'),
              style: theme.textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.bold,
              ),
            ),
            section('helpHowTitle', 'helpHowBody'),
            section('helpNoSmsTitle', 'helpNoSmsBody'),
            section('helpEmergencyTitle', 'helpEmergencyBody'),
            const SizedBox(height: 12),
            ElevatedButton.icon(
              onPressed: () => launchUrl(
                Uri(scheme: 'tel', path: AppConstants.pdrrmoHotline),
              ),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.emergency,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
              icon: const Icon(Icons.call),
              label: Text('${AppStrings.get('callPdrrmo')} · $_hotline'),
            ),
          ],
        ),
      ),
    );
  }
}
