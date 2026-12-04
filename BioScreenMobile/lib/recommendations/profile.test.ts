import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { MedicalProfile } from '../medical-storage';
import { evaluateRecommendations } from './processor';
import { parseDateString, toRecommendationProfile } from './utils';

const profile: MedicalProfile = {
  dateOfBirth: '1991-06-15',
  gender: 'female',
  height: '180',
  weight: '70',
  isDiabetic: false,
  isHypertensive: false,
  isCholesterol: false,
  isSmoker: false,
  isSexuallyActive: false,
  createdAt: '',
  updatedAt: '',
};

test('date-only input preserves the calendar date', () => {
  assert.deepEqual(parseDateString('2000-06-15'), { year: '2000', month: '6', day: '15' });
  assert.throws(() => parseDateString('2000-02-30'), /Invalid date of birth/);
});

test('the engine uses reported conditions without inventing unreported risks', () => {
  const healthy = toRecommendationProfile(profile);
  assert.equal(healthy.data.conditions.includes('physical-inactivity'), false);

  const withAnswers = toRecommendationProfile({
    ...profile,
    medicalConditions: ['sexualHistory', 'highBloodPressureReadings'],
    isCholesterol: true,
  });
  assert.equal(withAnswers.data.conditions.includes('cholesterol'), false);
  assert.equal(withAnswers.data.conditions.includes('sexual-history'), true);

  withAnswers.data.age = 35;
  const keys = evaluateRecommendations(withAnswers).groupedRecs.flatMap(group => group.recs.map(rec => rec.key));
  assert.ok(keys.includes('cervical-cancer-screening'));
});

test('cervical screening includes ages 21 through 65 and displays the same range in both languages', () => {
  const eligibleProfile = toRecommendationProfile({ ...profile, isSexuallyActive: true });

  for (const [age, eligible] of [[20, false], [21, true], [29, true], [65, true], [66, false]] as const) {
    eligibleProfile.data.age = age;
    const recommendation = evaluateRecommendations(eligibleProfile).groupedRecs
      .flatMap(group => group.recs)
      .find(rec => rec.key === 'cervical-cancer-screening');
    assert.equal(Boolean(recommendation), eligible, `eligibility at age ${age}`);
    if (recommendation) {
      assert.match(recommendation.articulation.text.en, /aged 21-65 years/);
      assert.match(recommendation.articulation.text.ar, /بين 21 و65 عامًا/);
    }
  }
});
