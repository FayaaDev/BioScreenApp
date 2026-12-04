import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const API_BASE_URL = Constants.expoConfig?.extra?.apiUrl ||
  (__DEV__ ? 'http://localhost:5000' : 'https://bakkerapp.com');

export function deviceCredentialKey(ownerId: string) {
  return `bakker_device_${ownerId}`;
}

export async function apiRequest<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  endpoint: string,
  data?: unknown,
  ownerId?: string,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (ownerId) {
    const credential = await SecureStore.getItemAsync(deviceCredentialKey(ownerId));
    if (!credential) throw new Error('This profile is not connected to the server.');
    headers.Authorization = `Bearer ${credential}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: data === undefined ? undefined : JSON.stringify(data),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`API request failed (${response.status})`);
    return await response.json() as T;
  } finally {
    clearTimeout(timeout);
  }
}
