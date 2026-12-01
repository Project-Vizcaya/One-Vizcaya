// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';

import '../../core/l10n/app_strings.dart';
import '../state/municipality_state.dart';

/// English / Tagalog / Ilocano before Home (sign-in and setup). It sets the
/// app's own language setting, so the choice carries on into the app and
/// shows in Settings. Each language is named in its own words.
class LanguageSwitch extends StatelessWidget {
  /// Colour of the label and icons; the theme's text colour when null.
  final Color? color;

  const LanguageSwitch({super.key, this.color});

  static const languages = ['English', 'Tagalog', 'Ilocano'];

  @override
  Widget build(BuildContext context) {
    final fg = color ?? Theme.of(context).colorScheme.onSurface;
    return ValueListenableBuilder<String>(
      valueListenable: oneVizcayaState.language,
      builder: (context, lang, _) => PopupMenuButton<String>(
        tooltip: AppStrings.get('selectLanguage'),
        initialValue: lang,
        onSelected: oneVizcayaState.setLanguage,
        itemBuilder: (_) => [
          for (final l in languages)
            CheckedPopupMenuItem<String>(
              value: l,
              checked: l == lang,
              child: Text(l),
            ),
        ],
        child: Semantics(
          label: '${AppStrings.get('languageChoose')}: $lang',
          excludeSemantics: true,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 48), // touch target
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.language, color: fg, size: 20),
                  const SizedBox(width: 6),
                  Text(
                    lang,
                    style: TextStyle(
                      color: fg,
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Icon(Icons.arrow_drop_down, color: fg),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
