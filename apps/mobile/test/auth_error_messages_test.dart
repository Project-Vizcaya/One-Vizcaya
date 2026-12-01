// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/l10n/app_strings.dart';
import 'package:one_vizcaya/core/utils/auth_error_messages.dart';

void main() {
  const codes = [
    'invalid-phone-number',
    'too-many-requests',
    'quota-exceeded',
    'invalid-verification-code',
    'missing-verification-code',
    'session-expired',
    'network-request-failed',
    'timeout',
    'user-disabled',
    'missing-app-credential',
    'web-context-cancelled',
    'something-new',
    null,
  ];

  test('maps Firebase codes to plain-language messages', () {
    expect(authErrorKey('invalid-phone-number'), 'authErrInvalidPhone');
    expect(authErrorKey('too-many-requests'), 'authErrTooManyRequests');
    expect(authErrorKey('quota-exceeded'), 'authErrQuota');
    expect(authErrorKey('invalid-verification-code'), 'authErrWrongCode');
    expect(authErrorKey('session-expired'), 'authErrCodeExpired');
    expect(authErrorKey('network-request-failed'), 'authErrNetwork');
    expect(authErrorKey('timeout'), 'authErrNetwork');
    expect(authErrorKey('user-disabled'), 'signInDisabledAccount');
    expect(authErrorKey('missing-client-identifier'), 'authErrAppCheck');
    expect(authErrorKey('something-new'), 'authErrUnknown');
    expect(authErrorKey(null), 'authErrUnknown');
  });

  test('every message is translated and never shows a raw code', () {
    for (final code in codes) {
      final key = authErrorKey(code);
      final en = authErrorMessage(code, lang: 'English');
      for (final lang in ['Tagalog', 'Ilocano']) {
        final msg = authErrorMessage(code, lang: lang);
        expect(msg, isNot(key), reason: '$code/$lang');
        expect(msg, isNot(en), reason: '$code is English-only in $lang');
      }
      expect(en, isNot(contains('[')), reason: 'no "[code]" in $en');
      if (code != null) expect(en, isNot(contains(code)));
    }
  });

  test('a deleted or deactivated account\'s number gets the agreed message', () {
    expect(
      authErrorMessage('user-disabled', lang: 'English'),
      'This number belonged to a One Vizcaya account that was deleted or '
      "deactivated, so it can't be used to sign in or sign up again for now. "
      'If this is a mistake, contact your MDRRMO.',
    );
  });

  test('support code only for messages that cover several causes', () {
    expect(
      authErrorSupportDetail('missing-app-credential', lang: 'English'),
      'Code for support: missing-app-credential',
    );
    expect(
      authErrorSupportDetail('operation-not-allowed', lang: 'English'),
      'Code for support: operation-not-allowed',
    );
    expect(authErrorSupportDetail('invalid-verification-code'), isNull);
    expect(authErrorSupportDetail('unknown'), isNull);
    expect(authErrorSupportDetail(null), isNull);
  });

  test('reads the code from the error object', () {
    expect(
      authErrorCodeOf(FirebaseAuthException(code: 'quota-exceeded')),
      'quota-exceeded',
    );
    expect(authErrorCodeOf(TimeoutException('slow')), 'timeout');
    expect(authErrorCodeOf(Exception('x')), isNull);
    // The table itself resolves.
    expect(
      AppStrings.get('authErrNetwork', lang: 'English'),
      contains('signal'),
    );
  });
}
