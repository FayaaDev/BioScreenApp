/**
 * Bakker Recommendation Engine
 * Generates health recommendations based on user profile using Bakker engine rules
 */

import { MedicalProfile } from './medical-storage';
import {
  toRecommendationProfile,
  evaluateRecommendations,
  GroupedRecs,
  RecommendationProfile,
} from './recommendations';

export interface EngineInput {
  profile: MedicalProfile;
  // Add other inputs as needed (e.g. current date, location)
}

// Re-export Bakker types for external use
export type { GroupedRecs, RecommendationProfile };
export type { Recommendation, RecCategory, BilingualText, Articulation } from './recommendations';

export interface EngineOutput {
  groupedRecs: GroupedRecs;
  recommendationProfile: RecommendationProfile;
}

/**
 * Bakker Recommendation Engine
 * Evaluates user profile and returns grouped recommendations
 */
export const RecommendationEngine = {
  /**
   * Generate recommendations based on user profile
   */
  evaluate: async (input: EngineInput): Promise<EngineOutput> => {
    // Convert MedicalProfile to RecommendationProfile format
    const recommendationProfile = toRecommendationProfile(input.profile);

    // Evaluate recommendations using Bakker engine
    const groupedRecs = evaluateRecommendations(recommendationProfile);

    return {
      groupedRecs,
      recommendationProfile,
    };
  },
};
