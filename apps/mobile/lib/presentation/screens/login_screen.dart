// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:local_auth/local_auth.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/utils/auth_error_messages.dart';
import '../../core/utils/phone_number.dart';
import '../../core/utils/sms_cooldown_manager.dart';
import '../../core/utils/toast_utils.dart';
import '../../features/auth/data/repositories/auth_repository.dart';
import '../../features/auth/presentation/screens/privacy_policy_screen.dart';
import '../../core/widgets/sms_cooldown_button.dart';
import '../widgets/inline_error_banner.dart';
import '../widgets/otp_code_field.dart';
import '../widgets/sign_in_help_sheet.dart';

/// The sign-in error [code] as a banner that stays under the field.
Widget _authErrorBanner(String code) => InlineErrorBanner(
  message: authErrorMessage(code),
  detail: authErrorSupportDetail(code),
);

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  _LoginScreenState createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with SingleTickerProviderStateMixin {
  bool _isLoading = false;
  bool _hasValidInput = false;
  // Firebase error code of the last failed attempt; shown until the number
  // changes or the next attempt starts.
  String? _error;
  // Firebase's resend token for the last number a code went to: passing it
  // back on a repeat send keeps the same verification session instead of
  // starting (and rate-limiting) a new one.
  String? _lastPhone;
  int? _resendToken;
  // Each send is numbered so callbacks from a cancelled send are ignored.
  int _attempt = 0;
  bool _slow = false; // the send has taken long enough to offer Try again
  Timer? _slowTimer;
  bool _showBiometric = false;
  bool _isBiometricLoading = false;
  int _biometricFailCount = 0;

  final _phoneController = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  late AnimationController _fadeController;
  late Animation<double> _fadeAnimation;
  final LocalAuthentication _localAuth = LocalAuthentication();

  @override
  void initState() {
    super.initState();
    _fadeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    );
    _fadeAnimation = CurvedAnimation(
      parent: _fadeController,
      curve: Curves.easeOut,
    );
    _fadeController.forward();
    _phoneController.addListener(_checkInput);
    _checkBiometricAvailability();
  }

  Future<void> _checkBiometricAvailability() async {
    try {
      final canCheck = await _localAuth.canCheckBiometrics;
      if (!canCheck) return;
      final prefs = await SharedPreferences.getInstance();
      final savedPhone = prefs.getString('saved_phone_number');
      if (savedPhone != null && savedPhone.isNotEmpty) {
        if (mounted) setState(() => _showBiometric = true);
      }
    } catch (_) {}
  }

  void _checkInput() {
    final isValid = normalizePhMobile(_phoneController.text) != null;
    if (isValid != _hasValidInput || _error != null) {
      setState(() {
        _hasValidInput = isValid;
        _error = null;
      });
    }
  }

  @override
  void dispose() {
    _slowTimer?.cancel();
    _fadeController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  void _stopSending() {
    _slowTimer?.cancel();
    _isLoading = false;
    _slow = false;
  }

  void _cancelSend() {
    _attempt++;
    setState(_stopSending);
  }

  void _retrySend() {
    _cancelSend();
    _loginWithPhone();
  }

  Future<void> _loginWithPhone() async {
    if (!_formKey.currentState!.validate()) return;
    final attempt = ++_attempt;
    bool current() => mounted && attempt == _attempt;
    setState(() {
      _isLoading = true;
      _slow = false;
      _error = null;
    });
    _slowTimer?.cancel();
    _slowTimer = Timer(const Duration(seconds: 40), () {
      if (current() && _isLoading) setState(() => _slow = true);
    });

    final phoneNumber = normalizePhMobile(_phoneController.text)!;

    // Capture navigator before the async gap
    final navigator = Navigator.of(context);

    try {
      await FirebaseAuth.instance.verifyPhoneNumber(
        phoneNumber: phoneNumber,
        forceResendingToken: phoneNumber == _lastPhone ? _resendToken : null,
        // Android verified the number by itself (instant verification or the
        // SMS was read automatically). If the code screen is open it closes
        // itself when the sign-in lands; only navigate from here when this
        // screen is the one on top.
        verificationCompleted: (PhoneAuthCredential credential) async {
          try {
            final result = await FirebaseAuth.instance.signInWithCredential(
              credential,
            );
            final prefs = await SharedPreferences.getInstance();
            await prefs.setString(
              'saved_phone_number',
              _phoneController.text.trim(),
            );
            if (result.user != null) {
              unawaited(AuthRepository.recordSignIn(result.user!));
            }
          } catch (e) {
            // Already signed in (e.g. the typed code won the race): fine.
            if (FirebaseAuth.instance.currentUser == null && current()) {
              setState(() {
                _stopSending();
                _error = authErrorCodeOf(e) ?? 'unknown';
              });
            }
            if (FirebaseAuth.instance.currentUser == null) return;
          }
          if (mounted && (ModalRoute.of(context)?.isCurrent ?? false)) {
            navigator.pushNamedAndRemoveUntil('/', (route) => false);
          }
        },
        verificationFailed: (FirebaseAuthException e) {
          if (current()) {
            setState(() {
              _stopSending();
              _error = e.code;
            });
          }
        },
        codeSent: (String verificationId, int? resendToken) async {
          _lastPhone = phoneNumber;
          _resendToken = resendToken;
          // Starts the resend countdown on the code screen.
          await SmsCooldownManager.recordSmsSent();
          if (current()) {
            setState(_stopSending);
            navigator.push(
              MaterialPageRoute(
                builder: (context) => PhoneVerificationScreen(
                  verificationId: verificationId,
                  phoneNumber: phoneNumber,
                  resendToken: resendToken,
                ),
              ),
            );
          }
        },
        codeAutoRetrievalTimeout: (String verificationId) {},
      );
    } catch (e) {
      if (current()) {
        setState(() {
          _stopSending();
          _error = authErrorCodeOf(e) ?? 'unknown';
        });
      }
    }
  }

  Future<void> _loginWithBiometric() async {
    try {
      final canCheck = await _localAuth.canCheckBiometrics;
      if (!canCheck) {
        ToastUtils.showError(
          'Biometric authentication not set up on this device',
        );
        return;
      }
      final availableBiometrics = await _localAuth.getAvailableBiometrics();
      if (availableBiometrics.isEmpty) {
        ToastUtils.showError(
          'Biometric authentication not set up on this device',
        );
        return;
      }
    } catch (_) {
      ToastUtils.showError(
        'Biometric authentication not set up on this device',
      );
      return;
    }

    if (_biometricFailCount >= 3) {
      ToastUtils.showError(
        'Too many failed attempts. Please log in with your phone number.',
      );
      return;
    }

    setState(() => _isBiometricLoading = true);

    try {
      final authenticated = await _localAuth.authenticate(
        localizedReason: 'Verify your identity to sign in',
      );

      if (!mounted) return;

      if (!authenticated) {
        setState(() => _isBiometricLoading = false);
        return;
      }

      final prefs = await SharedPreferences.getInstance();
      if (!mounted) return;
      final savedPhone = prefs.getString('saved_phone_number');
      if (savedPhone == null || savedPhone.isEmpty) {
        setState(() => _isBiometricLoading = false);
        ToastUtils.showError(
          'No saved phone number. Please log in manually first.',
        );
        return;
      }

      _phoneController.text = savedPhone;
      _checkInput();
      setState(() => _isBiometricLoading = false);
      await _loginWithPhone();
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isBiometricLoading = false;
        _biometricFailCount++;
      });
      if (_biometricFailCount >= 3) {
        ToastUtils.showError(
          'Too many failed attempts. Please log in with your phone number.',
        );
      } else {
        final errStr = e.toString().toLowerCase();
        if (!errStr.contains('cancel') && !errStr.contains('user_cancel')) {
          ToastUtils.showError('Biometric authentication failed.');
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      body: SafeArea(
        child: FadeTransition(
          opacity: _fadeAnimation,
          child: Column(
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Material(
                      color: const Color(0xFF333333),
                      borderRadius: BorderRadius.circular(20),
                      child: InkWell(
                        onTap: () => showSignInHelp(context),
                        borderRadius: BorderRadius.circular(20),
                        child: ConstrainedBox(
                          // 48 dp touch target
                          constraints: const BoxConstraints(minHeight: 48),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 8,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(
                                  Icons.help_outline,
                                  color: Colors.white,
                                  size: 16,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  AppStrings.get('loginHelp'),
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 13,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: 32),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const SizedBox(height: 48),
                        Center(
                          child: Image.asset(
                            'assets/images/Seal_of_Nueva_Vizcaya.svg.png',
                            height: 80,
                          ),
                        ),
                        const SizedBox(height: 16),
                        const Center(
                          child: Text(
                            'One Vizcaya',
                            style: TextStyle(
                              fontSize: 32,
                              fontWeight: FontWeight.w700,
                              color: Color(0xFF4CAF50),
                              letterSpacing: -0.5,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Center(
                          child: Text(
                            'Isang Boses. Isang Vizcaya.',
                            style: TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                              color: Color(0xFF4CAF50),
                              letterSpacing: 0.2,
                            ),
                          ),
                        ),
                        const SizedBox(height: 6),
                        Center(
                          child: Text(
                            'Connecting you to your municipality',
                            style: TextStyle(
                              fontSize: 13,
                              color: Theme.of(context).colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ),
                        const SizedBox(height: 56),
                        if (_isLoading)
                          _ProgressNote(
                            label: AppStrings.get('loginSendingCode'),
                            slowNote: _slow
                                ? AppStrings.get('loginSlow')
                                : null,
                            onCancel: _cancelSend,
                            onRetry: _slow ? _retrySend : null,
                          )
                        else ...[
                          Text(
                            'Phone Number',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: const Color(
                                0xFF4CAF50,
                              ).withValues(alpha: 0.8),
                            ),
                          ),
                          const SizedBox(height: 8),
                          TextFormField(
                            controller: _phoneController,
                            keyboardType: TextInputType.phone,
                            autofillHints: const [
                              AutofillHints.telephoneNumber,
                            ],
                            // Digits plus the separators people type:
                            // "+63 917 123-4567", "(0917) 123 4567".
                            inputFormatters: [
                              FilteringTextInputFormatter.allow(
                                RegExp(r'[\d+\s().-]'),
                              ),
                              LengthLimitingTextInputFormatter(20),
                            ],
                            style: TextStyle(
                              fontSize: 16,
                              color: Theme.of(
                                context,
                              ).textTheme.bodyLarge?.color,
                            ),
                            decoration: InputDecoration(
                              hintText: '0917 123 4567',
                              errorMaxLines: 3,
                              hintStyle: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
                              prefixIcon: Padding(
                                padding: const EdgeInsets.only(
                                  left: 16,
                                  right: 8,
                                ),
                                child: Icon(
                                  Icons.phone_outlined,
                                  color: Colors.grey.shade400,
                                  size: 20,
                                ),
                              ),
                              filled: true,
                              fillColor: Theme.of(context).cardColor,
                              contentPadding: const EdgeInsets.symmetric(
                                horizontal: 20,
                                vertical: 18,
                              ),
                              border: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(16),
                                borderSide: BorderSide(
                                  color: Colors.grey.shade200,
                                ),
                              ),
                              enabledBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(16),
                                borderSide: BorderSide(
                                  color: Colors.grey.shade200,
                                ),
                              ),
                              focusedBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(16),
                                borderSide: const BorderSide(
                                  color: Color(0xFF4CAF50),
                                  width: 1.5,
                                ),
                              ),
                              errorBorder: OutlineInputBorder(
                                borderRadius: BorderRadius.circular(16),
                                borderSide: const BorderSide(
                                  color: Colors.redAccent,
                                ),
                              ),
                            ),
                            validator: (value) {
                              if (value == null || value.trim().isEmpty) {
                                return AppStrings.get('loginPhoneRequired');
                              }
                              if (normalizePhMobile(value) == null) {
                                return AppStrings.get('loginPhoneInvalid');
                              }
                              return null;
                            },
                          ),
                          if (_error != null) ...[
                            const SizedBox(height: 12),
                            _authErrorBanner(_error!),
                          ],
                          const SizedBox(height: 16),
                          Center(
                            child: TextButton(
                              onPressed: () => Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) => const PrivacyPolicyScreen(),
                                ),
                              ),
                              child: const Text(
                                'Privacy Policy (RA 10173)',
                                style: TextStyle(
                                  color: Color(0xFF4CAF50),
                                  fontSize: 13,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ),
                          Center(
                            child: TextButton(
                              onPressed: () => showSignInHelp(context),
                              child: Text(
                                AppStrings.get('loginNeedHelp'),
                                style: TextStyle(
                                  color: Color(0xFF4CAF50),
                                  fontSize: 14,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ),
                          const SizedBox(height: 24),
                          Center(
                            child: Text(
                              'We will send a verification code to this number.',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 12,
                                color: Theme.of(context).colorScheme.onSurfaceVariant,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ),
              if (!_isLoading) ...[
                Padding(
                  padding: const EdgeInsets.fromLTRB(24, 0, 24, 8),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 300),
                    curve: Curves.easeOut,
                    width: double.infinity,
                    height: 56,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: _hasValidInput
                          ? [
                              BoxShadow(
                                color: const Color(
                                  0xFF388E3C,
                                ).withValues(alpha: 0.45),
                                blurRadius: 18,
                                offset: const Offset(0, 6),
                                spreadRadius: 1,
                              ),
                            ]
                          : [],
                    ),
                    child: ElevatedButton(
                      onPressed: _loginWithPhone,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: _hasValidInput
                            ? const Color(0xFF388E3C)
                            : const Color(0xFFBDBDBD),
                        foregroundColor: Colors.white,
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      child: const Text(
                        'Log in',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 0.3,
                        ),
                      ),
                    ),
                  ),
                ),
                if (_showBiometric) ...[
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 24),
                    child: Row(
                      children: [
                        Expanded(child: Divider(color: Colors.grey.shade300)),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Text(
                            'or',
                            style: TextStyle(
                              fontSize: 13,
                              color: Theme.of(context).colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ),
                        Expanded(child: Divider(color: Colors.grey.shade300)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 8),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
                    child: InkWell(
                      onTap: _isBiometricLoading ? null : _loginWithBiometric,
                      borderRadius: BorderRadius.circular(12),
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          vertical: 14,
                          horizontal: 20,
                        ),
                        decoration: BoxDecoration(
                          border: Border.all(
                            color: const Color(
                              0xFF4CAF50,
                            ).withValues(alpha: 0.4),
                          ),
                          borderRadius: BorderRadius.circular(12),
                          color: const Color(
                            0xFF4CAF50,
                          ).withValues(alpha: 0.05),
                        ),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            _isBiometricLoading
                                ? const SizedBox(
                                    width: 20,
                                    height: 20,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Color(0xFF4CAF50),
                                    ),
                                  )
                                : const Icon(
                                    Icons.fingerprint,
                                    color: Color(0xFF4CAF50),
                                    size: 24,
                                  ),
                            const SizedBox(width: 10),
                            const Text(
                              'Sign in with Biometrics',
                              style: TextStyle(
                                color: Color(0xFF4CAF50),
                                fontWeight: FontWeight.w600,
                                fontSize: 15,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ] else
                  const SizedBox(height: 24),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class PhoneVerificationScreen extends StatefulWidget {
  final String verificationId;
  final String phoneNumber;
  final int? resendToken;
  const PhoneVerificationScreen({
    super.key,
    required this.verificationId,
    required this.phoneNumber,
    this.resendToken,
  });

  @override
  _PhoneVerificationScreenState createState() =>
      _PhoneVerificationScreenState();
}

class _PhoneVerificationScreenState extends State<PhoneVerificationScreen> {
  final _codeController = TextEditingController();
  bool _isLoading = false;
  String? _error; // Firebase error code, shown under the code field
  late String _currentVerificationId;
  int? _resendToken;
  StreamSubscription<User?>? _authSub;
  bool _finished = false;
  int _attempt = 0; // a cancelled check's late error is not shown
  bool _slow = false;
  Timer? _slowTimer;

  @override
  void initState() {
    super.initState();
    _currentVerificationId = widget.verificationId;
    _resendToken = widget.resendToken;
    // However the sign-in lands (the typed code, Android's automatic SMS
    // check on this or the login screen, or a check that finished after a
    // retry), leave this screen once and never report it as a failure.
    _authSub = FirebaseAuth.instance.authStateChanges().listen((user) {
      if (user != null) _finish();
    });
  }

  void _finish() {
    if (_finished || !mounted) return;
    _finished = true;
    Navigator.of(context).pushNamedAndRemoveUntil('/', (route) => false);
  }

  /// Signs in with [credential]. Returns false (and shows why) only when the
  /// resident is still signed out afterwards.
  Future<bool> _signIn(PhoneAuthCredential credential, {int? attempt}) async {
    try {
      final result = await FirebaseAuth.instance.signInWithCredential(
        credential,
      );
      // Profile bookkeeping after sign-in; its errors are not sign-in errors.
      if (result.user != null) {
        unawaited(AuthRepository.recordSignIn(result.user!));
      }
      return true;
    } catch (e) {
      // Android's automatic check signed in first, so this code was already
      // used: the resident is in, which is all that matters.
      if (FirebaseAuth.instance.currentUser != null) return true;
      if (mounted && (attempt == null || attempt == _attempt)) {
        setState(() {
          _stopChecking();
          _error = authErrorCodeOf(e) ?? 'unknown';
        });
      }
      return false;
    }
  }

  void _stopChecking() {
    _slowTimer?.cancel();
    _isLoading = false;
    _slow = false;
  }

  // Stops waiting; if the check still succeeds later, the sign-in listener
  // takes the resident in.
  void _cancelCheck() {
    _attempt++;
    setState(_stopChecking);
  }

  @override
  void dispose() {
    _slowTimer?.cancel();
    _authSub?.cancel();
    _codeController.dispose();
    super.dispose();
  }

  Future<void> _verifyCode() async {
    if (_codeController.text.length < 6) {
      setState(() => _error = 'missing-verification-code');
      return;
    }
    final attempt = ++_attempt;
    setState(() {
      _isLoading = true;
      _slow = false;
      _error = null;
    });
    _slowTimer?.cancel();
    _slowTimer = Timer(const Duration(seconds: 30), () {
      if (mounted && attempt == _attempt && _isLoading) {
        setState(() => _slow = true);
      }
    });

    final credential = PhoneAuthProvider.credential(
      verificationId: _currentVerificationId,
      smsCode: _codeController.text,
    );
    if (await _signIn(credential, attempt: attempt)) _finish();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      appBar: AppBar(
        title: Text(
          'Verification',
          style: TextStyle(
            color: Theme.of(context).textTheme.titleLarge?.color,
            fontWeight: FontWeight.w600,
          ),
        ),
        backgroundColor: Theme.of(context).scaffoldBackgroundColor,
        foregroundColor: Theme.of(context).textTheme.titleLarge?.color,
        elevation: 0,
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(32.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                width: 72,
                height: 72,
                decoration: const BoxDecoration(
                  color: Color(0xFFE8F5E9),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.sms_outlined,
                  size: 32,
                  color: Color(0xFF4CAF50),
                ),
              ),
              const SizedBox(height: 24),
              Text(
                'Enter Verification Code',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.bold,
                  color: Theme.of(context).textTheme.headlineSmall?.color,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Enter the 6-digit code sent to your phone.',
                textAlign: TextAlign.center,
                style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant, fontSize: 14),
              ),
              const SizedBox(height: 32),
              OtpCodeField(
                controller: _codeController,
                onChanged: (_) {
                  if (_error != null) setState(() => _error = null);
                },
                onSubmitted: (_) => _verifyCode(),
              ),
              const SizedBox(height: 16),
              SmsCooldownButton(
                onSend: () async {
                  try {
                    await FirebaseAuth.instance.verifyPhoneNumber(
                      phoneNumber: widget.phoneNumber,
                      forceResendingToken: _resendToken,
                      verificationCompleted: (credential) async {
                        if (await _signIn(credential)) _finish();
                      },
                      verificationFailed: (e) {
                        if (mounted) setState(() => _error = e.code);
                      },
                      codeSent: (newVerificationId, newResendToken) {
                        _currentVerificationId = newVerificationId;
                        _resendToken = newResendToken ?? _resendToken;
                        ToastUtils.showInfo(AppStrings.get('otpResent'));
                      },
                      codeAutoRetrievalTimeout: (_) {},
                    );
                  } catch (e) {
                    if (mounted) {
                      setState(() => _error = authErrorCodeOf(e) ?? 'unknown');
                    }
                  }
                },
              ),
              if (_error != null) ...[
                const SizedBox(height: 12),
                _authErrorBanner(_error!),
              ],
              const SizedBox(height: 16),
              if (_isLoading)
                _ProgressNote(
                  label: AppStrings.get('otpChecking'),
                  slowNote: _slow ? AppStrings.get('otpSlow') : null,
                  onCancel: _cancelCheck,
                )
              else
                SizedBox(
                  height: 56,
                  child: ElevatedButton(
                    onPressed: _verifyCode,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF4CAF50),
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                      ),
                    ),
                    child: const Text(
                      'Verify & Sign In',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// A spinner that says what it is waiting for, with Cancel, and once it has
/// taken too long a note and (where it makes sense) Try again.
class _ProgressNote extends StatelessWidget {
  final String label;
  final String? slowNote;
  final VoidCallback onCancel;
  final VoidCallback? onRetry;

  const _ProgressNote({
    required this.label,
    required this.onCancel,
    this.slowNote,
    this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 32),
      child: Semantics(
        liveRegion: true,
        child: Column(
          children: [
            const CircularProgressIndicator(strokeWidth: 2.5),
            const SizedBox(height: 16),
            Text(
              label,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
            ),
            if (slowNote != null) ...[
              const SizedBox(height: 8),
              Text(
                slowNote!,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, height: 1.4, color: muted),
              ),
            ],
            const SizedBox(height: 8),
            Wrap(
              alignment: WrapAlignment.center,
              spacing: 8,
              children: [
                TextButton(
                  onPressed: onCancel,
                  child: Text(AppStrings.get('cancel')),
                ),
                if (onRetry != null)
                  TextButton(
                    onPressed: onRetry,
                    child: Text(AppStrings.get('signInTryAgain')),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
