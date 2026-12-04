import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { apiRequest, deviceCredentialKey } from './api';
import { clearCompletionHistory } from './completion-history';
import type { ScreeningWithDetails } from './screening-utils';

export interface MedicalProfile {
  dateOfBirth: string;
  gender: string;
  medicalConditions?: string[];
  isDiabetic: boolean;
  isHypertensive: boolean;
  isCholesterol: boolean;
  isSmoker: boolean;
  smokingDetails?: {
    amount: string;
    duration: string;
  };
  height: string;
  weight: string;
  isPregnant?: boolean;
  isSexuallyActive: boolean;
  sexualActivityDetails?: {
    partnerCount: 'single' | 'multiple';
  };
  createdAt: string;
  updatedAt: string;
  deviceBackendId?: number;
}

export interface FamilyMember extends MedicalProfile {
  id: string;
  userId: string;
  name: string;
  relationship: string;
  medicalConditions?: string[];
}

export type Screening = ScreeningWithDetails;

// Helper functions using AsyncStorage
const getUserProfile = async (userId: string): Promise<MedicalProfile | null> => {
  const data = await AsyncStorage.getItem(`user_profile_${userId}`);
  return data ? JSON.parse(data) : null;
};

const getFamilyMembers = async (userId: string): Promise<FamilyMember[]> => {
  const data = await AsyncStorage.getItem(`family_members_${userId}`);
  return data ? JSON.parse(data) : [];
};

const getAllTestKeys = async (userId: string): Promise<string[]> => {
  const data = await AsyncStorage.getItem(`tests_list_${userId}`);
  return data ? JSON.parse(data) : [];
};

const getUserScreenings = async (userId: string): Promise<Screening[]> => {
  const data = await AsyncStorage.getItem(`screenings_${userId}`);
  const rows: Screening[] = data ? JSON.parse(data) : [];
  return rows.filter(row => row.screening && Number.isInteger(row.id));
};

const getFamilyMemberScreenings = async (userId: string, memberId: string): Promise<Screening[]> => {
  const data = await AsyncStorage.getItem(`screenings_${userId}_${memberId}`);
  const rows: Screening[] = data ? JSON.parse(data) : [];
  return rows.filter(row => row.screening && Number.isInteger(row.id));
};

export const medicalStorage = {
  // User Profile
  saveUserProfile: async (userId: string, profile: Omit<MedicalProfile, 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const existingProfile = await getUserProfile(userId);

    const fullProfile: MedicalProfile = {
      ...profile,
      createdAt: existingProfile?.createdAt || now,
      updatedAt: now,
    };

    await AsyncStorage.setItem(`user_profile_${userId}`, JSON.stringify(fullProfile));
  },

  getUserProfile,

  // Family Members
  saveFamilyMember: async (userId: string, member: Omit<FamilyMember, 'id' | 'createdAt' | 'updatedAt'>): Promise<FamilyMember> => {
    const now = new Date().toISOString();
    const memberId = `${userId}_${Date.now()}`;

    const fullMember: FamilyMember = {
      ...member,
      id: memberId,
      userId,
      createdAt: now,
      updatedAt: now,
    };

    const members = await getFamilyMembers(userId);
    members.push(fullMember);

    await AsyncStorage.setItem(`family_members_${userId}`, JSON.stringify(members));
    return fullMember;
  },

  updateFamilyMember: async (userId: string, memberId: string, updates: Partial<Omit<FamilyMember, 'id' | 'userId' | 'createdAt'>>) => {
    const members = await getFamilyMembers(userId);
    const index = members.findIndex(m => m.id === memberId);

    if (index !== -1) {
      members[index] = {
        ...members[index],
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      await AsyncStorage.setItem(`family_members_${userId}`, JSON.stringify(members));
    }
  },

  deleteFamilyMember: async (userId: string, memberId: string) => {
    const members = await getFamilyMembers(userId);
    const filtered = members.filter(m => m.id !== memberId);

    await AsyncStorage.setItem(`family_members_${userId}`, JSON.stringify(filtered));
  },

  getFamilyMembers,

  // Test Results
  saveTestResult: async (userId: string, testData: any) => {
    const key = `test_${userId}_${Date.now()}`;
    await AsyncStorage.setItem(key, JSON.stringify(testData));

    const testsList = await getAllTestKeys(userId);
    testsList.push(key);
    await AsyncStorage.setItem(`tests_list_${userId}`, JSON.stringify(testsList));
  },

  getAllTestKeys,

  getTestResults: async (userId: string) => {
    const keys = await getAllTestKeys(userId);
    const results = await Promise.all(
      keys.map(async key => {
        const data = await AsyncStorage.getItem(key);
        return data ? JSON.parse(data) : null;
      })
    );
    return results.filter(Boolean);
  },

  // Onboarding
  setOnboardingComplete: async (userId: string, complete: boolean) => {
    await AsyncStorage.setItem(`onboarding_completed_${userId}`, complete.toString());
  },

  isOnboardingComplete: async (userId: string): Promise<boolean> => {
    const value = await AsyncStorage.getItem(`onboarding_completed_${userId}`);
    return value === 'true';
  },

  // Screenings Management
  saveUserScreenings: async (userId: string, screenings: Screening[]) => {
    await AsyncStorage.setItem(`screenings_${userId}`, JSON.stringify(screenings));
  },

  getUserScreenings,

  saveFamilyMemberScreenings: async (userId: string, memberId: string, screenings: Screening[]) => {
    await AsyncStorage.setItem(`screenings_${userId}_${memberId}`, JSON.stringify(screenings));
  },

  getFamilyMemberScreenings,

  // Clear all data for a user
  clearUserData: async (userId: string) => {
    const [testKeys, members] = await Promise.all([
      getAllTestKeys(userId),
      getFamilyMembers(userId),
    ]);
    await clearCompletionHistory(userId);
    await SecureStore.deleteItemAsync(deviceCredentialKey(userId));
    await AsyncStorage.multiRemove([
      `user_profile_${userId}`,
      `family_members_${userId}`,
      `tests_list_${userId}`,
      `onboarding_completed_${userId}`,
      `screenings_${userId}`,
      'completed_recommendations_user',
      'auth_token',
      ...testKeys,
      ...members.flatMap(member => [
        `screenings_${userId}_${member.id}`,
        `completed_recommendations_${member.id}`,
      ]),
    ]);
  },

  // Clear all data
  clearAllData: async () => {
    await AsyncStorage.clear();
  },

  // Backend sync uses a per-install credential; old shared-password records remain isolated.
  syncUserProfile: async (userId: string, profile: MedicalProfile) => {
    const key = deviceCredentialKey(userId);
    let credential = await SecureStore.getItemAsync(key);
    if (!credential) {
      credential = `${randomUUID()}.${randomUUID()}`;
      await SecureStore.setItemAsync(key, credential, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    }
    const [deviceId, password] = credential.split('.');
    const { id } = await apiRequest<{ id: number }>('POST', '/api/users', {
      email: `device_${deviceId}@bioscreen.local`,
      password,
      name: 'App User',
      gender: profile.gender,
      dateOfBirth: profile.dateOfBirth,
      height: profile.height,
      weight: profile.weight,
      isSmoker: profile.isSmoker,
      smokingDetails: profile.smokingDetails,
      isDiabetic: profile.isDiabetic,
      isHypertensive: profile.isHypertensive,
      isCholesterol: profile.isCholesterol,
      isSexuallyActive: profile.isSexuallyActive,
      isPregnant: profile.isPregnant,
    });
    const { createdAt, updatedAt, ...localProfile } = profile;
    await medicalStorage.saveUserProfile(userId, { ...localProfile, deviceBackendId: id });
    return id;
  },

  fetchAndSyncScreenings: async (userId: string) => {
    const profile = await medicalStorage.getUserProfile(userId);
    if (!profile) return;
    const credential = await SecureStore.getItemAsync(deviceCredentialKey(userId));
    const backendId = credential && profile.deviceBackendId
      ? profile.deviceBackendId
      : await medicalStorage.syncUserProfile(userId, profile);
    const { screenings } = await apiRequest<{ screenings: Screening[] }>(
      'GET', `/api/users/${backendId}`, undefined, userId,
    );
    await medicalStorage.saveUserScreenings(userId, screenings);
    return screenings;
  },
};
