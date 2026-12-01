// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/presentation/widgets/otp_code_field.dart';

void main() {
  Future<TextEditingController> pump(WidgetTester tester) async {
    final controller = TextEditingController();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(body: OtpCodeField(controller: controller)),
      ),
    );
    return controller;
  }

  testWidgets('pasting a spaced or dashed code keeps all six digits', (
    tester,
  ) async {
    final controller = await pump(tester);
    const pasted = {
      '123 456': '123456',
      '123-456': '123456',
      ' 1 2 3 4 5 6 ': '123456',
      'Code: 654321': '654321',
      '1234567': '123456',
    };
    for (final entry in pasted.entries) {
      controller.clear();
      await tester.enterText(find.byType(TextField), entry.key);
      expect(controller.text, entry.value, reason: entry.key);
    }
  });

  testWidgets('has a visible label and SMS-code autofill', (tester) async {
    await pump(tester);
    expect(find.text('6-digit code'), findsOneWidget);
    final field = tester.widget<TextField>(find.byType(TextField));
    expect(field.autofillHints, contains(AutofillHints.oneTimeCode));
    expect(field.keyboardType, TextInputType.number);
  });
}
