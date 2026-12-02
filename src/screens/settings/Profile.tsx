
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Image,
  StatusBar,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import {
  UserRound,
  BriefcaseBusiness,
  Wallet,
  Settings,
  ChevronRight,
  Info,
  Pencil,
  Trash2,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react-native';

import colors from '../../theme/colors';

import {
  getProfile,
  deleteProfile,
  UserProfile,
} from '../../database/repositories/profileRepository';

type Props = {
  navigation: any;
};

export default function Profile({ navigation }: Props) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const data = await getProfile();
      setProfile(data);
    } catch (error) {
      console.error('Profile loading error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const load = async () => {
        try {
          setLoading(true);

          const data = await getProfile();

          if (active) {
            setProfile(data);
          }
        } catch (error) {
          console.error('Profile loading error:', error);
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      load();

      return () => {
        active = false;
      };
    }, []),
  );

  const removeProfile = () => {
    if (!profile) return;

    Alert.alert(
      'Delete Profile',
      'Are you sure you want to delete your personal profile information? Your financial transactions will not be deleted.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);

              await deleteProfile(profile.id);

              setProfile(null);

              Alert.alert(
                'Profile Deleted',
                'Your profile information has been deleted.',
              );
            } catch (error) {
              Alert.alert(
                'Error',
                error instanceof Error
                  ? error.message
                  : 'Could not delete profile.',
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const occupation = profile?.occupation
    ? profile.occupation.charAt(0).toUpperCase() +
    profile.occupation.slice(1)
    : 'Not specified';

  const fullName = profile?.name?.trim() || 'PocketManager User';

  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');

  const currency = profile?.currency || 'LKR';

  const monthlyIncome = Number(profile?.monthly_income ?? 0);

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={colors.primaryLight} />
        <Text style={styles.loadingText}>Loading your profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.heading}>My Profile</Text>

            <Text style={styles.subtitle}>
              Manage your personal information
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <UserRound size={21} color={colors.primaryLight} />
          </View>
        </View>

        {/* Profile Card */}

        <View style={styles.profileCard}>
          <View style={styles.avatarWrapper}>
            <View style={styles.avatar}>
              {profile?.profile_image ? (
                <Image
                  source={{ uri: profile.profile_image }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.initials}>{initials || 'U'}</Text>
              )}
            </View>

            <View style={styles.onlineIndicator} />
          </View>

          <Text style={styles.name} numberOfLines={1}>
            {fullName}
          </Text>

          <View style={styles.occupationBadge}>
            <BriefcaseBusiness
              size={13}
              color={colors.primaryLight}
            />

            <Text style={styles.role}>
              {occupation}
            </Text>
          </View>

          <View style={styles.profileDivider} />

          <View style={styles.profileStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Currency</Text>
              <Text style={styles.statValue}>{currency}</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Monthly Income</Text>
              <Text style={styles.statValue}>
                {currency}{' '}
                {monthlyIncome.toLocaleString('en-US')}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [
                styles.editButton,
                pressed && styles.pressed,
              ]}
              onPress={() => navigation.navigate('EditProfile')}
            >
              <Pencil size={16} color="#FFFFFF" />

              <Text style={styles.editText}>
                {profile ? 'Edit Profile' : 'Create Profile'}
              </Text>
            </Pressable>

            {profile && (
              <Pressable
                style={({ pressed }) => [
                  styles.deleteButton,
                  pressed && styles.pressed,
                ]}
                onPress={removeProfile}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator color={colors.danger} />
                ) : (
                  <Trash2 size={18} color={colors.danger} />
                )}
              </Pressable>
            )}
          </View>
        </View>

        {/* Personal Information */}

        <SectionHeader
          title="Personal Information"
          subtitle="Your personal details"
        />

        <View style={styles.infoCard}>
          <InfoRow
            icon={<UserRound size={20} color={colors.primaryLight} />}
            label="Full Name"
            value={profile?.name || 'Not set'}
          />

          <Divider />

          <InfoRow
            icon={
              <BriefcaseBusiness
                size={20}
                color={colors.primaryLight}
              />
            }
            label="Occupation"
            value={occupation}
          />

          <Divider />

          <InfoRow
            icon={<Wallet size={20} color={colors.primaryLight} />}
            label="Currency"
            value={currency}
          />

          <Divider />

          <InfoRow
            icon={<Settings size={20} color={colors.primaryLight} />}
            label="Monthly Income"
            value={`${currency} ${monthlyIncome.toLocaleString('en-US')}`}
          />
        </View>

        {/* Application */}

        <SectionHeader
          title="Application"
          subtitle="About Pocket Manager"
        />

        <View style={styles.infoCard}>
          <View style={styles.applicationRow}>
            <View style={styles.applicationIcon}>
              <Wallet size={21} color={colors.primaryLight} />
            </View>

            <View style={styles.applicationDetails}>
              <Text style={styles.applicationName}>
                Pocket Manager
              </Text>

              <Text style={styles.applicationSubtitle}>
                Personal Finance Management
              </Text>
            </View>

            <View style={styles.versionBadge}>
              <Text style={styles.versionText}>v1.0.0</Text>
            </View>
          </View>

          <Divider />

          <View style={styles.applicationRow}>
            <View style={styles.applicationIcon}>
              <ShieldCheck size={21} color="#22C55E" />
            </View>

            <View style={styles.applicationDetails}>
              <Text style={styles.applicationName}>
                Privacy & Security
              </Text>

              <Text style={styles.applicationSubtitle}>
                Your data stays on your device
              </Text>
            </View>

            <ChevronRight size={19} color={colors.textMuted} />
          </View>

          <Divider />

          <View style={styles.applicationRow}>
            <View style={styles.applicationIcon}>
              <Info size={21} color={colors.primaryLight} />
            </View>

            <View style={styles.applicationDetails}>
              <Text style={styles.applicationName}>
                About Application
              </Text>

              <Text style={styles.applicationSubtitle}>
                Offline personal finance manager
              </Text>
            </View>
          </View>
        </View>



      </ScrollView>
    </SafeAreaView>
  );
}

/* Section Header */

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

/* Information Row */

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>{icon}</View>

      <View style={styles.infoDetails}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

/* Divider */

function Divider() {
  return <View style={styles.divider} />;
}

/* Styles */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  loadingScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 14,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },

  headerText: {
    flex: 1,
  },

  heading: {
    color: colors.textPrimary,
    fontSize: 25,
    fontWeight: '800',
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: 5,
  },

  headerIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 30,
  },

  avatarWrapper: {
    position: 'relative',
    marginBottom: 15,
  },

  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: colors.surfaceLight,
    borderWidth: 3,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },

  avatarImage: {
    width: '100%',
    height: '100%',
  },

  initials: {
    color: colors.primaryLight,
    fontSize: 34,
    fontWeight: '800',
  },

  onlineIndicator: {
    position: 'absolute',
    width: 17,
    height: 17,
    borderRadius: 10,
    backgroundColor: '#22C55E',
    borderWidth: 3,
    borderColor: colors.surface,
    bottom: 5,
    right: 4,
  },

  name: {
    color: colors.textPrimary,
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
    maxWidth: '100%',
  },

  occupationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 9,
  },

  role: {
    color: colors.primaryLight,
    fontSize: 12,
    fontWeight: '600',
  },

  profileDivider: {
    width: '100%',
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 20,
  },

  profileStats: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
  },

  statItem: {
    flex: 1,
    alignItems: 'center',
  },

  statLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    marginBottom: 7,
  },

  statValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },

  statDivider: {
    width: 1,
    height: 35,
    backgroundColor: colors.border,
  },

  actions: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 22,
    width: '100%',
  },

  editButton: {
    flex: 1,
    height: 47,
    borderRadius: 13,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  editText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  deleteButton: {
    width: 48,
    height: 47,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.97 }],
  },

  sectionHeader: {
    marginBottom: 13,
  },

  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 4,
  },

  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 28,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 13,
  },

  infoIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },

  infoDetails: {
    flex: 1,
  },

  infoLabel: {
    color: colors.textSecondary,
    fontSize: 11,
  },

  infoValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 5,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 55,
  },

  applicationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
  },

  applicationIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  applicationDetails: {
    flex: 1,
  },

  applicationName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },

  applicationSubtitle: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: 5,
  },

  versionBadge: {
    backgroundColor: colors.surfaceLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },

  versionText: {
    color: colors.primaryLight,
    fontSize: 11,
    fontWeight: '700',
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },

  footerText: {
    color: colors.textMuted,
    fontSize: 10,
  },
});
