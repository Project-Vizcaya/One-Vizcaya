// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:geolocator/geolocator.dart' show Position;
import '../../core/constants/app_constants.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/services/nv_geofence.dart';
import '../../core/theme/app_colors.dart';
import '../../core/utils/color_utils.dart';
import '../../core/utils/phone_number.dart';
import '../../data/services/geolocator_service.dart';
import '../../features/auth/data/repositories/auth_repository.dart';
import '../state/municipality_state.dart';
import '../widgets/inline_error_banner.dart';
import '../../features/auth/presentation/screens/privacy_policy_screen.dart';

/// The town colour as text, icon and outline colour on the setup page's
/// tinted [page] background: 4.5:1 in light and dark mode, also for the light
/// town colours (Bagabag, Kasibu, Villaverde, Aritao).
Color setupAccent(Color town, Color page, Brightness brightness) =>
    ColorUtils.textSafeAccent(ColorUtils.readableAccent(town, brightness), page);

/// What "Complete Setup" is doing, so the button can say it.
enum _Step { idle, locating, saving }

class MunicipalitySetupScreen extends StatefulWidget {
  const MunicipalitySetupScreen({super.key});

  @override
  _MunicipalitySetupScreenState createState() => _MunicipalitySetupScreenState();
}

class _MunicipalitySetupScreenState extends State<MunicipalitySetupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  String? _selectedTown;
  bool _hasAcceptedPrivacy = false;
  _Step _step = _Step.idle;
  Completer<void>? _skipLocation; // completed by "Skip location"
  String? _saveError; // AppStrings key, shown above the button

  Color _getMunicipalityColor(String? name) {
    if (name == null) return const Color(0xFF00796B);
    final theme = AppConstants.municipalityThemes[name];
    if (theme != null) return theme['appBarColor'] as Color;
    return const Color(0xFF00796B);
  }

  Future<void> _completeSetup() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedTown == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(AppStrings.get('selectMunicipality'))),
      );
      return;
    }

    setState(() {
      _step = _Step.locating;
      _saveError = null;
    });

    // ── Residency check (GPS fast-path, Option 3) ───────────────────────
    // Verify the registrant is physically inside Nueva Vizcaya. If so they
    // are auto "gps_verified"; otherwise they remain "unverified" and can
    // later be certified by their Barangay/Municipal LGU (document path).
    // A spoofed (mock) location is never auto-verified.
    final residency = await _checkResidency();
    if (!mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    if (residency['lat'] == null) {
      messenger.showSnackBar(
        SnackBar(content: Text(AppStrings.get('setupNoLocation'))),
      );
    }
    setState(() => _step = _Step.saving);

    try {
      var savedOnPhoneOnly = false;
      final user = FirebaseAuth.instance.currentUser;
      if (user != null) {
        final ref = FirebaseFirestore.instance.collection('users').doc(user.uid);
        // Check existence so createdAt is never overwritten on re-setup. On a
        // weak signal, the copy on the phone will do; with none, it fails
        // below and the resident can try again.
        DocumentSnapshot<Map<String, dynamic>> existing;
        try {
          existing = await ref.get().timeout(const Duration(seconds: 15));
        } on TimeoutException {
          existing = await ref.get(const GetOptions(source: Source.cache));
        }
        final isNew = !existing.exists || existing.data()?['createdAt'] == null;

        final write = ref.set({
          'uid': user.uid,
          'name': _nameController.text.trim(),
          'phoneNumber': user.phoneNumber ?? '',
          'municipality': _selectedTown,
          'role': 'citizen',
          if (isNew) 'createdAt': FieldValue.serverTimestamp(),
          'consentGiven': true,
          'consentTimestamp': FieldValue.serverTimestamp(),
          // Only set/upgrade residency on the GPS-verified path; never downgrade
          // an already-certified account.
          if (existing.data()?['residencyStatus'] != 'certified') ...{
            'residencyStatus': residency['status'],
            'residencyMethod': 'gps',
            'residencyCheckedAt': FieldValue.serverTimestamp(),
            'residencyLat': residency['lat'],
            'residencyLng': residency['lng'],
            'residencyMocked': residency['mocked'],
          },
        }, SetOptions(merge: true));
        try {
          await write.timeout(const Duration(seconds: 20));
        } on TimeoutException {
          // Firestore keeps the write on this phone and sends it when the
          // signal returns, so the resident can go on.
          savedOnPhoneOnly = true;
        }
      }

      oneVizcayaState.selectedMunicipality.value = _selectedTown!;
      if (savedOnPhoneOnly) {
        messenger.showSnackBar(
          SnackBar(content: Text(AppStrings.get('setupSavedOffline'))),
        );
      }
      if (mounted) Navigator.of(context).pushReplacementNamed('/home');
    } catch (e) {
      debugPrint('Setup save failed: $e');
      if (mounted) {
        setState(() {
          _step = _Step.idle;
          _saveError = 'setupSaveFailed';
        });
      }
    }
  }

  // "Not your number?": back to the sign-in screen.
  Future<void> _signOut() async {
    await AuthRepository.signOut();
    if (mounted) {
      Navigator.of(context).pushNamedAndRemoveUntil('/', (route) => false);
    }
  }

  // Captures the registrant's GPS once and tests it against the Nueva Vizcaya
  // boundary. Returns the residency outcome; a missing/denied or spoofed (mock)
  // location yields 'unverified' (they can be certified by their LGU instead).
  // Gives up after 30 s, or when the resident taps "Skip location".
  Future<Map<String, dynamic>> _checkResidency() async {
    final skip = _skipLocation = Completer<void>();
    try {
      final pos = await Future.any<Position?>([
        GeolocatorService().getCurrentLocation().timeout(
          const Duration(seconds: 30),
          onTimeout: () => null,
        ),
        skip.future.then((_) => null),
      ]);
      if (pos == null) {
        return {'status': 'unverified', 'lat': null, 'lng': null, 'mocked': false};
      }
      final mocked = pos.isMocked;
      final inside = NvGeofence.contains(pos.latitude, pos.longitude);
      return {
        'status': (inside && !mocked) ? 'gps_verified' : 'unverified',
        'lat': pos.latitude,
        'lng': pos.longitude,
        'mocked': mocked,
      };
    } catch (_) {
      return {'status': 'unverified', 'lat': null, 'lng': null, 'mocked': false};
    }
  }

  @override
  void dispose() {
    _nameController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final activeColor = _getMunicipalityColor(_selectedTown);
    // A light tint of the town colour over the theme's background (it was
    // always near-white, so dark mode put light text on it).
    final pageColor =
        Color.lerp(theme.scaffoldBackgroundColor, activeColor, 0.05)!;
    final accent = setupAccent(activeColor, pageColor, theme.brightness);
    final onActive = ColorUtils.readableTextOn(activeColor);
    final phone = FirebaseAuth.instance.currentUser?.phoneNumber ?? '';
    final canProceed = _selectedTown != null &&
        _hasAcceptedPrivacy &&
        _nameController.text.trim().isNotEmpty;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          'Welcome to One Vizcaya',
          style: TextStyle(color: onActive, fontWeight: FontWeight.w600),
        ),
        centerTitle: true,
        backgroundColor: activeColor,
        foregroundColor: onActive,
        automaticallyImplyLeading: false,
      ),
      body: AnimatedContainer(
        duration: const Duration(milliseconds: 300),
        color: pageColor,
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(32.0),
            child: Form(
              key: _formKey,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  AnimatedSwitcher(
                    duration: const Duration(milliseconds: 300),
                    child: Icon(
                      Icons.person_pin_circle_outlined,
                      key: ValueKey(activeColor.value),
                      size: 80,
                      color: accent,
                    ),
                  ),
                  const SizedBox(height: 24),

                  AnimatedDefaultTextStyle(
                    duration: const Duration(milliseconds: 300),
                    style: Theme.of(context).textTheme.headlineSmall!.copyWith(
                      color: accent,
                      fontWeight: FontWeight.bold,
                    ),
                    child: const Text(
                      'Set Up Your Profile',
                      textAlign: TextAlign.center,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Your name and municipality help us route your reports to the right LGU.',
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: 36),

                  // ── Full Name ──
                  TextFormField(
                    controller: _nameController,
                    textCapitalization: TextCapitalization.words,
                    onChanged: (_) => setState(() {}),
                    decoration: InputDecoration(
                      labelText: 'Full Name *',
                      hintText: 'e.g. Juan Dela Cruz',
                      prefixIcon: Icon(Icons.person_outline, color: accent),
                      focusedBorder: OutlineInputBorder(
                        borderSide: BorderSide(color: accent, width: 2),
                      ),
                      enabledBorder: const OutlineInputBorder(
                        borderSide: BorderSide(color: AppColors.fieldBorder),
                      ),
                      labelStyle: TextStyle(color: accent),
                    ),
                    validator: (v) {
                      if (v == null || v.trim().isEmpty) {
                        return 'Please enter your full name.';
                      }
                      if (v.trim().length < 3) {
                        return 'Name must be at least 3 characters.';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 20),

                  // ── Municipality ──
                  DropdownButtonFormField<String>(
                    value: _selectedTown,
                    hint: Text(AppStrings.get('selectMunicipality')),
                    isExpanded: true,
                    style: TextStyle(color: scheme.onSurface, fontSize: 16),
                    items: AppConstants.municipalities.map((String town) {
                      final mColor = _getMunicipalityColor(town);
                      return DropdownMenuItem<String>(
                        value: town,
                        child: Row(
                          children: [
                            Container(
                              width: 14,
                              height: 14,
                              decoration: BoxDecoration(
                                color: mColor,
                                borderRadius: BorderRadius.circular(4),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(
                                town,
                                style: TextStyle(
                                  color: scheme.onSurface,
                                  fontWeight: _selectedTown == town
                                      ? FontWeight.w600
                                      : FontWeight.normal,
                                ),
                              ),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                    onChanged: (v) => setState(() => _selectedTown = v),
                    decoration: InputDecoration(
                      labelText: 'Municipality *',
                      prefixIcon: Icon(Icons.location_city, color: accent),
                      focusedBorder: OutlineInputBorder(
                        borderSide: BorderSide(color: accent, width: 2),
                      ),
                      enabledBorder: const OutlineInputBorder(
                        borderSide: BorderSide(color: AppColors.fieldBorder),
                      ),
                      labelStyle: TextStyle(color: accent),
                    ),
                    validator: (v) =>
                        v == null ? 'Please select your municipality.' : null,
                  ),
                  const SizedBox(height: 24),

                  // ── Privacy Consent ──
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Checkbox(
                        value: _hasAcceptedPrivacy,
                        activeColor: accent,
                        checkColor: ColorUtils.readableTextOn(accent),
                        onChanged: (val) => setState(
                            () => _hasAcceptedPrivacy = val ?? false),
                      ),
                      Expanded(
                        child: GestureDetector(
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => const PrivacyPolicyScreen(),
                            ),
                          ),
                          child: Text.rich(TextSpan(children: [
                            const TextSpan(text: 'I agree to the '),
                            TextSpan(
                              text: 'Privacy Policy',
                              style: TextStyle(
                                color: accent,
                                decoration: TextDecoration.underline,
                              ),
                            ),
                            const TextSpan(text: ' (RA 10173)'),
                          ])),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  if (_saveError != null) ...[
                    InlineErrorBanner(message: AppStrings.get(_saveError!)),
                    const SizedBox(height: 12),
                  ],

                  // ── Complete Setup Button ──
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 300),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: canProceed
                          ? [
                              BoxShadow(
                                color: activeColor.withValues(alpha: 0.4),
                                blurRadius: 12,
                                offset: const Offset(0, 4),
                              ),
                            ]
                          : [],
                    ),
                    child: ElevatedButton(
                      // Busy: stays coloured (not greyed out) so its label
                      // can be read, but does nothing.
                      onPressed: _step != _Step.idle
                          ? () {}
                          : (canProceed ? _completeSetup : null),
                      // Text on the town colour picked for contrast (black
                      // on Bagabag, Kasibu, Villaverde, Aritao); the
                      // disabled state keeps 7:1 text.
                      style: ElevatedButton.styleFrom(
                        backgroundColor: activeColor,
                        foregroundColor: onActive,
                        disabledBackgroundColor:
                            scheme.surfaceContainerHighest,
                        disabledForegroundColor: scheme.onSurfaceVariant,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                        elevation: 0,
                      ),
                      child: _step != _Step.idle
                          ? Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                SizedBox(
                                  height: 18,
                                  width: 18,
                                  child: CircularProgressIndicator(
                                      strokeWidth: 2, color: onActive),
                                ),
                                const SizedBox(width: 10),
                                Flexible(
                                  child: Text(
                                    AppStrings.get(_step == _Step.locating
                                        ? 'setupGettingLocation'
                                        : 'setupSaving'),
                                    style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.w600),
                                  ),
                                ),
                              ],
                            )
                          : const Text(
                              'Complete Setup',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                    ),
                  ),
                  if (_step == _Step.locating)
                    TextButton(
                      onPressed: () {
                        if (!(_skipLocation?.isCompleted ?? true)) {
                          _skipLocation!.complete();
                        }
                      },
                      child: Text(AppStrings.get('setupSkipLocation')),
                    ),
                  const SizedBox(height: 16),
                  Text(
                    'You can update your name and municipality later from your Profile.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                        fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant),
                  ),
                  const SizedBox(height: 24),
                  if (phone.isNotEmpty)
                    Text(
                      AppStrings.get('setupSignedInAs')
                          .replaceAll('{phone}', formatPhMobile(phone)),
                      textAlign: TextAlign.center,
                      style: TextStyle(
                          fontSize: 13,
                          color: Theme.of(context).colorScheme.onSurfaceVariant),
                    ),
                  TextButton(
                    onPressed: _step == _Step.idle ? _signOut : null,
                    child: Text(AppStrings.get('setupNotYourNumber')),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
