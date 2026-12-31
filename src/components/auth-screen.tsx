import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { RoadScene } from '@/components/road-scene';
import { ANIMATION, BREAKPOINTS, COLORS, DESKTOP, MOBILE } from '@/constants/auth-dimensions';

const footerImage = require('@/assets/images/login_register/footer_image.png');

type AuthScreenProps = {
  mode: 'login' | 'register';
};

const FONT = Platform.select({ web: 'var(--font-display)', default: undefined });
const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/** 9876543210 -> "98765 43210" */
const formatPhone = (digits: string) =>
  digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits;

type FieldProps = TextInputProps & {
  label: string;
  prefix?: string;
  s: number;
  height: number;
  radius: number;
  fontSize: number;
};

/** Input with the label sitting on the border, as in the design. */
function Field({ label, prefix, s, height, radius, fontSize, ...inputProps }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const showFloatingLabel = focused || Boolean(inputProps.value);

  return (
    <View
      style={[
        styles.inputBox,
        { height: height * s, borderRadius: radius * s, paddingHorizontal: 14 * s },
        focused && styles.inputBoxFocused,
      ]}>
      {showFloatingLabel ? (
        <Text
          style={[
            styles.floatingLabel,
            { top: -9 * s, left: 12 * s, fontSize: (fontSize - 2) * s, lineHeight: 17 * s },
          ]}>
          {label}
        </Text>
      ) : null}
      {prefix ? (
        <Text style={[styles.prefix, { fontSize: fontSize * s, marginRight: 8 * s }]}>
          {prefix} |
        </Text>
      ) : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#7A8D80"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...inputProps}
        style={[styles.input, { fontSize: fontSize * s }]}
      />
    </View>
  );
}

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'] as const;
const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;

type DropdownFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  options: readonly string[];
  open: boolean;
  onToggle: () => void;
  onSelect: (value: string) => void;
  s: number;
  height: number;
  radius: number;
  fontSize: number;
};

/** Select box with floating border label and inline dropdown list directly under the field. */
function DropdownField({
  label,
  value,
  placeholder,
  options,
  open,
  onToggle,
  onSelect,
  s,
  height,
  radius,
  fontSize,
}: DropdownFieldProps) {
  return (
    <View style={{ flex: 1, minWidth: 0, position: 'relative', zIndex: open ? 60 : 1 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onToggle}
        style={[
          styles.inputBox,
          {
            height: height * s,
            borderRadius: radius * s,
            paddingHorizontal: 12 * s,
            justifyContent: 'space-between',
          },
          open && styles.inputBoxFocused,
        ]}>
        <Text
          style={[
            styles.floatingLabel,
            { top: -9 * s, left: 10 * s, fontSize: (fontSize - 2) * s, lineHeight: 17 * s },
          ]}>
          {label}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.dropdownValue,
            { fontSize: fontSize * s, color: value ? COLORS.ink : '#7A8D80' },
          ]}>
          {value || placeholder}
        </Text>
        <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }], marginLeft: 6 * s }}>
          <Svg width={12 * s} height={8 * s} viewBox="0 0 12 8">
            <Path
              d="M1.5 1.5L6 6L10.5 1.5"
              fill="none"
              stroke={open ? COLORS.green : COLORS.ink}
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </View>
      </Pressable>

      {open ? (
        <View
          style={[
            styles.inlineDropdownMenu,
            {
              top: height * s + 4,
              borderRadius: radius * s,
            },
          ]}>
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            style={{ maxHeight: 165 * s }}>
            {options.map((option) => {
              const selected = option === value;
              return (
                <Pressable
                  key={option}
                  onPress={() => onSelect(option)}
                  style={[styles.dropdownOption, selected && styles.dropdownOptionSelected]}>
                  <Text
                    style={[
                      styles.dropdownOptionText,
                      { fontSize: (fontSize - 1) * s },
                      selected && styles.dropdownOptionTextSelected,
                    ]}>
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

export function AuthScreen({ mode }: AuthScreenProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isHydrated = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [openDropdown, setOpenDropdown] = useState<'gender' | 'blood' | null>(null);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpDigits, setOtpDigits] = useState(['', '', '', '']);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [verifyStatus, setVerifyStatus] = useState<'idle' | 'success' | 'failed'>('idle');
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [scrollY] = useState(() => new Animated.Value(0));
  const otpRefs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  const isRegister = mode === 'register';
  const isWide = width >= BREAKPOINTS.wideMinWidth && height >= BREAKPOINTS.wideMinHeight;

  useEffect(() => {
    if (!otpStep || resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((sec) => sec - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpStep, resendSeconds]);

  useEffect(() => {
    if (verifyStatus !== 'success') return;
    const navTimer = setTimeout(() => {
      router.replace('/home');
    }, ANIMATION.carDurationMs + 500);
    return () => clearTimeout(navTimer);
  }, [verifyStatus]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // One scale factor drives the whole layout.
  const usableHeight = height - insets.top - insets.bottom;
  const s = isWide
    ? Math.max(
        DESKTOP.minScale,
        Math.min(
          width / DESKTOP.scene.width,
          usableHeight / DESKTOP.scene.height,
          DESKTOP.maxScale,
        ),
      )
    : Math.min(
        width / MOBILE.scene.width,
        Math.max(usableHeight / MOBILE.designScreenHeight, 1),
        MOBILE.maxScale,
      );
  const layout = isWide ? DESKTOP : MOBILE;
  const { type, control } = layout;

  // footer_image.png is 3:1 (2172x724) with ~34% transparent top and ~32.6% transparent bottom.
  const wideFooterRawHeight = width / 3;
  const wideFooterWidth = width;
  const wideFooterClipHeight = wideFooterRawHeight * 0.34;
  const mobileFooterWidth = Math.min(width, MOBILE.card.maxWidth);
  const mobileFooterRawHeight = mobileFooterWidth / 3;
  const mobileFooterClipHeight = mobileFooterRawHeight * 0.42;

  const sheetBackgroundColor = scrollY.interpolate({
    inputRange: [0, 120],
    outputRange: ['rgba(255, 255, 255, 0.96)', 'rgba(255, 255, 255, 0.24)'],
    extrapolate: 'clamp',
  });
  const sheetBorderColor = scrollY.interpolate({
    inputRange: [0, 120],
    outputRange: ['rgba(221, 234, 223, 1)', 'rgba(221, 234, 223, 0.22)'],
    extrapolate: 'clamp',
  });
  const sceneTextOpacity = scrollY.interpolate({
    inputRange: [0, 40],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  // How far the car has driven (0 to 1), based on what the user has typed.
  const phoneProgress = phone.length / 10;
  const progress =
    verifyStatus === 'success' || otpStep
      ? 1
      : isRegister
        ? Math.min(name.trim().length / 6, 1) * 0.25 +
          (email.includes('@') ? 0.15 : 0) +
          phoneProgress * 0.4 +
          (gender ? 0.1 : 0) +
          (bloodGroup ? 0.1 : 0)
        : phoneProgress * 0.9;

  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setError('');
  };

  const submit = () => {
    if (isRegister && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (isRegister && email.trim() && !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.length !== 10) {
      setError('Please enter a 10-digit mobile number.');
      return;
    }
    if (isRegister && !gender) {
      setError('Please select your gender.');
      return;
    }
    if (isRegister && !bloodGroup) {
      setError('Please select your blood group.');
      return;
    }
    if (isRegister && !agreedTerms) {
      setError('Please agree to the Terms of Service and Privacy Policy.');
      return;
    }
    setError('');
    setOtpDigits(['1', '2', '3', '4']);
    setResendSeconds(30);
    setVerifyStatus('idle');
    setOtpStep(true);
  };

  const verifyOtp = () => {
    const code = otpDigits.join('');
    if (code.length < 4) {
      setVerifyStatus('failed');
      return;
    }
    // Demo verification: 1234 succeeds, other 4-digit codes show Verification Failed.
    setVerifyStatus(code === '1234' ? 'success' : 'failed');
  };

  const resendOtp = () => {
    setOtpDigits(['', '', '', '']);
    setResendSeconds(30);
    setVerifyStatus('idle');
  };

  if (!isHydrated) {
    return null;
  }

  const compactInputHeight = isWide && isRegister ? 48 : control.inputHeight;
  const fieldSize = { s, height: compactInputHeight, radius: control.radius, fontSize: type.body };
  const bodyText = { fontSize: type.body * s, lineHeight: type.body * 1.45 * s };
  const maskedPhone = phone.length === 10 ? `+91 •••••• ${phone.slice(6)}` : '+91 ••••••';

  const form =
    isWide && verifyStatus !== 'idle' ? (
      <View style={{ gap: 12 * s }}>
        <Text
          style={[
            styles.heading,
            {
              fontSize: 32 * s,
              color: verifyStatus === 'success' ? COLORS.green : '#C62828',
            },
          ]}>
          {verifyStatus === 'success' ? 'Verify Successful' : 'Verification Failed'}
        </Text>
        <Text style={[styles.muted, bodyText]}>
          {verifyStatus === 'success'
            ? isRegister
              ? 'Your ManaVahanamitra account is created and ready.'
              : 'Your ManaVahanamitra account is ready.'
            : `The 4-digit code ${otpDigits.join('') || '----'} is incorrect or has expired. Request a new code or re-enter your OTP.`}
        </Text>
        {verifyStatus === 'failed' ? (
          <View style={[styles.otpActions, { gap: 10 * s, marginTop: 4 * s }]}>
            <Pressable
              style={[
                styles.popupRetryBtn,
                { height: 42 * s, borderRadius: control.radius * s, maxWidth: 150 * s },
              ]}
              onPress={() => {
                setOtpDigits(['', '', '', '']);
                setVerifyStatus('idle');
              }}>
              <Text style={styles.popupActionText}>Re-enter</Text>
            </Pressable>
            <Pressable
              style={[
                styles.popupResendBtn,
                { height: 42 * s, borderRadius: control.radius * s, maxWidth: 160 * s },
              ]}
              onPress={resendOtp}>
              <Text style={styles.popupActionText}>↻ Resend OTP</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    ) : otpStep ? (
    <View style={{ gap: 14 * s }}>
      <View>
        <View style={[styles.headingRow, { gap: 10 * s }]}>
          {!isWide && (
            <View
              style={[
                styles.otpIconCircle,
                { width: 28 * s, height: 28 * s, borderRadius: 14 * s },
              ]}>
              <Text style={{ color: COLORS.green, fontWeight: '800', fontSize: 14 * s }}>✓</Text>
            </View>
          )}
          <Text
            style={[
              styles.heading,
              {
                fontSize: (isWide ? 28 : type.heading) * s,
                color: isWide ? COLORS.green : COLORS.ink,
              },
            ]}>
            OTP Verification
          </Text>
        </View>
        <Text
          style={[
            styles.muted,
            bodyText,
            { marginTop: 6 * s, color: isWide ? COLORS.ink : COLORS.muted, fontWeight: isWide ? '600' : '400' },
          ]}>
          Please enter the 4-digit OTP sent to your registered mobile number to complete your
          verification.
        </Text>
      </View>

      {isWide ? (
        <View style={{ height: 44 * s }} />
      ) : (
        <View style={styles.switchRow}>
          <Text style={[styles.switchText, { fontSize: type.body * s, fontWeight: '700' }]}>
            {maskedPhone}
          </Text>
          <Pressable
            onPress={() => {
              setOtpStep(false);
              setVerifyStatus('idle');
            }}>
            <Text style={[styles.switchLink, { fontSize: type.body * s }]}>Change number</Text>
          </Pressable>
        </View>
      )}

      <View style={[styles.otpRow, { gap: 10 * s }]}>
        {otpDigits.map((digit, index) => (
          <TextInput
            key={index}
            ref={(el) => {
              otpRefs.current[index] = el;
            }}
            value={digit}
            onChangeText={(text) => {
              const clean = text.replace(/\D/g, '').slice(-1);
              const next = [...otpDigits];
              next[index] = clean;
              setOtpDigits(next);
              if (clean && index < 3) {
                otpRefs.current[index + 1]?.focus();
              } else if (!clean && index > 0) {
                otpRefs.current[index - 1]?.focus();
              }
            }}
            onKeyPress={({ nativeEvent }) => {
              if (nativeEvent.key === 'Backspace' && !otpDigits[index] && index > 0) {
                const next = [...otpDigits];
                next[index - 1] = '';
                setOtpDigits(next);
                otpRefs.current[index - 1]?.focus();
              }
            }}
            keyboardType="number-pad"
            maxLength={1}
            placeholder="—"
            placeholderTextColor="#9AA99F"
            style={[
              styles.otpBox,
              {
                height: 44 * s,
                maxWidth: 52 * s,
                borderRadius: control.radius * s,
                fontSize: 16 * s,
                borderColor: digit ? COLORS.green : COLORS.border,
              },
            ]}
          />
        ))}
      </View>

      <View style={[styles.otpActions, { gap: 10 * s }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setOtpStep(false);
            setVerifyStatus('idle');
          }}
          style={[
            styles.cancelButton,
            { height: control.buttonHeight * s, borderRadius: control.radius * s },
          ]}>
          <Text style={[styles.buttonText, { fontSize: type.button * s }]}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={verifyOtp}
          style={({ pressed }) => [
            styles.button,
            { flex: 1, height: control.buttonHeight * s, borderRadius: control.radius * s },
            pressed && styles.buttonPressed,
          ]}>
          <Text style={[styles.buttonText, { fontSize: type.button * s }]}>Verify OTP</Text>
        </Pressable>
      </View>

      <View style={styles.switchRow}>
        <Text style={[styles.muted, { fontSize: (type.body - 1) * s }]}>
          Resend OTP in 00:{String(resendSeconds).padStart(2, '0')}
        </Text>
        <Pressable disabled={resendSeconds > 0} onPress={resendOtp}>
          <Text
            style={[
              styles.switchLink,
              {
                fontSize: (type.body - 1) * s,
                opacity: resendSeconds > 0 ? 0.45 : 1,
                textDecorationLine: 'none',
              },
            ]}>
            Resend OTP
          </Text>
        </Pressable>
      </View>
    </View>
  ) : (
    <View style={{ gap: (isWide && isRegister ? 10 : control.gap) * s }}>
      <View>
        <View style={[styles.headingRow, { gap: 12 * s }]}>
          {!isWide && (
            <View
              style={[styles.waveBox, { width: 38 * s, height: 38 * s, borderRadius: 10 * s }]}>
              <Text style={{ fontSize: 18 * s }}>👋</Text>
            </View>
          )}
          <Text style={[styles.heading, { fontSize: type.heading * s }]}>
            {isRegister
              ? isWide
                ? 'Create account.'
                : 'Create your account'
              : isWide
                ? 'Welcome back.'
                : 'Welcome back'}
          </Text>
        </View>
        {!isWide && (
          <Text style={[styles.muted, bodyText, { marginTop: 8 * s }]}>
            {isRegister
              ? 'Join Mana Vahanamitra in a few quick steps.'
              : 'Enter your registered mobile number to continue.'}
          </Text>
        )}
      </View>

      {isRegister && (
        <Field
          {...fieldSize}
          label="Full Name"
          value={name}
          onChangeText={edit(setName)}
          placeholder="Enter Full Name"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
        />
      )}

      {isRegister && (
        <Field
          {...fieldSize}
          label="Email Address"
          value={email}
          onChangeText={edit(setEmail)}
          placeholder="Enter Email Address"
          keyboardType="email-address"
          autoCapitalize="none"
          textContentType="emailAddress"
          autoComplete="email"
        />
      )}

      <Field
        {...fieldSize}
        label="Mobile number"
        prefix="+91"
        value={formatPhone(phone)}
        onChangeText={edit((value) => setPhone(value.replace(/\D/g, '').slice(0, 10)))}
        placeholder="Enter mobile number"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        onSubmitEditing={submit}
      />

      {isRegister && (
        <View style={{ flexDirection: 'row', gap: 10 * s, zIndex: 40 }}>
          <DropdownField
            {...fieldSize}
            label="Gender"
            value={gender}
            placeholder="Select Gender"
            options={GENDER_OPTIONS}
            open={openDropdown === 'gender'}
            onToggle={() => setOpenDropdown((cur) => (cur === 'gender' ? null : 'gender'))}
            onSelect={(val) => {
              setGender(val);
              setOpenDropdown(null);
              setError('');
            }}
          />
          <DropdownField
            {...fieldSize}
            label="Blood Group"
            value={bloodGroup}
            placeholder="Select Blood"
            options={BLOOD_GROUP_OPTIONS}
            open={openDropdown === 'blood'}
            onToggle={() => setOpenDropdown((cur) => (cur === 'blood' ? null : 'blood'))}
            onSelect={(val) => {
              setBloodGroup(val);
              setOpenDropdown(null);
              setError('');
            }}
          />
        </View>
      )}

      {isRegister && (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agreedTerms }}
          onPress={() => {
            setAgreedTerms((prev) => !prev);
            setError('');
          }}
          style={[styles.checkboxRow, { gap: 8 * s }]}>
          <View
            style={[
              styles.checkbox,
              { width: 18 * s, height: 18 * s, borderRadius: 4 * s },
              agreedTerms && styles.checkboxChecked,
            ]}>
            {agreedTerms ? (
              <Text style={{ color: COLORS.white, fontSize: 12 * s, fontWeight: '800' }}>✓</Text>
            ) : null}
          </View>
          <Text style={[styles.checkboxText, { fontSize: (type.body - 1) * s }]}>
            I agree to the <Text style={styles.checkboxLink}>Terms of Service</Text> and{' '}
            <Text style={styles.checkboxLink}>Privacy Policy</Text>
          </Text>
        </Pressable>
      )}

      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, bodyText]}>
          {error}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isRegister ? 'Create account' : 'Send OTP'}
        onPress={submit}
        style={({ pressed }) => [
          styles.button,
          { height: control.buttonHeight * s, borderRadius: control.radius * s },
          pressed && styles.buttonPressed,
        ]}>
        <Text style={[styles.buttonText, { fontSize: type.button * s }]}>
          {isRegister ? 'Create account' : 'Send OTP'}
        </Text>
      </Pressable>

      <View style={[styles.switchRow, { gap: 8 * s }]}>
        <Text style={[styles.switchText, { fontSize: type.body * s }]}>
          {isRegister ? 'Already have an account?' : 'New to ManaVahanamitra?'}
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace(isRegister ? '/' : '/register')}
          style={({ pressed }) => [
            styles.switchButton,
            {
              paddingVertical: 6 * s,
              paddingHorizontal: 12 * s,
              borderRadius: 8 * s,
            },
            pressed && styles.switchButtonPressed,
          ]}>
          <Text style={[styles.switchLink, { fontSize: (type.body - 1) * s }]}>
            {isRegister ? 'Sign in' : 'Create account'} →
          </Text>
        </Pressable>
      </View>

      {isWide && !isRegister && (
        <Text style={[styles.terms, { fontSize: 11 * s }]}>
          By continuing, you agree to our Terms and Privacy Policy.
        </Text>
      )}
    </View>
  );

  const scene = (
    <RoadScene
      spec={layout.scene}
      scale={s}
      progress={progress}
      step={otpStep ? 2 : 1}
      resultStatus={verifyStatus}
      textOpacity={isWide || !isRegister ? 1 : sceneTextOpacity}
      isMobile={!isWide}
      bleed={isWide ? 0 : Math.max(0, (width - MOBILE.scene.width * s) / 2)}
      stepText={isRegister ? 'Enter your details' : 'Enter your mobile number'}
    />
  );

  const wideFooter = (
    <View
      pointerEvents="none"
      style={[
        styles.wideFooter,
        { height: wideFooterClipHeight, overflow: 'hidden' },
      ]}>
      <Image
        source={footerImage}
        resizeMode="contain"
        style={{
          width: wideFooterWidth,
          height: wideFooterRawHeight,
          marginTop: -wideFooterRawHeight * 0.34,
          opacity: 0.5,
        }}
      />
    </View>
  );

  const mobileFooter = (
    <View
      style={{
        marginHorizontal: -MOBILE.card.padding * s,
        marginTop: 10 * s,
        alignItems: 'center',
      }}>
      <Text style={[styles.footerTerms, { fontSize: 11 * s, marginBottom: 4 * s }]}>
        By continuing, you agree to our Terms and Privacy Policy.
      </Text>
      <View
        style={{
          width: '100%',
          height: mobileFooterClipHeight,
          overflow: 'hidden',
          alignItems: 'center',
        }}>
        <Image
          source={footerImage}
          resizeMode="contain"
          style={{
            position: 'absolute',
            top: -mobileFooterRawHeight * 0.31,
            width: mobileFooterWidth,
            height: mobileFooterRawHeight,
            opacity: 0.55,
          }}
        />
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {isWide ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
          scrollEnabled
          showsVerticalScrollIndicator
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[styles.page, { paddingTop: insets.top }]}>
          <View style={[styles.widePage, { minHeight: usableHeight }]}>
            <View style={{ width: DESKTOP.scene.width * s, height: DESKTOP.scene.height * s }}>
              {scene}
              <View
                style={{
                  position: 'absolute',
                  left: DESKTOP.form.x * s,
                  top: (otpStep ? (verifyStatus !== 'idle' ? 320 : 196) : DESKTOP.form.y) * s,
                  width: DESKTOP.form.width * s,
                }}>
                {form}
              </View>

              <View
                style={[
                  styles.header,
                  {
                    right: DESKTOP.header.right * s,
                    top: DESKTOP.header.top * s,
                    gap: DESKTOP.header.gap * s,
                  },
                ]}>
                <Pressable accessibilityRole="button" onPress={() => setShowHelp((v) => !v)}>
                  <Text style={[styles.headerText, { fontSize: DESKTOP.header.text * s }]}>
                    ⓘ Help
                  </Text>
                </Pressable>
                <Pressable accessibilityRole="link" onPress={() => router.replace('/')}>
                  <Text style={[styles.headerText, { fontSize: DESKTOP.header.text * s }]}>
                    ⌂ Home
                  </Text>
                </Pressable>
              </View>

              {showHelp && (
                <View
                  style={[
                    styles.help,
                    {
                      right: DESKTOP.header.right * s,
                      top: 58 * s,
                      width: 300 * s,
                      padding: 14 * s,
                    },
                  ]}>
                  <Text style={[styles.noticeText, bodyText]}>
                    Enter your 10-digit mobile number to receive an OTP.
                  </Text>
                </View>
              )}
            </View>

            {wideFooter}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.root}>
          {/* Fixed background animation shown behind the scrollable bottom sheet */}
          <View
            pointerEvents="none"
            style={[styles.mobileSceneBackdrop, { top: insets.top }]}>
            {scene}
          </View>

          <Animated.ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            automaticallyAdjustKeyboardInsets
            scrollEnabled
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: false },
            )}
            contentContainerStyle={[
              styles.mobileSheetScroll,
              { paddingTop: insets.top + MOBILE.scene.height * s },
            ]}>
            <Animated.View
              style={[
                styles.card,
                {
                  maxWidth: MOBILE.card.maxWidth,
                  paddingHorizontal: MOBILE.card.padding * s,
                  paddingTop: 14 * s,
                  paddingBottom: Math.max(12 * s, insets.bottom),
                  borderTopLeftRadius: MOBILE.card.radius * s,
                  borderTopRightRadius: MOBILE.card.radius * s,
                  backgroundColor: sheetBackgroundColor,
                  borderColor: sheetBorderColor,
                },
              ]}>
              <View
                style={[
                  styles.sheetHandle,
                  {
                    width: 36 * s,
                    height: 4 * s,
                    borderRadius: 2 * s,
                    marginBottom: 14 * s,
                  },
                ]}
              />
              {form}
              {!keyboardVisible && mobileFooter}
            </Animated.View>
          </Animated.ScrollView>
        </View>
      )}

      {/* Clear transparent backdrop for mobile/small-screen verification popups */}
      <Modal
        visible={!isWide && verifyStatus !== 'idle'}
        transparent
        animationType="fade"
        onRequestClose={() => setVerifyStatus('idle')}>
        <Pressable
          style={[styles.popupBackdrop, isWide && styles.popupBackdropWide]}
          onPress={() => setVerifyStatus('idle')}>
          <Pressable style={styles.popupCard} onPress={() => {}}>
            <View
              style={[
                styles.popupBadgeOuter,
                {
                  backgroundColor:
                    verifyStatus === 'success'
                      ? 'rgba(216, 236, 217, 0.9)'
                      : 'rgba(250, 219, 216, 0.9)',
                },
              ]}>
              <View
                style={[
                  styles.popupBadgeInner,
                  { backgroundColor: verifyStatus === 'success' ? COLORS.green : '#C62828' },
                ]}>
                <Text style={styles.popupBadgeIcon}>
                  {verifyStatus === 'success' ? '✓' : '!'}
                </Text>
              </View>
            </View>

            <Text
              style={[
                styles.popupTitle,
                { color: verifyStatus === 'success' ? COLORS.ink : '#C62828' },
              ]}>
              {verifyStatus === 'success' ? 'Verify Successful' : 'Verification Failed'}
            </Text>

            <Text style={styles.popupBody}>
              {verifyStatus === 'success'
                ? isRegister
                  ? 'Your Mana Vahanamitra account is created and verified.'
                  : 'Welcome back. Your Mana Vahanamitra account is verified and ready.'
                : `The 4-digit code ${otpDigits.join('') || '----'} is incorrect or has expired. Request a new code or re-enter your OTP.`}
            </Text>

            {verifyStatus === 'failed' ? (
              <View style={styles.popupActions}>
                <Pressable
                  style={styles.popupRetryBtn}
                  onPress={() => {
                    setOtpDigits(['', '', '', '']);
                    setVerifyStatus('idle');
                  }}>
                  <Text style={styles.popupActionText}>Re-enter</Text>
                </Pressable>
                <Pressable style={styles.popupResendBtn} onPress={resendOtp}>
                  <Text style={styles.popupActionText}>↻ Resend OTP</Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.page },
  page: { flexGrow: 1 },
  widePage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  wideFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  mobileSceneBackdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  mobileSheetScroll: {
    flexGrow: 1,
    alignItems: 'center',
  },
  sheetHandle: {
    alignSelf: 'center',
    backgroundColor: '#C9DAD0',
  },
  card: {
    flexGrow: 1,
    width: '100%',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: '#DDEADF',
    boxShadow: '0px -4px 14px rgba(16, 56, 31, 0.10)',
  },
  header: { position: 'absolute', flexDirection: 'row' },
  headerText: { color: COLORS.ink, fontWeight: '500', fontFamily: FONT },
  help: {
    position: 'absolute',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.greenRing,
    borderRadius: 10,
  },
  headingRow: { flexDirection: 'row', alignItems: 'center' },
  waveBox: {
    backgroundColor: COLORS.greenLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { flexShrink: 1, color: COLORS.ink, fontWeight: '900', fontFamily: FONT },
  muted: { color: COLORS.muted, fontFamily: FONT },
  notice: { backgroundColor: '#EEF7EF', borderWidth: 1, borderColor: '#CFE4D2' },
  noticeText: { color: COLORS.greenDark, fontFamily: FONT },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  inputBoxFocused: { borderColor: COLORS.green, borderWidth: 2 },
  floatingLabel: {
    position: 'absolute',
    paddingHorizontal: 5,
    backgroundColor: COLORS.white,
    color: COLORS.green,
    fontWeight: '600',
    fontFamily: FONT,
  },
  prefix: { color: COLORS.muted, fontFamily: FONT },
  input: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    padding: 0,
    color: COLORS.ink,
    fontFamily: FONT,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  error: { color: COLORS.error, fontFamily: FONT },
  button: {
    backgroundColor: COLORS.green,
    borderWidth: 1,
    borderColor: COLORS.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 4px 12px rgba(5, 102, 8, 0.22)',
  },
  buttonPressed: { backgroundColor: COLORS.greenDark, transform: [{ scale: 0.99 }] },
  buttonText: { color: COLORS.white, fontWeight: '800', letterSpacing: 0.3, fontFamily: FONT },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  switchText: { color: COLORS.ink, fontFamily: FONT },
  switchButton: {
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: COLORS.greenRing,
  },
  switchButtonPressed: {
    backgroundColor: COLORS.greenRing,
  },
  switchLink: {
    color: COLORS.greenDark,
    fontWeight: '800',
    fontFamily: FONT,
  },
  terms: { color: '#829188', textAlign: 'center', fontFamily: FONT },
  footerTerms: {
    paddingHorizontal: 16,
    color: '#5F7466',
    fontWeight: '500',
    textAlign: 'center',
    fontFamily: FONT,
  },
  dropdownValue: { flex: 1, fontFamily: FONT },
  inlineDropdownMenu: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.greenRing,
    boxShadow: '0px 8px 20px rgba(16, 56, 31, 0.14)',
    zIndex: 100,
    elevation: 8,
  },
  dropdownOption: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },
  dropdownOptionSelected: { backgroundColor: COLORS.greenLight },
  dropdownOptionText: { color: COLORS.ink, fontSize: 14, fontFamily: FONT },
  dropdownOptionTextSelected: { color: COLORS.green, fontWeight: '700' },
  otpIconCircle: {
    borderWidth: 2,
    borderColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpRow: { flexDirection: 'row', justifyContent: 'center' },
  otpBox: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1.5,
    backgroundColor: COLORS.white,
    textAlign: 'center',
    fontWeight: '800',
    color: COLORS.ink,
    fontFamily: FONT,
  },
  otpActions: { flexDirection: 'row', alignItems: 'center' },
  cancelButton: {
    flex: 1,
    backgroundColor: '#111814',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 4px 10px rgba(17, 24, 20, 0.18)',
  },
  checkboxRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  checkboxText: { flex: 1, color: COLORS.ink, fontFamily: FONT },
  checkboxLink: { color: COLORS.green, fontWeight: '700', textDecorationLine: 'underline' },
  popupBackdrop: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  popupBackdropWide: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  popupCard: {
    width: '100%',
    maxWidth: 330,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingTop: 38,
    paddingBottom: 22,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2ECE4',
    boxShadow: '0px 10px 30px rgba(16, 56, 31, 0.20)',
  },
  popupBadgeOuter: {
    position: 'absolute',
    top: -28,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupBadgeInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupBadgeIcon: { color: COLORS.white, fontSize: 20, fontWeight: '900' },
  popupTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', fontFamily: FONT },
  popupBody: {
    marginTop: 8,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.muted,
    textAlign: 'center',
    fontFamily: FONT,
  },
  popupActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    width: '100%',
  },
  popupRetryBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#D94343',
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupResendBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    backgroundColor: COLORS.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupActionText: { color: COLORS.white, fontSize: 13, fontWeight: '700', fontFamily: FONT },
});