import { useEffect } from 'react';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LoaderScreen, Colors } from 'react-native-ui-lib';
import { medicalStorage } from '../lib/medical-storage';

const INTRO_STORAGE_KEY = 'intro_completed';

// RTL initialization is now handled in _layout.tsx after language is loaded

export default function Index() {
  useEffect(() => {
    const checkAuthAndIntro = async () => {
      // First check if intro has been completed
      const introCompleted = await AsyncStorage.getItem(INTRO_STORAGE_KEY);
      if (introCompleted !== 'true') {
        router.replace('/intro');
        return;
      }

      const userId = await AsyncStorage.getItem('local_user_id');
      if (userId && await medicalStorage.isOnboardingComplete(userId) &&
          await medicalStorage.getUserProfile(userId)) {
        router.replace('/(tabs)');
      } else {
        router.replace('/onboarding');
      }
    };
    checkAuthAndIntro();
  }, []);

  return (
    <LoaderScreen color={Colors.primary} />
  );
}
