// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:intl/intl.dart';

/// The one way the app writes dates: "30 Nov 2026, 3:45 PM" (or
/// "30 Nov 2026" without the time), always in Philippine time (UTC+8, no
/// daylight saving) whatever time zone the phone is set to. Day-month-year
/// with the month as a word can't be misread as month/day.
class AppDates {
  AppDates._();

  static DateTime _manila(DateTime t) =>
      t.toUtc().add(const Duration(hours: 8));

  static String dateTime(DateTime t) =>
      DateFormat('d MMM yyyy, h:mm a', 'en_US').format(_manila(t));

  static String date(DateTime t) =>
      DateFormat('d MMM yyyy', 'en_US').format(_manila(t));
}
