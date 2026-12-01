// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../core/constants/app_constants.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';
import '../../features/auth/data/repositories/auth_repository.dart';
import '../screens/home_screen.dart';
import '../screens/login_screen.dart';
import '../screens/onboarding_screen.dart';
import '../screens/setup_screen.dart';
import '../screens/splash_screen.dart';
import '../state/municipality_state.dart';

/// What the profile check found. "Couldn't load" is kept apart from "no
/// profile", so a returning resident on a weak signal is not sent back
/// through setup and consent.
enum ProfileCheck { ready, needsSetup, unavailable }

/// Where a signed-in resident goes, from their profile [data] (null when
/// there is no document). Setup only when the server confirms the profile is
/// missing or incomplete: a copy read from the phone may just be older (or
/// absent after a reinstall), so that is "couldn't load", not "no profile".
ProfileCheck profileCheckFor(
  Map<String, dynamic>? data, {
  required bool fromCache,
}) {
  final name = data?['name'] as String? ?? '';
  final municipality = data?['municipality'] as String? ?? '';
  if (name.trim().isNotEmpty && municipality.trim().isNotEmpty) {
    return ProfileCheck.ready;
  }
  return fromCache ? ProfileCheck.unavailable : ProfileCheck.needsSetup;
}

class AuthGate extends StatefulWidget {
  const AuthGate({super.key});

  @override
  State<AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends State<AuthGate> {
  // Cached futures keyed by uid to avoid redundant reads on token refresh
  String? _cachedUid;
  Future<bool>? _onboardingFuture;
  Future<ProfileCheck>? _setupFuture;
  StreamSubscription<User?>? _signOutWatch;

  @override
  void initState() {
    super.initState();
    // Every way a session ends (Log Out, account deletion, an expired
    // session) passes through here: forget the saved sign-in data.
    _signOutWatch = FirebaseAuth.instance.authStateChanges().listen((user) {
      if (user == null) unawaited(AuthRepository.clearSavedSignIn());
    });
  }

  @override
  void dispose() {
    _signOutWatch?.cancel();
    super.dispose();
  }

  Future<bool> _needsOnboarding() async {
    final prefs = await SharedPreferences.getInstance();
    return !(prefs.getBool('onboarding_complete') ?? false);
  }

  Future<ProfileCheck> _checkProfile(String uid) async {
    final ref = FirebaseFirestore.instance.collection('users').doc(uid);
    DocumentSnapshot<Map<String, dynamic>> doc;
    try {
      doc = await ref.get().timeout(const Duration(seconds: 15));
    } catch (_) {
      // Weak signal or offline: use the copy saved on this phone, if any.
      try {
        doc = await ref.get(const GetOptions(source: Source.cache));
      } catch (_) {
        return ProfileCheck.unavailable;
      }
    }
    final municipality = doc.data()?['municipality'] as String? ?? '';
    // N1: open the app to the signed-in user's registered municipality
    // instead of the persisted default (previously always "Bambang" on a
    // fresh install). Only sync when the profile actually names a town.
    if (municipality.trim().isNotEmpty) {
      await oneVizcayaState.setMunicipality(municipality.trim());
    }
    return profileCheckFor(doc.data(), fromCache: doc.metadata.isFromCache);
  }

  void _refreshForUser(String uid) {
    if (_cachedUid == uid) return; // already have futures for this user
    _cachedUid = uid;
    _onboardingFuture = _needsOnboarding();
    _setupFuture = _checkProfile(uid);
  }

  void _retryProfile() {
    final uid = _cachedUid;
    if (uid == null) return;
    setState(() => _setupFuture = _checkProfile(uid));
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return SplashScreen(message: AppStrings.get('gateChecking'));
        }

        final user = snapshot.data;
        if (user == null) {
          _cachedUid = null; // reset cache on logout
          return const LoginScreen();
        }

        _refreshForUser(user.uid);

        return FutureBuilder<bool>(
          future: _onboardingFuture,
          builder: (context, onbSnap) {
            if (onbSnap.connectionState == ConnectionState.waiting) {
              return SplashScreen(message: AppStrings.get('gateChecking'));
            }
            if (onbSnap.data == true) return const OnboardingScreen();

            return FutureBuilder<ProfileCheck>(
              future: _setupFuture,
              builder: (context, setupSnap) {
                if (setupSnap.connectionState == ConnectionState.waiting) {
                  return SplashScreen(message: AppStrings.get('gateChecking'));
                }
                switch (setupSnap.data) {
                  case ProfileCheck.needsSetup:
                    return const MunicipalitySetupScreen();
                  case ProfileCheck.unavailable:
                  case null:
                    return _ProfileUnavailable(onRetry: _retryProfile);
                  case ProfileCheck.ready:
                    return const HomeScreen();
                }
              },
            );
          },
        );
      },
    );
  }
}

/// Shown when the profile can't be loaded: the resident stays signed in and
/// can try again, instead of being sent through setup again.
class _ProfileUnavailable extends StatelessWidget {
  final VoidCallback onRetry;
  const _ProfileUnavailable({required this.onRetry});

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  Icons.cloud_off_outlined,
                  size: 56,
                  color: scheme.onSurfaceVariant,
                ),
                const SizedBox(height: 20),
                Text(
                  AppStrings.get('gateOfflineTitle'),
                  textAlign: TextAlign.center,
                  style: Theme.of(
                    context,
                  ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 10),
                Text(
                  AppStrings.get('gateOfflineBody'),
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 15,
                    height: 1.45,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 28),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: onRetry,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.success,
                      foregroundColor: Colors.white,
                    ),
                    icon: const Icon(Icons.refresh),
                    label: Text(AppStrings.get('signInTryAgain')),
                  ),
                ),
                const SizedBox(height: 32),
                Text(
                  AppStrings.get('gateEmergency'),
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 13,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                TextButton.icon(
                  // Opens the dialer with the number filled in; never calls.
                  onPressed: () => launchUrl(
                    Uri(scheme: 'tel', path: AppConstants.pdrrmoHotline),
                  ),
                  icon: const Icon(Icons.call),
                  label: Text(AppStrings.get('callPdrrmo')),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
