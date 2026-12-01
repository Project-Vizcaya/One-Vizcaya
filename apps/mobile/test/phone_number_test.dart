// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/utils/phone_number.dart';

void main() {
  group('normalizePhMobile', () {
    test('accepts the ways residents write their number', () {
      const ok = {
        '09171234567': '+639171234567',
        '9171234567': '+639171234567',
        '+639171234567': '+639171234567',
        '639171234567': '+639171234567',
        '0917 123 4567': '+639171234567',
        '0917-123-4567': '+639171234567',
        '+63 917 123 4567': '+639171234567',
        '+63-917-123-4567': '+639171234567',
        '+63 (917) 123-4567': '+639171234567',
        '  0917.123.4567  ': '+639171234567',
        '0998 765 4321': '+639987654321',
      };
      ok.forEach((input, expected) {
        expect(normalizePhMobile(input), expected, reason: input);
      });
    });

    test('rejects anything that is not a PH mobile number', () {
      const bad = [
        '',
        '   ',
        '0917123456', // 10 digits starting with 0
        '091712345678', // 12 digits
        '08171234567', // not a mobile prefix
        '8171234567',
        '+09171234567', // "+" without the country code
        '+9171234567',
        '+1 917 123 4567',
        '6391712345', // too short
        '0917abc4567',
        '0917 123 4567 ext 2',
        '++639171234567',
      ];
      for (final input in bad) {
        expect(normalizePhMobile(input), isNull, reason: input);
      }
    });
  });

  test('formatPhMobile groups the digits for display', () {
    expect(formatPhMobile('+639171234567'), '+63 917 123 4567');
    expect(formatPhMobile('something else'), 'something else');
  });
}
