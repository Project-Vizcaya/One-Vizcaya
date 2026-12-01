// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Photo messages on Report a Problem (mobile review items 29 and 30).
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/l10n/app_strings.dart';
import 'package:one_vizcaya/presentation/screens/report_problem_screen.dart';

void main() {
  String toast({required bool camera, bool stamped = false, bool hasGps = false}) =>
      AppStrings.get(ReportProblemScreen.photoToastKey(
          camera: camera, stamped: stamped, hasGps: hasGps));

  test('"with GPS" only when a GPS point was recorded (item 29)', () {
    expect(toast(camera: true, hasGps: true), contains('GPS location'));
    expect(toast(camera: true, hasGps: false), contains('No GPS location'));
    expect(toast(camera: true, hasGps: false), isNot(contains('time and GPS')));
  });

  test('a gallery photo says it is from the gallery (item 30)', () {
    expect(toast(camera: false), contains('from your gallery'));
  });
}
