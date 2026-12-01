// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/widgets/sms_cooldown_button.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  testWidgets('resend waits out a visible countdown after the first SMS', (
    tester,
  ) async {
    // The sign-in screen records the first send just before opening the
    // code screen.
    SharedPreferences.setMockInitialValues({
      'last_sms_sent': DateTime.now().millisecondsSinceEpoch.toString(),
    });
    var sent = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(body: SmsCooldownButton(onSend: () => sent++)),
      ),
    );
    await tester.pump();

    final button = find.byType(ElevatedButton);
    expect(tester.widget<ElevatedButton>(button).onPressed, isNull);
    expect(find.textContaining('Resend code in'), findsOneWidget);

    await tester.tap(button);
    expect(sent, 0);

    // Remove the widget so its countdown timer is cancelled.
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('resend is available once the cooldown is over', (tester) async {
    SharedPreferences.setMockInitialValues({
      'last_sms_sent': DateTime.now()
          .subtract(const Duration(minutes: 2))
          .millisecondsSinceEpoch
          .toString(),
    });
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(body: SmsCooldownButton(onSend: () {})),
      ),
    );
    await tester.pump();
    expect(find.text('Resend code'), findsOneWidget);
    expect(
      tester.widget<ElevatedButton>(find.byType(ElevatedButton)).onPressed,
      isNotNull,
    );
  });
}
