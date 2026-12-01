// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'dart:async';
import 'package:flutter/material.dart';
import '../l10n/app_strings.dart';
import '../utils/sms_cooldown_manager.dart';

/// "Resend code", disabled with a visible countdown while the last SMS is
/// less than 60 seconds old (the sign-in screen records the first send), so
/// repeated taps don't use up the phone's SMS limit.
class SmsCooldownButton extends StatefulWidget {
  final VoidCallback onSend;
  const SmsCooldownButton({super.key, required this.onSend});

  @override
  State<SmsCooldownButton> createState() => _SmsCooldownButtonState();
}

class _SmsCooldownButtonState extends State<SmsCooldownButton> {
  int _secondsLeft = 0;
  bool _checked = false; // disabled until the saved cooldown is read
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _checkCooldown();
  }

  Future<void> _checkCooldown() async {
    final remaining = await SmsCooldownManager.secondsRemaining();
    if (!mounted) return;
    setState(() => _checked = true);
    if (remaining > 0) _startCountdown(remaining);
  }

  void _startCountdown(int seconds) {
    _timer?.cancel();
    setState(() => _secondsLeft = seconds);
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (_secondsLeft <= 1) {
        t.cancel();
        setState(() => _secondsLeft = 0);
      } else {
        setState(() => _secondsLeft--);
      }
    });
  }

  Future<void> _handleSend() async {
    if (!await SmsCooldownManager.canSend()) return;
    await SmsCooldownManager.recordSmsSent();
    widget.onSend();
    _startCountdown(60);
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final ready = _checked && _secondsLeft == 0;
    return ElevatedButton.icon(
      onPressed: ready ? _handleSend : null,
      icon: const Icon(Icons.sms),
      label: Text(
        ready || !_checked
            ? AppStrings.get('otpResend')
            : AppStrings.get('otpResendIn').replaceAll('{s}', '$_secondsLeft'),
      ),
    );
  }
}
