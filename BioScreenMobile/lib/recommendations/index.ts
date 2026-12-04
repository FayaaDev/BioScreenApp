// Types
export type {
  RecommendationProfile,
  RecommendationProfileData,
  BirthDate,
  BilingualText,
  Articulation,
  Recommendation,
  RecCategory,
  GroupedRecs,
  ConditionType,
  RecommendationRule,
  AgeRange,
} from './types';

// Utils
export {
  calculateAge,
  calculateBMI,
  parseDateString,
  profileToConditions,
  toRecommendationProfile,
} from './utils';

// Processor
export { evaluateRecommendations } from './processor';

// Data (for reference/testing)
export { screeningRules } from './data/screenings';
export { counselingRules } from './data/counselings';
export { vaccinationRules } from './data/vaccinations';
