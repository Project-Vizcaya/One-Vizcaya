// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/utils/color_utils.dart';

/// The privacy consent on the setup screen as one control: tapping the box
/// or its text ticks it, and a screen reader reads them as one checkbox. The
/// policy opens from its own link below, so reading it never ticks the box.
class ConsentTile extends StatelessWidget {
  final bool value;
  final ValueChanged<bool> onChanged;
  final VoidCallback onOpenPolicy;
  final Color accent;

  const ConsentTile({
    super.key,
    required this.value,
    required this.onChanged,
    required this.onOpenPolicy,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        CheckboxListTile(
          value: value,
          onChanged: (v) => onChanged(v ?? false),
          controlAffinity: ListTileControlAffinity.leading,
          contentPadding: EdgeInsets.zero,
          activeColor: accent,
          checkColor: ColorUtils.readableTextOn(accent),
          title: Text(
            AppStrings.get('setupConsent'),
            style: const TextStyle(fontSize: 15, height: 1.4),
          ),
        ),
        TextButton.icon(
          onPressed: onOpenPolicy,
          style: TextButton.styleFrom(foregroundColor: accent),
          icon: const Icon(Icons.policy_outlined, size: 20),
          label: Text(
            AppStrings.get('setupReadPolicy'),
            style: const TextStyle(decoration: TextDecoration.underline),
          ),
        ),
      ],
    );
  }
}

/// Why "Complete Setup" can't be tapped yet: the AppStrings keys of what is
/// still missing, in screen order. Empty when nothing is missing.
List<String> setupMissing({
  required bool hasName,
  required bool hasTown,
  required bool agreed,
}) => [
  if (!hasName) 'setupNeedName',
  if (!hasTown) 'setupNeedTown',
  if (!agreed) 'setupNeedConsent',
];

/// "To continue: …" under the disabled button, listing [missing].
class SetupMissingNote extends StatelessWidget {
  final List<String> missing;
  const SetupMissingNote({super.key, required this.missing});

  @override
  Widget build(BuildContext context) {
    final style = TextStyle(
      fontSize: 14,
      height: 1.4,
      color: Theme.of(context).colorScheme.onSurfaceVariant,
    );
    return Padding(
      padding: const EdgeInsets.only(top: 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            AppStrings.get('setupToContinue'),
            style: style.copyWith(fontWeight: FontWeight.w600),
          ),
          for (final key in missing)
            Text('•  ${AppStrings.get(key)}', style: style),
        ],
      ),
    );
  }
}
