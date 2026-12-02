
import React, { useRef, useState } from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Modal,
  Image,
  ScrollView,
  Animated,
  Easing,
  Dimensions,
  StatusBar,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  EllipsisVertical,
  X,
  Wallet,
  Calculator,
  NotebookPen,
  CalendarDays,
  ChevronRight,
  UserRound,
  Sparkles,
  Check,
} from 'lucide-react-native';

import colors from '../../theme/colors';

// ============================================
// THEME
// ============================================

const ACCENT = colors.primaryLight;
const DRAWER_BG = colors.background;
const CARD_BG = colors.surface;
const MUTED = colors.textMuted;

// ============================================
// TYPES
// ============================================

export type DashboardMenuScreen =
  | 'Calculator'
  | 'Notes'
  | 'Schedule';

interface Props {
  onNavigate: (screen: DashboardMenuScreen) => void;
  onProfilePress: () => void;
  profileName?: string;
  profileImage?: string | null;
  initials?: string;
}

interface ToolItemProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  onPress: () => void;
}

// ============================================
// TOOL DATA
// ============================================

const TOOL_ITEMS = [
  {
    id: 'calculator',
    title: 'Calculator',
    description: 'Calculate anything quickly',
    screen: 'Calculator' as DashboardMenuScreen,
    icon: Calculator,
  },
  {
    id: 'notes',
    title: 'Notes & Shopping Lists',
    description: 'Organize your notes and shopping',
    screen: 'Notes' as DashboardMenuScreen,
    icon: NotebookPen,
  },
  {
    id: 'schedule',
    title: 'Calendar & Schedules',
    description: 'Manage events and reminders',
    screen: 'Schedule' as DashboardMenuScreen,
    icon: CalendarDays,
  },
];

// ============================================
// MAIN COMPONENT
// ============================================

export default function DashboardMenu({
  onNavigate,
  onProfilePress,
  profileName = 'Welcome User',
  profileImage,
  initials = '',
}: Props) {

  const [visible, setVisible] = useState(false);

  const screenWidth = Dimensions.get('window').width;

  const drawerWidth = Math.min(screenWidth * 0.86, 360);

  const translateX = useRef(
    new Animated.Value(-drawerWidth),
  ).current;

  const backdropOpacity = useRef(
    new Animated.Value(0),
  ).current;

  const closingRef = useRef(false);

  // ==========================================
  // OPEN DRAWER
  // ==========================================

  const openDrawer = () => {

    if (visible) return;

    closingRef.current = false;

    translateX.setValue(-drawerWidth);
    backdropOpacity.setValue(0);

    setVisible(true);
  };

  // ==========================================
  // OPEN ANIMATION
  // ==========================================

  const animateDrawerOpen = () => {

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),

      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();

  };

  // ==========================================
  // CLOSE DRAWER
  // ==========================================

  const closeDrawer = (callback?: () => void) => {

    if (closingRef.current) return;

    closingRef.current = true;

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -drawerWidth,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),

      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {

      if (finished) {
        setVisible(false);
        closingRef.current = false;
        callback?.();
      }

    });

  };

  // ==========================================
  // TOOL NAVIGATION
  // ==========================================

  const navigateTo = (screen: DashboardMenuScreen) => {

    closeDrawer(() => {
      onNavigate(screen);
    });

  };

  // ==========================================
  // PROFILE INITIALS
  // ==========================================

  const displayInitials =
    initials ||
    profileName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(item => item.charAt(0).toUpperCase())
      .join('');

  // ==========================================
  // PROFILE NAVIGATION
  // ==========================================

  const handleProfilePress = () => {

    closeDrawer(() => {

      // Navigate after drawer animation finishes
      onProfilePress();

    });

  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <>

      {/* THREE DOT BUTTON */}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open tools menu"
        hitSlop={8}
        onPress={openDrawer}
        style={({ pressed }) => [
          styles.menuButton,
          pressed && styles.buttonPressed,
        ]}
      >

        <EllipsisVertical
          size={22}
          color={ACCENT}
          strokeWidth={2}
        />

      </Pressable>

      {/* DRAWER MODAL */}

      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        onShow={animateDrawerOpen}
        onRequestClose={() => closeDrawer()}
      >

        <StatusBar
          backgroundColor="rgba(0,0,0,0.72)"
          barStyle="light-content"
        />

        <View style={styles.modalContainer}>

          {/* DRAWER */}

          <Animated.View
            style={[
              styles.drawer,
              {
                width: drawerWidth,
                transform: [{ translateX }],
              },
            ]}
          >

            <SafeAreaView
              edges={['top', 'bottom']}
              style={styles.safeDrawer}
            >

              {/* HEADER */}

              <View style={styles.drawerHeader}>

                <View style={styles.brandContainer}>

                  <View style={styles.brandIcon}>

                    <Wallet
                      size={22}
                      color={ACCENT}
                      strokeWidth={2}
                    />

                  </View>

                  <View style={styles.brandInfo}>

                    <Text style={styles.brandName}>
                      PocketManager
                    </Text>

                    <Text style={styles.brandSubtitle}>
                      PERSONAL FINANCE
                    </Text>

                  </View>

                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close menu"
                  onPress={() => closeDrawer()}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.closeButton,
                    pressed && styles.buttonPressed,
                  ]}
                >

                  <X size={19} color={ACCENT} />

                </Pressable>

              </View>

              {/* INTRO */}

              <View style={styles.introSection}>

                <View style={styles.introBadge}>

                  <Sparkles size={13} color={ACCENT} />

                  <Text style={styles.introBadgeText}>
                    YOUR PERSONAL TOOLKIT
                  </Text>

                </View>

                <Text style={styles.introTitle}>
                  Everything you need.
                </Text>

                <Text style={styles.introDescription}>
                  Your everyday tools, organized in one place.
                </Text>

              </View>

              {/* TOOLS HEADING */}

              <View style={styles.toolsHeading}>

                <Text style={styles.sectionTitle}>
                  YOUR TOOLS
                </Text>

                <Text style={styles.toolCount}>
                  03 TOOLS
                </Text>

              </View>

              {/* TOOL LIST */}

              <ScrollView
                style={styles.toolScroll}
                contentContainerStyle={styles.toolContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >

                {TOOL_ITEMS.map(item => {

                  const Icon = item.icon;

                  return (
                    <ToolCard
                      key={item.id}
                      title={item.title}
                      description={item.description}
                      icon={
                        <Icon
                          size={23}
                          color={ACCENT}
                          strokeWidth={1.9}
                        />
                      }
                      onPress={() => navigateTo(item.screen)}
                    />
                  );

                })}

                {/* TIP CARD */}

                <View style={styles.tipCard}>

                  <View style={styles.tipIcon}>

                    <Check size={16} color={ACCENT} />

                  </View>

                  <View style={styles.tipContent}>

                    <Text style={styles.tipTitle}>
                      Stay organized
                    </Text>

                    <Text style={styles.tipDescription}>
                      Manage your daily tasks and plans with ease.
                    </Text>

                  </View>

                </View>

              </ScrollView>

              {/* PROFILE FOOTER */}

              <View style={styles.profileFooter}>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${profileName} profile`}
                  onPress={handleProfilePress}
                  style={({ pressed }) => [
                    styles.profileButton,
                    pressed && styles.profilePressed,
                  ]}
                >

                  {/* PROFILE IMAGE */}

                  <View style={styles.profileAvatar}>

                    {profileImage ? (

                      <Image
                        source={{ uri: profileImage }}
                        style={styles.profileImage}
                        resizeMode="cover"
                      />

                    ) : displayInitials ? (

                      <Text style={styles.profileInitials}>
                        {displayInitials}
                      </Text>

                    ) : (

                      <UserRound
                        size={21}
                        color={ACCENT}
                      />

                    )}

                  </View>

                  {/* USER DETAILS */}

                  <View style={styles.profileInfo}>

                    <Text
                      style={styles.profileName}
                      numberOfLines={1}
                    >
                      {profileName}
                    </Text>

                    <Text style={styles.profileSubtitle}>
                      View your profile
                    </Text>

                  </View>

                  <ChevronRight
                    size={19}
                    color={ACCENT}
                  />

                </Pressable>

              </View>

            </SafeAreaView>

          </Animated.View>

          {/* BACKDROP */}

          <Animated.View
            style={[
              styles.backdrop,
              { opacity: backdropOpacity },
            ]}
          >

            <Pressable
              style={styles.backdropPressable}
              onPress={() => closeDrawer()}
            />

          </Animated.View>

        </View>

      </Modal>

    </>
  );

}

// ============================================
// TOOL CARD
// ============================================

function ToolCard({
  title,
  description,
  icon,
  onPress,
}: ToolItemProps) {

  return (

    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.toolCard,
        pressed && styles.toolPressed,
      ]}
    >

      <View style={styles.toolIcon}>
        {icon}
      </View>

      <View style={styles.toolText}>

        <Text style={styles.toolTitle}>
          {title}
        </Text>

        <Text style={styles.toolDescription}>
          {description}
        </Text>

      </View>

      <View style={styles.toolArrow}>

        <ChevronRight
          size={18}
          color={ACCENT}
        />

      </View>

    </Pressable>

  );

}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({

  menuButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },

  modalContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'transparent',
  },

  drawer: {
    height: '100%',
    backgroundColor: DRAWER_BG,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    zIndex: 2,
    elevation: 20,
  },

  safeDrawer: {
    flex: 1,
  },

  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 19,
    paddingTop: 13,
    paddingBottom: 17,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },

  brandIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandInfo: {
    flex: 1,
  },

  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },

  brandSubtitle: {
    fontSize: 9,
    fontWeight: '700',
    color: MUTED,
    letterSpacing: 1.2,
    marginTop: 4,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  introSection: {
    paddingHorizontal: 20,
    paddingTop: 25,
    paddingBottom: 25,
  },

  introBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 7,
    backgroundColor: `${ACCENT}15`,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },

  introBadgeText: {
    color: ACCENT,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  introTitle: {
    color: colors.textPrimary,
    fontSize: 23,
    fontWeight: '800',
    marginTop: 16,
    letterSpacing: -0.5,
  },

  introDescription: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 7,
    lineHeight: 18,
  },

  toolsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 13,
  },

  sectionTitle: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },

  toolCount: {
    color: MUTED,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
  },

  toolScroll: {
    flex: 1,
  },

  toolContent: {
    paddingHorizontal: 16,
    paddingBottom: 18,
  },

  toolCard: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    paddingVertical: 13,
    marginBottom: 11,
    gap: 12,
  },

  toolIcon: {
    width: 47,
    height: 47,
    borderRadius: 14,
    backgroundColor: `${ACCENT}15`,
    borderWidth: 1,
    borderColor: `${ACCENT}25`,
    justifyContent: 'center',
    alignItems: 'center',
  },

  toolText: {
    flex: 1,
    minWidth: 0,
  },

  toolTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.1,
  },

  toolDescription: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 5,
    lineHeight: 15,
  },

  toolArrow: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: `${ACCENT}12`,
    justifyContent: 'center',
    alignItems: 'center',
  },

  toolPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.985 }],
    borderColor: ACCENT,
  },

  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginTop: 9,
    padding: 13,
    borderRadius: 15,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: colors.border,
  },

  tipIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: `${ACCENT}15`,
    justifyContent: 'center',
    alignItems: 'center',
  },

  tipContent: {
    flex: 1,
  },

  tipTitle: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },

  tipDescription: {
    color: MUTED,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 4,
  },

  profileFooter: {
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 9,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 10,
    borderRadius: 15,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: colors.border,
  },

  profilePressed: {
    opacity: 0.7,
  },

  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${ACCENT}15`,
    borderWidth: 1.5,
    borderColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  profileImage: {
    width: '100%',
    height: '100%',
  },

  profileInitials: {
    color: ACCENT,
    fontSize: 14,
    fontWeight: '800',
  },

  profileInfo: {
    flex: 1,
    minWidth: 0,
  },

  profileName: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },

  profileSubtitle: {
    color: MUTED,
    fontSize: 9,
    marginTop: 5,
  },

  backdrop: {
    flex: 1,
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.72)',
  },

  backdropPressable: {
    flex: 1,
  },

});
