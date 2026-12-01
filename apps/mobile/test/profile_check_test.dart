// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/presentation/widgets/auth_gate.dart';

void main() {
  const complete = {'name': 'Juan Dela Cruz', 'municipality': 'Bambang'};

  test('a complete profile goes Home, from the server or the phone', () {
    expect(profileCheckFor(complete, fromCache: false), ProfileCheck.ready);
    expect(profileCheckFor(complete, fromCache: true), ProfileCheck.ready);
  });

  test('setup only when the server says the profile is incomplete', () {
    expect(profileCheckFor(null, fromCache: false), ProfileCheck.needsSetup);
    expect(
      profileCheckFor({
        'name': '',
        'municipality': 'Bambang',
      }, fromCache: false),
      ProfileCheck.needsSetup,
    );
    expect(
      profileCheckFor({'name': 'Juan'}, fromCache: false),
      ProfileCheck.needsSetup,
    );
  });

  test('weak signal: a missing or partial copy on the phone is a retry, '
      'not setup and consent again', () {
    expect(profileCheckFor(null, fromCache: true), ProfileCheck.unavailable);
    expect(
      profileCheckFor({'phoneNumber': '+639171234567'}, fromCache: true),
      ProfileCheck.unavailable,
    );
  });
}
