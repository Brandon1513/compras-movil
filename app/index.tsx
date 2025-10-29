// app/index.tsx
import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useAuth } from '../lib/auth';

export default function Index() {
  const { token, ready } = useAuth();
  if (!ready) return <View />;          // pequeño splash en lo que carga AsyncStorage
  return <Redirect href={token ? '/(tabs)/expedientes' : '/(auth)/login'} />;
}
