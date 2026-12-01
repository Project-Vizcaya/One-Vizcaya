// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Sign-in refused for a deleted (number blocked) or deactivated account
// (test finding 6.3): the login screen shows a clear message instead of the
// raw Firebase error.
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/l10n/app_strings.dart';
import 'package:one_vizcaya/core/utils/disabled_account_message.dart';

void main() {
  tearDown(() => oneVizcayaStateLang = 'English');

  test('user-disabled gets the deleted-or-deactivated message', () {
    final msg = disabledAccountMessage(
      FirebaseAuthException(code: 'user-disabled', message: 'disabled'),
    );
    expect(msg, contains("can't be used to sign in or sign up again"));
    expect(msg, contains('MDRRMO'));
  });

  test('the message follows the app language', () {
    for (final lang in ['Tagalog', 'Ilocano']) {
      oneVizcayaStateLang = lang;
      final msg = disabledAccountMessage(
        FirebaseAuthException(code: 'user-disabled'),
      );
      expect(msg, AppStrings.get('signInDisabledAccount', lang: lang));
      expect(
        msg,
        isNot(AppStrings.get('signInDisabledAccount', lang: 'English')),
        reason: '$lang has its own translation',
      );
    }
  });

  test('other errors keep the screen\'s own message', () {
    expect(
      disabledAccountMessage(
        FirebaseAuthException(code: 'invalid-verification-code'),
      ),
      isNull,
    );
    expect(disabledAccountMessage(Exception('network')), isNull);
  });

  test(
    'the delete dialog and final message mention the 24-month block in every language',
    () {
      for (final lang in ['English', 'Tagalog', 'Ilocano']) {
        for (final key in [
          'deleteBlockedTitle',
          'deleteBlockedBody',
          'accountDeleted',
        ]) {
          expect(
            AppStrings.get(key, lang: lang),
            contains('24'),
            reason: '$key in $lang',
          );
        }
      }
    },
  );
}
