
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Image,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ArrowLeft,
  Save,
  Camera,
  UserRound,
  BriefcaseBusiness,
  Wallet,
  CircleUserRound,
  X,
} from 'lucide-react-native';

import { launchImageLibrary } from 'react-native-image-picker';

import colors from '../../theme/colors';

import {
  getProfile,
  addProfile,
  updateProfile,
  ProfileInput,
} from '../../database/repositories/profileRepository';

type Props = {
  navigation: any;
};

export default function EditProfile({ navigation }: Props) {
  const [profileId, setProfileId] = useState<number | null>(null);

  const [name, setName] = useState('');
  const [occupation, setOccupation] = useState('');
  const [currency, setCurrency] = useState('LKR');
  const [income, setIncome] = useState('0');
  const [image, setImage] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const profile = await getProfile();

        if (profile && active) {
          setProfileId(profile.id);
          setName(profile.name || '');
          setOccupation(profile.occupation || '');
          setCurrency(profile.currency || 'LKR');
          setIncome(String(profile.monthly_income ?? 0));
          setImage(profile.profile_image || null);
        }
      } catch (error) {
        Alert.alert(
          'Error',
          error instanceof Error
            ? error.message
            : 'Could not load profile.',
        );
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
  }, []);

  /* Select Profile Picture */

  const selectImage = async () => {
    try {
      const response = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        maxWidth: 1000,
        maxHeight: 1000,
      });

      if (response.didCancel) return;

      if (response.errorCode) {
        Alert.alert(
          'Image Error',
          response.errorMessage || 'Could not select image.',
        );
        return;
      }

      const uri = response.assets?.[0]?.uri;

      if (uri) {
        setImage(uri);
      }
    } catch (error) {
      Alert.alert(
        'Error',
        'Unable to open image gallery.',
      );
    }
  };

  /* Remove Selected Picture */

  const removeImage = () => {
    Alert.alert(
      'Remove Profile Picture',
      'Do you want to remove your current profile picture?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => setImage(null),
        },
      ],
    );
  };

  /* Save Profile */

  const saveProfile = async () => {
    const cleanName = name.trim();
    const cleanOccupation = occupation.trim();
    const cleanCurrency = currency.trim().toUpperCase();
    const amount = Number(income);

    if (!cleanName) {
      Alert.alert('Required Field', 'Please enter your full name.');
      return;
    }

    if (!cleanOccupation) {
      Alert.alert('Required Field', 'Please enter your occupation.');
      return;
    }

    if (!/^[A-Z]{3}$/.test(cleanCurrency)) {
      Alert.alert(
        'Invalid Currency',
        'Please enter a valid 3-letter currency code, such as LKR.',
      );
      return;
    }

    if (!income.trim() || !Number.isFinite(amount) || amount < 0) {
      Alert.alert(
        'Invalid Income',
        'Please enter a valid monthly income.',
      );
      return;
    }

    const profileData: ProfileInput = {
      name: cleanName,
      occupation: cleanOccupation,
      currency: cleanCurrency,
      monthly_income: amount,
      profile_image: image,
    };

    try {
      setSaving(true);

      if (profileId === null) {
        await addProfile(profileData);
      } else {
        await updateProfile(profileId, profileData);
      }

      Alert.alert(
        'Profile Saved',
        'Your profile has been saved successfully.',
        [
          {
            text: 'Done',
            onPress: () => navigation.goBack(),
          },
        ],
      );
    } catch (error) {
      Alert.alert(
        'Save Failed',
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <StatusBar barStyle="light-content" />

        <ActivityIndicator
          size="large"
          color={colors.primaryLight}
        />

        <Text style={styles.loadingText}>
          Loading profile...
        </Text>
      </SafeAreaView>
    );
  }

  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}

        <View style={styles.header}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft
              size={21}
              color={colors.textPrimary}
            />
          </Pressable>

          <View style={styles.headerText}>
            <Text style={styles.title}>
              Edit Profile
            </Text>

            <Text style={styles.subtitle}>
              Update your personal information
            </Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >

          {/* Profile Photo Section */}

          <View style={styles.photoSection}>
            <Text style={styles.sectionTitle}>
              Profile Picture
            </Text>

            <Text style={styles.sectionSubtitle}>
              Add a photo to personalize your account
            </Text>

            <View style={styles.photoWrapper}>
              <View style={styles.photoContainer}>
                {image ? (
                  <Image
                    source={{ uri: image }}
                    style={styles.photo}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={styles.photoInitials}>
                    {initials || (
                      <UserRound
                        size={43}
                        color={colors.primaryLight}
                      />
                    )}
                  </Text>
                )}
              </View>

              <Pressable
                style={styles.cameraButton}
                onPress={selectImage}
              >
                <Camera size={17} color="#FFFFFF" />
              </Pressable>
            </View>

            <Text style={styles.photoName}>
              {name.trim() || 'Your Profile'}
            </Text>

            <View style={styles.photoActions}>
              <Pressable
                style={styles.changePhotoButton}
                onPress={selectImage}
              >
                <Camera size={15} color={colors.primaryLight} />

                <Text style={styles.changePhotoText}>
                  {image ? 'Change Photo' : 'Choose Photo'}
                </Text>
              </Pressable>

              {image && (
                <Pressable
                  style={styles.removePhotoButton}
                  onPress={removeImage}
                >
                  <X size={15} color={colors.danger} />

                  <Text style={styles.removePhotoText}>
                    Remove
                  </Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Personal Details */}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Personal Details
            </Text>

            <Text style={styles.sectionSubtitle}>
              Tell us a little about yourself
            </Text>
          </View>

          <View style={styles.formCard}>

            {/* Full Name */}

            <FormField
              label="Full Name"
              icon={<UserRound size={19} color={colors.primaryLight} />}
            >
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter your full name"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                maxLength={60}
                autoCapitalize="words"
                returnKeyType="next"
              />
            </FormField>

            <View style={styles.fieldDivider} />

            {/* Occupation */}

            <FormField
              label="Occupation"
              icon={
                <BriefcaseBusiness
                  size={19}
                  color={colors.primaryLight}
                />
              }
            >
              <TextInput
                value={occupation}
                onChangeText={setOccupation}
                placeholder="Student, Employee, Developer..."
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                maxLength={50}
                autoCapitalize="words"
                returnKeyType="next"
              />
            </FormField>

          </View>

          {/* Financial Information */}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Financial Information
            </Text>

            <Text style={styles.sectionSubtitle}>
              Set your preferred financial details
            </Text>
          </View>

          <View style={styles.formCard}>

            {/* Currency */}

            <FormField
              label="Currency Code"
              icon={<Wallet size={19} color={colors.primaryLight} />}
            >
              <TextInput
                value={currency}
                onChangeText={setCurrency}
                placeholder="LKR"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                autoCapitalize="characters"
                maxLength={3}
                returnKeyType="next"
              />

              <Text style={styles.fieldHint}>
                Example: LKR, USD, EUR
              </Text>
            </FormField>

            <View style={styles.fieldDivider} />

            {/* Monthly Income */}

            <FormField
              label="Monthly Income"
              icon={
                <CircleUserRound
                  size={19}
                  color={colors.primaryLight}
                />
              }
            >
              <TextInput
                value={income}
                onChangeText={setIncome}
                keyboardType="decimal-pad"
                placeholder="Enter monthly income"
                placeholderTextColor={colors.textMuted}
                style={styles.input}
                returnKeyType="done"
              />

              <Text style={styles.fieldHint}>
                Your regular monthly income amount
              </Text>
            </FormField>

          </View>

          {/* Save Button */}

          <Pressable
            disabled={saving}
            onPress={saveProfile}
            style={({ pressed }) => [
              styles.saveButton,
              (saving || pressed) && styles.saveButtonPressed,
            ]}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Save size={19} color="#FFFFFF" />

                <Text style={styles.saveText}>
                  Save Changes
                </Text>
              </>
            )}
          </Pressable>

          <Text style={styles.footerText}>
            Your profile information is stored locally on your device.
          </Text>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* Reusable Form Field */

function FormField({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.formField}>
      <View style={styles.fieldHeader}>
        {icon}

        <Text style={styles.label}>
          {label}
        </Text>
      </View>

      {children}
    </View>
  );
}

/* Styles */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  keyboardContainer: {
    flex: 1,
  },

  loadingScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  loadingText: {
    color: colors.textSecondary,
    marginTop: 14,
    fontSize: 13,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 13,
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  headerText: {
    flex: 1,
  },

  title: {
    color: colors.textPrimary,
    fontSize: 21,
    fontWeight: '800',
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: 23,
    paddingBottom: 45,
  },

  photoSection: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginBottom: 28,
  },

  sectionHeader: {
    marginBottom: 14,
  },

  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },

  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: 5,
  },

  photoWrapper: {
    position: 'relative',
    marginTop: 20,
  },

  photoContainer: {
    width: 112,
    height: 112,
    borderRadius: 60,
    backgroundColor: colors.surfaceLight,
    borderWidth: 3,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  photo: {
    width: '100%',
    height: '100%',
  },

  photoInitials: {
    color: colors.primaryLight,
    fontSize: 34,
    fontWeight: '800',
  },

  cameraButton: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },

  photoName: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 15,
  },

  photoActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },

  changePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },

  changePhotoText: {
    color: colors.primaryLight,
    fontSize: 11,
    fontWeight: '700',
  },

  removePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1,
    borderColor: colors.border,
  },

  removePhotoText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: '700',
  },

  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 27,
  },

  formField: {
    paddingVertical: 15,
  },

  fieldHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 11,
  },

  label: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },

  input: {
    backgroundColor: colors.surfaceLight,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    color: colors.textPrimary,
    fontSize: 14,
    minHeight: 47,
  },

  fieldHint: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 7,
  },

  fieldDivider: {
    height: 1,
    backgroundColor: colors.border,
  },

  saveButton: {
    minHeight: 53,
    backgroundColor: colors.primary,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 2,
  },

  saveButtonPressed: {
    opacity: 0.7,
  },

  saveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },

  footerText: {
    color: colors.textMuted,
    fontSize: 10,
    textAlign: 'center',
    marginTop: 17,
    lineHeight: 16,
  },
});
