// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

/// Philippine mobile numbers as residents type them.
///
/// Accepts `09XXXXXXXXX`, `9XXXXXXXXX`, `+639XXXXXXXXX` and `639XXXXXXXXX`,
/// with spaces, dashes, dots or brackets anywhere (`0917 123 4567`,
/// `+63 (917) 123-4567`). Returns the number as `+639XXXXXXXXX` (what Firebase
/// phone sign-in needs), or null when [input] is not a PH mobile number.
String? normalizePhMobile(String input) {
  final text = input.trim();
  if (!RegExp(r'^\+?[\d\s().-]+$').hasMatch(text)) return null;
  final digits = text.replaceAll(RegExp(r'\D'), '');
  String? national; // 9XXXXXXXXX
  if (digits.length == 11 && digits.startsWith('09')) {
    national = digits.substring(1);
  } else if (digits.length == 10 && digits.startsWith('9')) {
    national = digits;
  } else if (digits.length == 12 && digits.startsWith('639')) {
    national = digits.substring(2);
  }
  if (national == null) return null;
  // A leading "+" must be followed by the country code.
  if (text.startsWith('+') && !digits.startsWith('63')) return null;
  return '+63$national';
}

/// `+639171234567` → `+63 917 123 4567`, for showing a number back to the
/// resident. Anything else is returned unchanged.
String formatPhMobile(String e164) {
  final m = RegExp(r'^\+63(\d{3})(\d{3})(\d{4})$').firstMatch(e164);
  return m == null ? e164 : '+63 ${m[1]} ${m[2]} ${m[3]}';
}
