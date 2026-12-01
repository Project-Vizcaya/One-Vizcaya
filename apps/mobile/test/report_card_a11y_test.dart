// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Report card and report form: dark-mode sheets, tap targets, screen-reader
// labels (mobile review items 23, 26, 27). Runs without Firebase: the
// feedback check fails quietly, so a solved report offers "Rate Resolution".
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/domain/enums/report_category.dart';
import 'package:one_vizcaya/domain/enums/report_priority.dart';
import 'package:one_vizcaya/domain/enums/report_status.dart';
import 'package:one_vizcaya/domain/models/problem_report.dart';
import 'package:one_vizcaya/presentation/widgets/report_status_card.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'report_flow_test.dart' show mockToasts, pumpReportScreen;

ProblemReport _solved() => ProblemReport(
      id: 'r1',
      category: ReportCategory.infrastructureAndRoads,
      description: 'Pothole fixed near the school.',
      location: 'Purok 2',
      municipality: 'Bambang',
      status: ReportStatus.solved,
      priority: ReportPriority.medium,
      reportedAt: DateTime(2026, 11, 3, 8, 30),
      incidentId: 'NV-BAM-20261103-ABC123',
    );

Future<void> _pumpCard(WidgetTester t, {ThemeData? theme, double width = 390}) async {
  t.view.physicalSize = Size(width, 1200);
  t.view.devicePixelRatio = 1.0;
  addTearDown(t.view.reset);
  await t.pumpWidget(MaterialApp(
    theme: theme,
    home: Scaffold(
      body: SingleChildScrollView(
        child: ReportStatusCard(report: _solved(), lguColor: Colors.green),
      ),
    ),
  ));
  await t.pump(const Duration(milliseconds: 300));
}

Color? _sheetColor(WidgetTester t, String title) {
  final box = t.widget<Container>(find
      .ancestor(of: find.text(title), matching: find.byType(Container))
      .last);
  return (box.decoration as BoxDecoration?)?.color;
}

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    mockToasts();
  });

  group('dark mode sheets use the theme surface (item 23)', () {
    testWidgets('rating sheet', (t) async {
      final dark = ThemeData.dark();
      await _pumpCard(t, theme: dark, width: 600);
      await t.tap(find.text('Rate Resolution'));
      await t.pump();
      await t.pump(const Duration(seconds: 1));
      expect(_sheetColor(t, 'How was this resolved?'), dark.colorScheme.surface);
    });

    testWidgets('photo picker sheet', (t) async {
      final dark = ThemeData.dark();
      await pumpReportScreen(t, theme: dark);
      await t.tap(find.text('Attach Photo Evidence (Optional)'));
      await t.pumpAndSettle();
      expect(_sheetColor(t, 'Attach Photo Evidence'), dark.colorScheme.surface);
    });
  });

  group('report card tap targets and stars (item 26)', () {
    testWidgets('Rate Resolution and Show QR are at least 48 dp tall', (t) async {
      await _pumpCard(t);
      for (final label in ['Rate Resolution', 'Show QR']) {
        final button = find.ancestor(
            of: find.text(label), matching: find.byWidgetPredicate((w) => w is ButtonStyleButton));
        expect(t.getSize(button.first).height, greaterThanOrEqualTo(48), reason: label);
      }
    });

    testWidgets('each star is a 48 dp button a screen reader can use', (t) async {
      final handle = t.ensureSemantics();
      await _pumpCard(t);
      await t.tap(find.text('Rate Resolution'));
      await t.pump();
      await t.pump(const Duration(seconds: 1));
      final star3 = find.bySemanticsLabel('Rate 3 of 5 stars');
      expect(star3, findsOneWidget);
      expect(t.getSize(star3).height, greaterThanOrEqualTo(48));
      expect(t.getSemantics(star3), containsSemantics(isButton: true, isSelected: false));
      await t.tap(star3);
      await t.pump(const Duration(milliseconds: 300));
      expect(t.getSemantics(find.bySemanticsLabel('Rate 3 of 5 stars')),
          containsSemantics(isSelected: true));
      handle.dispose();
    });
  });

  group('screen-reader labels on the form (item 27)', () {
    testWidgets('send-mode choices and the category search are labelled', (t) async {
      final handle = t.ensureSemantics();
      await pumpReportScreen(t);
      expect(find.bySemanticsLabel(RegExp(r'^Send now')), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp(r'^Save, send later')), findsOneWidget);
      expect(find.bySemanticsLabel(RegExp(r'Search problem categories')), findsOneWidget);
      handle.dispose();
    });
  });
}
