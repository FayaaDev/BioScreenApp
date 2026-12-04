import { beforeEach, expect, mock, test } from 'bun:test';

const storage = new Map();
mock.module('@react-native-async-storage/async-storage', () => ({
  default: {
    getAllKeys: async () => [...storage.keys()],
    getItem: async key => storage.get(key) ?? null,
    setItem: async (key, value) => { storage.set(key, value); },
    removeItem: async key => { storage.delete(key); },
    multiGet: async keys => keys.map(key => [key, storage.get(key) ?? null]),
    multiSet: async entries => {
      for (const [key, value] of entries) storage.set(key, value);
    },
    multiRemove: async keys => {
      for (const key of keys) storage.delete(key);
    },
  },
}));

const { clearCompletionHistory, isCompletionCurrent, readCompletions, recordCompletion } =
  await import('./completion-history');
const { vaccinationRules } = await import('./recommendations');
const { ruleToRecommendation } = await import('./recommendations/processor');
const rec = ruleToRecommendation(vaccinationRules.find(rule => rule.key === 'influenza-vaccination'));
const categoryName = { en: 'Vaccinations', ar: 'التطعيمات' };

beforeEach(() => storage.clear());

test('sign-out clears history for the owner only', async () => {
  await recordCompletion('owner-a', 'user', rec, categoryName);
  await recordCompletion('owner-b', 'user', rec, categoryName);
  expect(await readCompletions('owner-a', 'user')).toHaveLength(1);
  await clearCompletionHistory('owner-a');
  expect(await readCompletions('owner-a', 'user')).toEqual([]);
  expect(await readCompletions('owner-b', 'user')).toHaveLength(1);
});

test('influenza becomes due again on its annual anniversary', () => {
  const completion = { rec, categoryName, completedAt: '2025-01-15T12:00:00.000Z' };
  expect(isCompletionCurrent(completion, new Date('2026-01-15T11:59:59.999Z'))).toBe(true);
  expect(isCompletionCurrent(completion, new Date('2026-01-15T12:00:00.000Z'))).toBe(false);
});

test('only legacy records with a known owner are migrated, without guessing a date', async () => {
  storage.set('completed_recommendations_owner-a_member', JSON.stringify([rec.key]));
  storage.set('completed_recommendations_user', JSON.stringify([rec.key]));
  expect(await readCompletions('owner-b', 'user')).toEqual([]);
  const [migrated] = await readCompletions('owner-a', 'owner-a_member');
  expect(migrated.rec.key).toBe(rec.key);
  expect(migrated.completedAt).toBeNull();
  expect(await readCompletions('owner-a', 'owner-a_member')).toHaveLength(1);
});
