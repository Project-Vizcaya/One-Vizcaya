// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';
import '../../domain/entities/app_user.dart';

class AuthRepository {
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
