import AsyncStorage from '@react-native-async-storage/async-storage';
import { addYears } from 'date-fns';
import type { RecCategory, Recommendation } from './recommendations/types';
import { screeningRules, counselingRules, vaccinationRules } from './recommendations';
import { ruleToRecommendation } from './recommendations/processor';

type Completion = {
  categoryName: RecCategory['name'];
  rec: Recommendation;
  completedAt: string | null;
};

const categoryNames: Record<RecCategory['key'], RecCategory['name']> = {
  screening: { en: 'Screenings', ar: 'الفحوصات' },
  counseling: { en: 'Counselings', ar: 'المشورات' },
  vaccination: { en: 'Vaccinations', ar: 'التطعيمات' },
};

const personPrefix = (ownerId: string, personId: string) =>
  `completion_history_${ownerId}:${personId}:`;

export async function readCompletions(ownerId: string, personId: string) {
  const prefix = personPrefix(ownerId, personId);
  // Old main-profile records had no owner. Only migrate family IDs that encode the owner.
  if (personId.startsWith(`${ownerId}_`)) {
    const legacyKey = `completed_recommendations_${personId}`;
    const legacy = await AsyncStorage.getItem(legacyKey);
    if (legacy) {
      const keys: string[] = JSON.parse(legacy);
      const rules = [...screeningRules, ...counselingRules, ...vaccinationRules];
      const entries: [string, string][] = [];
      const unknownKeys: string[] = [];
      for (const key of new Set(keys)) {
        const rule = rules.find(candidate => candidate.key === key);
        if (!rule) {
          unknownKeys.push(key);
          continue;
        }
        const rec = ruleToRecommendation(rule);
        entries.push([
          `${prefix}${key}:legacy`,
          JSON.stringify({ rec, categoryName: categoryNames[rec.category], completedAt: null } satisfies Completion),
        ]);
      }
      if (entries.length > 0) await AsyncStorage.multiSet(entries);
      if (unknownKeys.length > 0) await AsyncStorage.setItem(legacyKey, JSON.stringify(unknownKeys));
      else await AsyncStorage.removeItem(legacyKey);
    }
  }
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
  const entries = await AsyncStorage.multiGet(keys);
  return entries.flatMap(([id, value]) =>
    value ? [{ id, ...JSON.parse(value) as Completion }] : [],
  ).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
}

export async function recordCompletion(ownerId: string, personId: string, rec: Recommendation, categoryName: RecCategory['name']) {
  const completedAt = new Date().toISOString();
  await AsyncStorage.setItem(
    `${personPrefix(ownerId, personId)}${rec.key}:${completedAt}`,
    JSON.stringify({ rec, categoryName, completedAt } satisfies Completion),
  );
}

export function removeCompletion(id: string) {
  return AsyncStorage.removeItem(id);
}

export async function clearCompletionHistory(ownerId: string) {
  const prefix = `completion_history_${ownerId}:`;
  const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
  await AsyncStorage.multiRemove(keys);
}

export function isCompletionCurrent(completion: Completion, now = new Date()) {
  // shortcut: only influenza has an explicitly configured recurrence; add other intervals after clinical review.
  if (completion.rec.key !== 'influenza-vaccination') return true;
  return completion.completedAt !== null &&
    now < addYears(new Date(completion.completedAt), 1);
}
