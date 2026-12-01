// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/presentation/screens/login_screen.dart';

void main() {
  testWidgets(
    'the button says "Send code" and the helper sits under the field',
    (tester) async {
      await tester.pumpWidget(const MaterialApp(home: LoginScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Send code'), findsOneWidget);
      expect(find.text('Log in'), findsNothing);
      // The field's own helper text, so it sits right under the box.
      expect(
        find.descendant(
          of: find.byType(TextFormField),
          matching: find.text("We'll text a 6-digit code to this number."),
        ),
        findsOneWidget,
      );
    },
  );
}
