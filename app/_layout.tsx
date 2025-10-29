import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { AuthProvider, useAuth } from '../lib/auth';
// (opcional) StatusBar para eliminar parpadeos de fondo
import { StatusBar } from 'expo-status-bar';

function Gate() {
  const { token, ready } = useAuth();

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent:'center', alignItems:'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {token ? (
        // navega a tabs si hay token
        <Stack.Screen name="(tabs)" />
      ) : (
        // muestra grupo de auth si no hay token
        <Stack.Screen name="(auth)" />
      )}
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" translucent />
      <Gate />
      <Toast />{/* montado una sola vez */}
    </AuthProvider>
  );
}
