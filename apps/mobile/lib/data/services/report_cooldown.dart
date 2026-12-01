// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:shared_preferences/shared_preferences.dart';

/// A short pause between two reports SENT from this phone, so one incident is
/// not filed several times in a row. Only a report actually sent online
/// starts it: a report saved on the phone (no signal) is one report waiting
/// for a connection, never a repeat, and saving one is never held back.
class ReportCooldown {
  ReportCooldown._();

  static const Duration window = Duration(minutes: 5);
  static const String _key = 'last_report_time';

  /// How long until another report can be sent now (zero when it can).
  static Future<Duration> remaining({DateTime? now}) async {
    final prefs = await SharedPreferences.getInstance();
    final last = prefs.getInt(_key) ?? 0;
    final elapsed = (now ?? DateTime.now()).millisecondsSinceEpoch - last;
    final left = window.inMilliseconds - elapsed;
    return left > 0 ? Duration(milliseconds: left) : Duration.zero;
  }

  /// Call after a report was delivered online.
  static Future<void> markSent({DateTime? now}) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setInt(_key, (now ?? DateTime.now()).millisecondsSinceEpoch);
  }
}
