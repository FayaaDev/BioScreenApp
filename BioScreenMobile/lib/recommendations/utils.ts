/**
 * Recommendation Engine Utility Functions
 * Profile computation and condition mapping
 */

import { BirthDate, ConditionType, RecommendationProfile, RecommendationProfileData } from './types';
import { MedicalProfile } from '../medical-storage';
import { isValid, parseISO } from 'date-fns';

/**
 * Calculate age from birth date
 */
export function calculateAge(birthDate: BirthDate): number {
  const today = new Date();
  const birth = new Date(
    parseInt(birthDate.year),
    parseInt(birthDate.month) - 1, // Months are 0-indexed
    parseInt(birthDate.day)
  );
  
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  
  return Math.max(0, age); // Ensure non-negative age
}

/**
 * Calculate BMI from height (cm) and weight (kg)
 */
export function calculateBMI(heightCm: string, weightKg: string): number {
  const height = parseFloat(heightCm);
  const weight = parseFloat(weightKg);
  
  if (isNaN(height) || isNaN(weight) || height <= 0 || weight <= 0) {
    return 0;
  }
  
  // BMI = weight (kg) / height (m)²
  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);
  
  return Math.round(bmi * 10) / 10; // Round to 1 decimal place
}

/**
 * Parse date string (YYYY-MM-DD or similar) to BirthDate object
 */
export function parseDateString(dateStr: string): BirthDate {
  const date = parseISO(dateStr);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !isValid(date)) {
    throw new Error('Invalid date of birth');
  }
  return {
    day: date.getDate().toString(),
    month: (date.getMonth() + 1).toString(),
    year: date.getFullYear().toString(),
  };
}

/**
 * Convert MedicalProfile to Bakker conditions array
 */
export function profileToConditions(
  profile: MedicalProfile,
  bmi: number
): ConditionType[] {
  const conditions: ConditionType[] = [];

  const answers = profile.medicalConditions ?? [];
  if (answers.includes('physical-inactivity')) conditions.push('physical-inactivity');

  // Smoking
  if (profile.isSmoker || answers.includes('tobaccoSmoking')) {
    conditions.push('smoking');
  }

  // Weight-based conditions
  if (bmi >= 30) {
    conditions.push('obesity');
    conditions.push('overweight'); // Obesity implies overweight
  } else if (bmi >= 25) {
    conditions.push('overweight');
  }

  // Medical conditions
  if (profile.isHypertensive || answers.includes('hypertension')) {
    conditions.push('hypertension');
  }

  if (profile.isDiabetic || answers.includes('diabetes')) {
    conditions.push('diabetes-mellitus');
  }

  if (profile.isCholesterol && !answers.includes('highBloodPressureReadings')) {
    conditions.push('cholesterol');
  }

  // Sexual history
  if (profile.isSexuallyActive || answers.includes('sexualHistory')) {
    conditions.push('sexual-history');
  }

  // Pregnancy
  if (profile.isPregnant) {
    conditions.push('pregnant');
  }

  return conditions;
}

/**
 * Convert MedicalProfile to RecommendationProfile format
 */
export function toRecommendationProfile(profile: MedicalProfile): RecommendationProfile {
  const gender = profile.gender?.toLowerCase();
  if (gender !== 'male' && gender !== 'female') throw new Error('Missing profile gender');
  const birthDate = parseDateString(profile.dateOfBirth);
  const age = calculateAge(birthDate);
  const bmi = calculateBMI(profile.height, profile.weight);
  const conditions = profileToConditions(profile, bmi);

  const data: RecommendationProfileData = {
    gender,
    birthDate,
    height: profile.height,
    weight: profile.weight,
    conditions,
    age,
    bmi,
  };

  return {
    version: 'v1',
    data,
  };
}
