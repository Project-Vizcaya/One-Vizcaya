// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Report a Problem flow (mobile review P1–P7). Runs without Firebase: the
// screen's Firebase calls are only made on submit, and the connectivity probe
// sees flutter_test's fake HTTP (status 400), i.e. "offline".
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/constants/app_constants.dart';
import 'package:one_vizcaya/data/services/report_cooldown.dart';
import 'package:one_vizcaya/presentation/screens/report_problem_screen.dart';
import 'package:one_vizcaya/presentation/state/municipality_state.dart';
import 'package:one_vizcaya/presentation/widgets/report_outcome_dialog.dart';
import 'package:shared_preferences/shared_preferences.dart';

void mockToasts() {
  TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
      .setMockMethodCallHandler(
          const MethodChannel('PonnamKarthik/fluttertoast'), (_) async => true);
}

Widget reportScreenHost({double textScale = 1.0, ThemeData? theme}) => MediaQuery(
      data: MediaQueryData(
        size: const Size(390, 844),
        textScaler: TextScaler.linear(textScale),
      ),
      child: MaterialApp(
        theme: theme,
        home: const ReportProblemScreen(),
      ),
    );

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    mockToasts();
    oneVizcayaState.selectedMunicipality.value = 'Bambang';
  });

  group('SMS only to a confirmed town number (item 1)', () {
    test('the placeholder number counts as "no number"', () {
      for (final town in AppConstants.municipalities) {
        expect(AppConstants.smsHotlineFor(town), isNull, reason: town);
      }
      expect(AppConstants.smsHotlineFor('Nowhere'), isNull);
    });

    testWidgets('offline mode explains that SMS is not available', (t) async {
      t.view.physicalSize = const Size(390, 2400);
      t.view.devicePixelRatio = 1.0;
      addTearDown(t.view.reset);
      await t.pumpWidget(reportScreenHost());
      await t.pump(const Duration(seconds: 1));
      // The probe found no internet, so the form starts in "save, send later".
      expect(find.textContaining("Texting (SMS) reports isn't available for Bambang"),
          findsOneWidget);
      expect(find.textContaining('Send via SMS'), findsNothing);
    }, skip: true); // enabled with the category-first selector (item 34)
  });

  group('one report when offline (items 2, 6)', () {
    test('the SMS text carries the same reference as the saved report', () {
      final body = ReportProblemScreen.smsBodyFor({
        'reportId': 'abc123',
        'municipality': 'Bambang',
        'category': 'Flooding / Severe Drainage Issue',
        'location': 'Near the bridge',
        'description': 'Water over the road',
        'barangay': 'Poblacion',
        'latitude': 16.38,
        'longitude': 121.1,
      });
      expect(body, contains('Ref: abc123'));
      expect(body, contains('same Ref'));
      expect(body, contains('GPS: 16.38000, 121.10000'));
    });

    test('the pause between reports starts only when one is SENT', () async {
      expect(await ReportCooldown.remaining(), Duration.zero);
      final t0 = DateTime(2026, 11, 30, 15);
      await ReportCooldown.markSent(now: t0);
      expect(await ReportCooldown.remaining(now: t0.add(const Duration(minutes: 1))),
          greaterThan(Duration.zero));
      expect(await ReportCooldown.remaining(now: t0.add(const Duration(minutes: 6))),
          Duration.zero);
    });
  });

  group('outcome dialog (items 6, 31)', () {
    Future<void> openReportPage(WidgetTester t, Future<void> Function(BuildContext) onDone) async {
      await t.pumpWidget(MaterialApp(
        routes: {'/status': (_) => const Scaffold(body: Text('MY REPORTS PAGE'))},
        home: Builder(
          builder: (home) => Scaffold(
            body: Column(children: [
              const Text('HOME PAGE'),
              ElevatedButton(
                onPressed: () => Navigator.of(home).push(MaterialPageRoute(
                  builder: (page) => Scaffold(
                    body: Center(
                      child: ElevatedButton(
                        onPressed: () => onDone(page),
                        child: const Text('SUBMIT'),
                      ),
                    ),
                  ),
                )),
                child: const Text('OPEN'),
              ),
            ]),
          ),
        ),
      ));
      await t.tap(find.text('OPEN'));
      await t.pumpAndSettle();
    }

    Future<void> sentFlow(BuildContext page, Stream<String?> id) async {
      final next = await showReportOutcomeDialog(page,
          sent: true, municipality: 'Bambang', incidentId: id);
      if (page.mounted) leaveReportScreen(page, next);
    }

    testWidgets('shows the incident ID once the server has assigned it', (t) async {
      await openReportPage(t, (p) => sentFlow(p, Stream.value('NV-BAM-20261130-A1B2C3')));
      await t.tap(find.text('SUBMIT'));
      await t.pumpAndSettle();
      expect(find.text('Report sent'), findsOneWidget);
      expect(find.text('NV-BAM-20261130-A1B2C3'), findsOneWidget);
      expect(find.textContaining('municipal engineering database'), findsNothing);
    });

    testWidgets('until then it says where the reference will appear', (t) async {
      await openReportPage(t, (p) => sentFlow(p, const Stream.empty()));
      await t.tap(find.text('SUBMIT'));
      await t.pumpAndSettle();
      expect(find.textContaining('will appear in My Reports'), findsOneWidget);
    });

    testWidgets('tapping outside the dialog goes back Home (no blank form)', (t) async {
      await openReportPage(t, (p) => sentFlow(p, const Stream.empty()));
      await t.tap(find.text('SUBMIT'));
      await t.pumpAndSettle();
      await t.tapAt(const Offset(5, 5)); // the barrier
      await t.pumpAndSettle();
      expect(find.text('SUBMIT'), findsNothing);
      expect(find.text('HOME PAGE'), findsOneWidget);
    });

    testWidgets('"See My Reports" replaces the form with My Reports', (t) async {
      await openReportPage(t, (p) => sentFlow(p, const Stream.empty()));
      await t.tap(find.text('SUBMIT'));
      await t.pumpAndSettle();
      await t.tap(find.text('See My Reports'));
      await t.pumpAndSettle();
      expect(find.text('MY REPORTS PAGE'), findsOneWidget);
      expect(find.text('SUBMIT'), findsNothing);
    });

    testWidgets('saved offline: the title says it will send later; no SMS without a number',
        (t) async {
      await openReportPage(t, (p) async {
        final next = await showReportOutcomeDialog(p, sent: false, municipality: 'Bambang');
        if (p.mounted) leaveReportScreen(p, next);
      });
      await t.tap(find.text('SUBMIT'));
      await t.pumpAndSettle();
      expect(find.text("Saved — will send when you're back online"), findsOneWidget);
      expect(find.text('Also text it'), findsNothing);
      await t.tap(find.text('Done'));
      await t.pumpAndSettle();
      expect(find.text('HOME PAGE'), findsOneWidget);
    });

    testWidgets('with a confirmed number, texting is an explicit, explained choice',
        (t) async {
      await openReportPage(t, (p) async {
        await showReportOutcomeDialog(p,
            sent: false, municipality: 'Bambang', smsHotline: '+639170000000');
      });
      await t.tap(find.text('SUBMIT'));
      await t.pumpAndSettle();
      expect(find.text('Also text it'), findsOneWidget);
      expect(find.textContaining('same reference number'), findsOneWidget);
    });
  });
}
