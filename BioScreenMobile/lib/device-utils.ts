import { Linking } from 'react-native';

export function getSehhatyAppLink(): string {
  return 'https://apps.apple.com/sa/app/seha/id1446089404';
}

export async function openSehhatyApp(): Promise<void> {
  const url = getSehhatyAppLink();
  const supported = await Linking.canOpenURL(url);

  if (supported) {
    await Linking.openURL(url);
  } else {
    console.error("Cannot open Sehhaty app URL");
  }
}
