// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Every sign-in, setup and privacy-summary string (mobile review P2-P7) is
// in English, Tagalog and Ilocano: the three blocks hold the same keys.
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/l10n/app_strings.dart';

void main() {
  test('the sign-in block has the same keys in EN, TL and IL', () {
    final source = File('lib/core/l10n/app_strings.dart').readAsStringSync();
    final blocks = RegExp(
      r'// ── Sign-in and setup \(mobile review P2–P7\) ──(.*?)// ── end sign-in and setup ──',
      dotAll: true,
    ).allMatches(source).map((m) => m[1]!).toList();
    expect(blocks, hasLength(3)); // English, Tagalog, Ilocano
    final keys = [
      for (final b in blocks)
        RegExp(
          r"^\s*'(\w+)':",
          multiLine: true,
        ).allMatches(b).map((m) => m[1]!).toSet(),
    ];
    expect(keys[0], isNotEmpty);
    expect(keys[1], keys[0], reason: 'Tagalog');
    expect(keys[2], keys[0], reason: 'Ilocano');
    for (final key in keys[0]) {
      for (final lang in ['Tagalog', 'Ilocano']) {
        expect(
          AppStrings.get(key, lang: lang).trim(),
          isNotEmpty,
          reason: '$key $lang',
        );
      }
    }
  });
}
