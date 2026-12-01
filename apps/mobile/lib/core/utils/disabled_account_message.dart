// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:firebase_auth/firebase_auth.dart';

import '../l10n/app_strings.dart';

/// The message to show when sign-in is refused because the account is
/// disabled: a deleted account whose number stays blocked for 24 months
/// (test finding 6.3), or an account an administrator deactivated. Returns
/// null for any other error, so the caller shows its usual message.
String? disabledAccountMessage(Object error) {
  if (error is FirebaseAuthException && error.code == 'user-disabled') {
    return AppStrings.get('signInDisabledAccount');
  }
  return null;
}
