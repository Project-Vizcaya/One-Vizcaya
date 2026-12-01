// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../domain/entities/app_user.dart';

class AuthRepository {
  /// Signs the resident out and forgets what this phone kept about the
  /// sign-in. Use this, not FirebaseAuth.signOut, for every sign-out button.
  static Future<void> signOut() async {
    await clearSavedSignIn();
    await FirebaseAuth.instance.signOut();
  }

  /// Removes the phone number older versions saved for "Sign in with
  /// Biometrics" (removed: it only re-sent an SMS). Also run by the AuthGate
  /// whenever the session ends some other way, e.g. account deletion.
  static Future<void> clearSavedSignIn() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('saved_phone_number');
    } catch (e) {
      debugPrint('clearSavedSignIn: $e');
    }
  }

  /// Makes sure the signed-in user has a profile document with their phone
  /// number. Best effort: by the time this runs the resident IS signed in, so
  /// a slow or failed write must never be reported as a failed sign-in (the
  /// setup screen writes the full profile anyway). It never writes the name
  /// or municipality, so a late write can't undo the setup screen.
  static Future<void> recordSignIn(User user) async {
    final ref = FirebaseFirestore.instance.collection('users').doc(user.uid);
    try {
      final existing = await ref.get();
      final phone = existing.data()?['phoneNumber'] as String? ?? '';
      if (existing.exists && phone.isNotEmpty) return;
      await ref.set({
        'uid': user.uid,
        'phoneNumber': user.phoneNumber ?? '',
        if (!existing.exists) ...{
          'email': '',
          'location': '',
          'role': 'citizen',
          'createdAt': FieldValue.serverTimestamp(),
        },
      }, SetOptions(merge: true));
    } catch (e) {
      debugPrint('recordSignIn: $e');
    }
  }

  Future<UserRole> getUserRole() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return UserRole.citizen;

    final idTokenResult = await user.getIdTokenResult(true);
    final role = idTokenResult.claims?['role'] as String?;
    // Map every role claim (legacy 'admin' → provincialAdmin) via the shared parser.
    return AppUser.roleFromString(role);
  }

  Future<AppUser?> getCurrentUser() async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) return null;

    final role = await getUserRole();
    return AppUser(
      uid: user.uid,
      name: user.displayName ?? '',
      phoneNumber: user.phoneNumber ?? '',
      municipality: '',
      role: role,
    );
  }
}
