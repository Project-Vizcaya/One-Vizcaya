// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// One date format app-wide, in Philippine time (mobile review item 36).
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/utils/app_dates.dart';

void main() {
  test('day month year, 12-hour time, Manila time whatever the phone zone', () {
    final t = DateTime.utc(2026, 11, 30, 7, 45); // 3:45 PM in Manila
    expect(AppDates.dateTime(t), '30 Nov 2026, 3:45 PM');
    expect(AppDates.date(t), '30 Nov 2026');
  });

  test('crosses midnight into the Manila date', () {
    expect(AppDates.date(DateTime.utc(2026, 11, 30, 17, 0)), '1 Dec 2026');
  });
}
