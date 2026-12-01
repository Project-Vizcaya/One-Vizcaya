// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Report a Problem flow (mobile review P1–P7). Runs without Firebase: the
// screen's Firebase calls are only made on submit, and the connectivity probe
// sees flutter_test's fake HTTP (status 400), i.e. "offline".
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart';
import 'package:one_vizcaya/core/constants/app_constants.dart';
import 'package:one_vizcaya/data/services/geolocator_service.dart';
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

class FakeGps extends GeolocatorService {
  @override
  Future<Position?> getCurrentLocation() async => Position(
        latitude: 16.38512,
        longitude: 121.10944,
        timestamp: DateTime(2026, 11, 30),
        accuracy: 5,
        altitude: 0,
        altitudeAccuracy: 0,
        heading: 0,
        headingAccuracy: 0,
        speed: 0,
        speedAccuracy: 0,
      );
}

Widget reportScreenHost({double textScale = 1.0, ThemeData? theme, GeolocatorService? gps}) =>
    MaterialApp(
      theme: theme,
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(textScale)),
        child: child!,
      ),
      home: ReportProblemScreen(locationService: gps),
    );

/// A phone-width view tall enough to show the whole form without scrolling.
Future<void> pumpReportScreen(WidgetTester t,
    {double textScale = 1.0, ThemeData? theme, GeolocatorService? gps, double height = 6000}) async {
  t.view.physicalSize = Size(390, height);
  t.view.devicePixelRatio = 1.0;
  addTearDown(t.view.reset);
  await t.pumpWidget(reportScreenHost(textScale: textScale, theme: theme, gps: gps));
  await t.pump(const Duration(seconds: 1)); // connectivity probe -> offline
}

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
      await pumpReportScreen(t);
      // The probe found no internet, so the form starts in "save, send later".
      expect(find.textContaining("Texting (SMS) reports isn't available for Bambang"),
          findsOneWidget);
      expect(find.textContaining('Send via SMS'), findsNothing);
    });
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

  group('where it is: GPS optional, works offline (items 3, 4, 28)', () {
    testWidgets('GPS and photo buttons stay enabled when saving offline', (t) async {
      await pumpReportScreen(t);
      expect(find.text('Save, send later'), findsOneWidget);
      final gps = t.widget<OutlinedButton>(find.ancestor(
          of: find.text('Attach Precise Location (GPS)'), matching: find.byWidgetPredicate((w) => w is OutlinedButton)));
      expect(gps.onPressed, isNotNull);
      final photo = t.widget<OutlinedButton>(find.ancestor(
          of: find.text('Attach Photo Evidence (Optional)'), matching: find.byWidgetPredicate((w) => w is OutlinedButton)));
      expect(photo.onPressed, isNotNull);
    });

    testWidgets('Attach GPS keeps the landmark the resident typed', (t) async {
      await pumpReportScreen(t, gps: FakeGps());
      final landmark = find.widgetWithText(TextFormField, 'Landmark or address');
      await t.enterText(landmark, 'Beside the chapel');
      await t.tap(find.text('Attach Precise Location (GPS)'));
      await t.pump();
      expect(find.text('Beside the chapel'), findsOneWidget);
      expect(find.text('GPS: 16.38512, 121.10944'), findsOneWidget);
      expect(find.text('GPS attached ✓'), findsOneWidget);
      await t.pump(const Duration(seconds: 5)); // let the toast's timer finish
    });

    testWidgets('with no landmark, barangay or GPS the error says what is needed', (t) async {
      await pumpReportScreen(t);
      await t.tap(find.text('Vehicular Accident / Road Crash'));
      await t.pump();
      await t.ensureVisible(find.text('Submit Report'));
      await t.tap(find.text('Submit Report'));
      await t.pump();
      expect(find.text('Tell us where it is: type a landmark, pick a barangay, or attach GPS.'),
          findsOneWidget);
      expect(find.textContaining('attach your GPS location before'), findsNothing);
    });
  });

  group('category first (items 34, 35, 24)', () {
    testWidgets('every severity can be browsed without picking one first', (t) async {
      await pumpReportScreen(t);
      expect(find.text('Vehicular Accident / Road Crash'), findsOneWidget); // critical
      expect(find.text('Online Scam / Cyber Fraud'), findsOneWidget); // high
      expect(find.text('Infrastructure & Roads'), findsOneWidget); // medium
      expect(find.text('Lost & Found / Document Request'), findsOneWidget); // low
    });

    testWidgets('picking a category shows its severity; "for someone else" comes after it',
        (t) async {
      await pumpReportScreen(t);
      final categoryY = t.getTopLeft(find.text('Select Problem Category')).dy;
      final proxyY = t.getTopLeft(find.text("I'm filing this for someone else")).dy;
      expect(proxyY, greaterThan(categoryY));
      await t.tap(find.text('Online Scam / Cyber Fraud'));
      await t.pump();
      expect(find.text('Severity: High'), findsOneWidget);
    });

    for (final scale in [1.0, 2.0]) {
      testWidgets('no overflow at 390 dp with text x$scale', (t) async {
        await pumpReportScreen(t, textScale: scale, height: 12000);
        expect(t.takeException(), isNull);
        await t.tap(find.text('Lost & Found / Document Request'));
        await t.pump();
        expect(t.takeException(), isNull);
      });
    }
  });

  group('description length (item 32)', () {
    testWidgets('10–500 characters; the counter is not red while typing', (t) async {
      await pumpReportScreen(t);
      final field = find.widgetWithText(TextFormField, 'Brief Description');
      await t.enterText(field, 'Fal');
      await t.pump();
      final counter = t.widget<Text>(find.text('3 / 500'));
      final errorColor = Theme.of(t.element(field)).colorScheme.error;
      expect(counter.style?.color, isNot(errorColor));

      await t.tap(find.text('Infrastructure & Roads'));
      await t.pump();
      await t.ensureVisible(find.text('Submit Report'));
      await t.tap(find.text('Submit Report'));
      await t.pump();
      expect(find.text('Please write at least 10 characters so the LGU knows what to do.'),
          findsOneWidget);
      expect(t.widget<Text>(find.text('3 / 500')).style?.color, errorColor);

      await t.enterText(field, 'x' * 600);
      await t.pump();
      expect(find.text('500 / 500'), findsOneWidget);
    });
  });
}
