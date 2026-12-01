// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Mobile review 17: the number older versions saved for "Sign in with
// Biometrics" is forgotten when the session ends.
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/features/auth/data/repositories/auth_repository.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  test('clearSavedSignIn removes the saved phone number only', () async {
    SharedPreferences.setMockInitialValues({
      'saved_phone_number': '09171234567',
      'language': 'Ilocano',
    });
    await AuthRepository.clearSavedSignIn();
    final prefs = await SharedPreferences.getInstance();
    expect(prefs.getString('saved_phone_number'), isNull);
    expect(prefs.getString('language'), 'Ilocano');
  });
}
