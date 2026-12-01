// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';
import '../../core/utils/color_utils.dart';

/// Says on the setup screen, before the resident agrees, that setup checks
/// their location once and saves it with the profile as proof of residency,
/// with a switch to skip it. Skipped, they stay unverified and can verify
/// later with a barangay certificate.
class LocationChoice extends StatelessWidget {
  final bool value;
  final ValueChanged<bool>? onChanged;
  final Color accent;

  const LocationChoice({
    super.key,
    required this.value,
    required this.onChanged,
    required this.accent,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    // A Material (not a decorated box) so the tile's ink shows on the card.
    return Material(
      color: theme.cardColor,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: const BorderSide(color: AppColors.fieldBorder),
      ),
      child: SwitchListTile(
        value: value,
        onChanged: onChanged,
        contentPadding: const EdgeInsets.fromLTRB(12, 4, 8, 8),
        secondary: Icon(Icons.my_location, color: accent),
        title: Text(
          AppStrings.get('setupLocationTitle'),
          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
        ),
        subtitle: Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Text(
            AppStrings.get(value ? 'setupLocationOn' : 'setupLocationOff'),
            style: TextStyle(
              fontSize: 14,
              height: 1.4,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
        ),
      ),
    );
  }
}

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
        // Its own Material: the setup page's tinted background would hide
        // the tap ink (and trips ListTile's debug check).
        Material(
          type: MaterialType.transparency,
          child: CheckboxListTile(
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
