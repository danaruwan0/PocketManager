
import React, {
  useCallback,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Pressable,
  ActivityIndicator,
  Image,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  Bell,
  ChevronRight,
  CalendarDays,
  UserRound,
  Sparkles,
  Wallet,
} from 'lucide-react-native';

import {
  useFocusEffect,
  useNavigation,
  useRoute,
  CompositeNavigationProp,
  RouteProp,
} from '@react-navigation/native';

import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { NativeStackNavigationProp } from '@react-navigation/native-stack';

// Dashboard Components

import BalanceCard from '../../compornet/dashboard/BalanceCard';
import SummaryCard from '../../compornet/dashboard/SummaryCard';
import QuickActions from '../../compornet/dashboard/QuickActions';
import RecentTransactions from '../../compornet/dashboard/RecentTransactions';

import DashboardMenu, {
  DashboardMenuScreen,
} from '../../compornet/dashboard/DashboardMenu';

// Theme

import colors from '../../theme/colors';

// Database

import {
  getDashboardSummary,
  DashboardSummary,
  TransactionType,
} from '../../database/repositories/transactionRepository';

import {
  getProfile,
  UserProfile,
} from '../../database/repositories/profileRepository';

// Navigation

import {
  RootTabParamList,
  RootStackParamList,
} from '../../navigation/AppNavigator';

// ============================================
// NAVIGATION TYPES
// ============================================

type HomeNavigationProp = CompositeNavigationProp<
  BottomTabNavigationProp<RootTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type HomeRouteProp = RouteProp<RootTabParamList, 'Home'>;

// ============================================
// FORMAT MONEY
// ============================================

const formatMoney = (amount: number): string => {

  const safeAmount = Number(amount) || 0;

  return `Rs. ${safeAmount.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

};

// ============================================
// HOME SCREEN
// ============================================

export default function Home() {

  const navigation = useNavigation<HomeNavigationProp>();

  const route = useRoute<HomeRouteProp>();

  // ==========================================
  // STATES
  // ==========================================

  const [summary, setSummary] = useState<DashboardSummary>({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
  });

  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  // ==========================================
  // CURRENT MONTH
  // ==========================================

  const month = new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  // ==========================================
  // LOAD DASHBOARD DATA
  // ==========================================

  useFocusEffect(
    useCallback(() => {

      let active = true;

      const loadDashboard = async () => {

        try {

          setRefreshing(true);

          const [
            summaryData,
            profileData,
          ] = await Promise.all([
            getDashboardSummary(),
            getProfile(),
          ]);

          if (!active) return;

          setSummary({
            totalIncome: Number(summaryData.totalIncome) || 0,
            totalExpense: Number(summaryData.totalExpense) || 0,
            balance: Number(summaryData.balance) || 0,
          });

          setProfile(profileData);

        } catch (error) {

          console.error(
            'PocketManager dashboard error:',
            error,
          );

        } finally {

          if (active) {
            setLoading(false);
            setRefreshing(false);
          }

        }

      };

      loadDashboard();

      return () => {
        active = false;
      };

    }, [route.params?.refreshKey]),
  );

  // ==========================================
  // USER INFORMATION
  // ==========================================

  const userName = profile?.name?.trim() || '';

  const firstName = userName
    ? userName.split(/\s+/)[0]
    : 'there';

  const initials = userName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');

  // ==========================================
  // TOOL NAVIGATION
  // ==========================================

  const handleMenuNavigation = (
    screen: DashboardMenuScreen,
  ) => {

    switch (screen) {

      case 'Calculator':
        navigation.navigate('Calculator');
        break;

      case 'Notes':
        navigation.navigate('Notes');
        break;

      case 'Schedule':
        navigation.navigate('Schedule');
        break;

      default:
        break;

    }

  };

  // ==========================================
  // ADD TRANSACTION
  // ==========================================

  const handleAddTransaction = (
    type: TransactionType,
  ) => {

    navigation.navigate('AddTransaction', {
      type,
    });

  };

  // ==========================================
  // PROFILE NAVIGATION
  // ==========================================

  const handleOpenProfile = () => {

    navigation.navigate('Profile');

  };

  // ==========================================
  // RENDER
  // ==========================================

  return (

    <SafeAreaView style={styles.container}
      edges={['top', 'left', 'right']}

    >

      <StatusBar
        backgroundColor={colors.background}
        barStyle="light-content"

      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* ================================== */}
        {/* HEADER */}
        {/* ================================== */}

        <View style={styles.header}>

          {/* Welcome Information */}

          <View style={styles.welcomeContainer}>

            <View style={styles.welcomeRow}>

              <Sparkles
                size={15}
                color={colors.primaryLight}
              />

              <Text style={styles.welcome}>
                WELCOME BACK
              </Text>

            </View>

            <Text
              style={styles.heading}
              numberOfLines={1}
            >
              {userName ? firstName : 'Dashboard'}
            </Text>

            <Text style={styles.headerSubtitle}>
              Here's your financial overview
            </Text>

          </View>

          {/* HEADER ACTIONS */}

          <View style={styles.headerActions}>

            {/* PROFILE AVATAR */}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={handleOpenProfile}
              style={({ pressed }) => [
                styles.avatarButton,
                pressed && styles.buttonPressed,
              ]}
            >

              {profile?.profile_image ? (

                <Image
                  source={{
                    uri: profile.profile_image,
                  }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />

              ) : initials ? (

                <Text style={styles.avatarInitials}>
                  {initials}
                </Text>

              ) : (

                <UserRound
                  size={22}
                  color={colors.primaryLight}
                />

              )}

            </Pressable>

            {/* NOTIFICATION */}

            <View
              style={styles.notification}
              accessibilityLabel="Notifications"
            >

              <Bell
                size={20}
                color={colors.textPrimary}
              />

              <View style={styles.notificationDot} />

            </View>

            {/* THREE DOT DRAWER */}

            <DashboardMenu
              onNavigate={handleMenuNavigation}

              // IMPORTANT: PROFILE NAVIGATION
              onProfilePress={handleOpenProfile}

              profileName={userName || 'Welcome User'}

              profileImage={profile?.profile_image ?? null}

              initials={initials}
            />

          </View>

        </View>

        {/* ================================== */}
        {/* CURRENT MONTH */}
        {/* ================================== */}

        <View style={styles.monthContainer}>

          <View style={styles.monthIcon}>

            <CalendarDays
              size={16}
              color={colors.primaryLight}
            />

          </View>

          <Text style={styles.monthText}>
            {month}
          </Text>

        </View>

        {/* ================================== */}
        {/* TOTAL BALANCE */}
        {/* ================================== */}

        <View style={styles.balanceContainer}>

          <BalanceCard />

        </View>

        {/* ================================== */}
        {/* INCOME & EXPENSES */}
        {/* ================================== */}

        <View style={styles.summaryRow}>

          {loading ? (

            <View style={styles.loadingContainer}>

              <ActivityIndicator
                color={colors.primaryLight}
                size="small"
              />

              <Text style={styles.loadingText}>
                Loading financial information...
              </Text>

            </View>

          ) : (

            <>

              <SummaryCard
                title="Income"
                amount={formatMoney(summary.totalIncome)}
                type="income"
                icon={
                  <ChevronRight
                    size={19}
                    color={colors.primaryLight}
                  />
                }
              />

              <SummaryCard
                title="Expenses"
                amount={formatMoney(summary.totalExpense)}
                type="expense"
                icon={
                  <ChevronRight
                    size={19}
                    color={colors.primaryLight}
                  />
                }
              />

            </>

          )}

        </View>

        {/* ================================== */}
        {/* REFRESH STATUS */}
        {/* ================================== */}

        {refreshing && !loading && (

          <View style={styles.refreshContainer}>

            <ActivityIndicator
              size="small"
              color={colors.primaryLight}
            />

            <Text style={styles.refreshText}>
              Updating financial information...
            </Text>

          </View>

        )}

        {/* ================================== */}
        {/* QUICK ACTIONS */}
        {/* ================================== */}

        <View style={styles.section}>

          <View style={styles.sectionHeader}>

            <View style={styles.sectionHeadingContainer}>

              <Text style={styles.sectionTitle}>
                Quick Actions
              </Text>

              <Text style={styles.sectionSubtitle}>
                Manage your money quickly
              </Text>

            </View>

          </View>

          <QuickActions
            onAction={handleAddTransaction}
          />

        </View>

        {/* ================================== */}
        {/* RECENT TRANSACTIONS */}
        {/* ================================== */}

        <View style={styles.section}>

          <View style={styles.sectionHeader}>

            <View style={styles.sectionHeadingContainer}>

              <Text style={styles.sectionTitle}>
                Recent Transactions
              </Text>

              <Text style={styles.sectionSubtitle}>
                Your latest financial activities
              </Text>

            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See all transactions"
              onPress={() => navigation.navigate('Transactions')}
              hitSlop={10}
              style={({ pressed }) => [
                styles.seeAllButton,
                pressed && styles.buttonPressed,
              ]}
            >

              <Text style={styles.seeAll}>
                See All
              </Text>

              <ChevronRight
                size={16}
                color={colors.primaryLight}
              />

            </Pressable>

          </View>

          <RecentTransactions />

        </View>


      </ScrollView>

    </SafeAreaView>

  );

}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  scrollContent: {
    paddingHorizontal: 19,
    paddingTop: 12,
    paddingBottom: 35,
  },

  // HEADER

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },

  welcomeContainer: {
    flex: 1,
    minWidth: 0,
  },

  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  welcome: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },

  heading: {
    color: colors.textPrimary,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 5,
  },

  headerSubtitle: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 5,
  },

  // HEADER ACTIONS

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  // AVATAR

  avatarButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1.5,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 21,
  },

  avatarInitials: {
    color: colors.primaryLight,
    fontSize: 14,
    fontWeight: '800',
  },

  // NOTIFICATION

  notification: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },

  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.danger,
    borderWidth: 1,
    borderColor: colors.surface,
  },

  buttonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.96 }],
  },

  // MONTH

  monthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 22,
  },

  monthIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  monthText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },

  // BALANCE

  balanceContainer: {
    marginTop: 5,
  },

  // SUMMARY

  summaryRow: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 17,
    minHeight: 110,
  },

  loadingContainer: {
    flex: 1,
    minHeight: 110,
    backgroundColor: colors.surface,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: colors.border,
  },

  loadingText: {
    color: colors.textMuted,
    fontSize: 10,
  },

  // REFRESH

  refreshContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
  },

  refreshText: {
    color: colors.textMuted,
    fontSize: 10,
  },

  // SECTIONS

  section: {
    marginTop: 28,
  },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionHeadingContainer: {
    flex: 1,
  },

  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 5,
  },

  // SEE ALL

  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingLeft: 8,
  },

  seeAll: {
    color: colors.primaryLight,
    fontSize: 11,
    fontWeight: '700',
  },

  // FOOTER

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 35,
    paddingTop: 17,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  footerIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  footerText: {
    color: colors.textMuted,
    fontSize: 9,
  },

});
