// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';

import '../l10n/app_strings.dart';

// The one place that turns a sign-in failure into words a resident can act on
// (EN/TL/IL, in AppStrings). Every sign-in screen uses it, so a new case (for
// example `user-disabled` for a deleted account's number) is added here once.

/// The Firebase error code of [error], `timeout` for a [TimeoutException],
/// or null when there is none.
String? authErrorCodeOf(Object error) {
  if (error is FirebaseAuthException) return error.code;
  if (error is TimeoutException) return 'timeout';
  return null;
}

/// The AppStrings key of the message for a Firebase Auth error [code].
String authErrorKey(String? code) {
  switch (code) {
    case 'invalid-phone-number':
    case 'missing-phone-number':
      return 'authErrInvalidPhone';
    case 'too-many-requests':
      return 'authErrTooManyRequests';
    case 'quota-exceeded':
      return 'authErrQuota';
    case 'invalid-verification-code':
      return 'authErrWrongCode';
    case 'missing-verification-code':
      return 'authErrMissingCode';
    case 'session-expired':
    case 'code-expired':
    case 'invalid-verification-id':
    case 'missing-verification-id':
      return 'authErrCodeExpired';
    case 'network-request-failed':
    case 'timeout':
      return 'authErrNetwork';
    // A deleted account's number (blocked for 24 months, test 6.3) or an
    // account an administrator deactivated.
    case 'user-disabled':
      return 'signInDisabledAccount';
    // Play Integrity / reCAPTCHA did not vouch for this phone, or the
    // resident closed the reCAPTCHA page.
    case 'missing-app-credential':
    case 'invalid-app-credential':
    case 'app-not-authorized':
    case 'captcha-check-failed':
    case 'missing-client-identifier':
    case 'web-context-cancelled':
    case 'web-context-already-presented':
    case 'web-network-request-failed':
      return 'authErrAppCheck';
    default:
      return 'authErrUnknown';
  }
}

/// A plain sentence with a next step for a Firebase Auth error [code].
String authErrorMessage(String? code, {String? lang}) =>
    AppStrings.get(authErrorKey(code), lang: lang);

/// "Code for support: …" small print for the messages that cover several
/// causes (the unknown and security-check ones), so a help desk can tell them
/// apart. Null for the rest, whose message already names the cause.
String? authErrorSupportDetail(String? code, {String? lang}) {
  final key = authErrorKey(code);
  if (code == null ||
      code == 'unknown' ||
      (key != 'authErrUnknown' && key != 'authErrAppCheck')) {
    return null;
  }
  return AppStrings.get(
    'authErrorSupportCode',
    lang: lang,
  ).replaceAll('{code}', code);
}
