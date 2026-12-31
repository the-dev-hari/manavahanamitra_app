import { router } from 'expo-router';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BREAKPOINTS, COLORS } from '@/constants/auth-dimensions';

const logoImage = require('@/assets/images/logos/logo.png');
const footerImage = require('@/assets/images/login_register/footer_image.png');

const FONT = Platform.select({ web: 'var(--font-display)', default: undefined });

const QUICK_ACTIONS = [
  {
    id: 'scan',
    title: 'Scan Vehicle QR',
    subtitle: 'Connect with a vehicle owner safely in seconds.',
    badge: 'QR',
  },
  {
    id: 'vehicles',
    title: 'My Vehicles',
    subtitle: 'Manage your registered vehicles and safety decals.',
    badge: '🚗',
  },
  {
    id: 'contacts',
    title: 'Emergency Contacts',
    subtitle: 'Keep family and trusted contacts updated.',
    badge: '♥',
  },
] as const;

export default function HomeScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isWide = width >= BREAKPOINTS.wideMinWidth && height >= BREAKPOINTS.wideMinHeight;
  const footerRawHeight = width / 3;
  const footerClipHeight = footerRawHeight * 0.34;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: footerClipHeight + Math.max(24, insets.bottom + 16) },
        ]}>
        <View style={[styles.header, isWide && styles.headerWide]}>
          <Image
            accessibilityLabel="Mana Vahanamitra"
            source={logoImage}
            resizeMode="contain"
            style={styles.logo}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/')}
            style={({ pressed }) => [styles.signOutBtn, pressed && styles.signOutBtnPressed]}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <View style={[styles.heroCard, isWide && styles.containerWide]}>
          <View style={styles.verifiedPill}>
            <Text style={styles.verifiedPillText}>✓ Account Verified</Text>
          </View>
          <Text style={styles.heroTitle}>Welcome to ManaVahanamitra</Text>
          <Text style={styles.heroSubtitle}>
            Safety begins with a connection. Your account is active and ready.
          </Text>
        </View>

        <View style={[styles.grid, isWide && styles.gridWide, isWide && styles.containerWide]}>
          {QUICK_ACTIONS.map((item) => (
            <Pressable
              key={item.id}
              style={({ pressed }) => [
                styles.actionCard,
                isWide && styles.actionCardWide,
                pressed && styles.actionCardPressed,
              ]}>
              <View style={styles.actionBadge}>
                <Text style={styles.actionBadgeText}>{item.badge}</Text>
              </View>
              <Text style={styles.actionTitle}>{item.title}</Text>
              <Text style={styles.actionSubtitle}>{item.subtitle}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View pointerEvents="none" style={[styles.footerWrap, { height: footerClipHeight }]}>
        <Image
          source={footerImage}
          resizeMode="contain"
          style={{
            width,
            height: footerRawHeight,
            marginTop: -footerRawHeight * 0.34,
            opacity: 0.45,
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.page },
  content: { paddingHorizontal: 20, paddingTop: 16, alignItems: 'center', gap: 20 },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerWide: { maxWidth: 1040 },
  containerWide: { maxWidth: 1040 },
  logo: { width: 168, height: 40 },
  signOutBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  signOutBtnPressed: { backgroundColor: COLORS.greenLight },
  signOutText: { color: COLORS.ink, fontSize: 13, fontWeight: '700', fontFamily: FONT },
  heroCard: {
    width: '100%',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.greenRing,
    boxShadow: '0px 6px 20px rgba(16, 56, 31, 0.08)',
    gap: 10,
  },
  verifiedPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.greenLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  verifiedPillText: { color: COLORS.green, fontSize: 12, fontWeight: '800', fontFamily: FONT },
  heroTitle: { color: COLORS.ink, fontSize: 26, fontWeight: '900', fontFamily: FONT },
  heroSubtitle: { color: COLORS.muted, fontSize: 14, lineHeight: 20, fontFamily: FONT },
  grid: { width: '100%', gap: 14 },
  gridWide: { flexDirection: 'row' },
  actionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.greenRing,
    boxShadow: '0px 4px 12px rgba(16, 56, 31, 0.06)',
    gap: 8,
  },
  actionCardWide: { flex: 1 },
  actionCardPressed: { backgroundColor: COLORS.greenLight },
  actionBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.greenLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBadgeText: { color: COLORS.green, fontSize: 15, fontWeight: '900', fontFamily: FONT },
  actionTitle: { color: COLORS.ink, fontSize: 16, fontWeight: '800', fontFamily: FONT },
  actionSubtitle: { color: COLORS.muted, fontSize: 13, lineHeight: 18, fontFamily: FONT },
  footerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    alignItems: 'center',
  },
});
