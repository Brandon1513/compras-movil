// app/(tabs)/_layout.tsx
import { Ionicons } from '@expo/vector-icons';
import { Tabs, router } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from '../../lib/auth';

export default function TabsLayout(){
  const { token, ready } = useAuth();

  useEffect(() => {
    if (ready && !token) {
      // si se cierra sesión, te saca del stack de Tabs
      router.replace('/(auth)/login');
    }
  }, [ready, token]);

  // mientras carga el auth no pintes Tabs
  if (!ready) return null;
  return (
    <Tabs screenOptions={{ headerTitleAlign:'center' }}>
      <Tabs.Screen name="expedientes/index" options={{
        title:'Expedientes',
        tabBarIcon:({color,size})=><Ionicons name="folder-outline" color={color} size={size}/>
      }}/>
      <Tabs.Screen name="expedientes/nuevo" options={{
        title:'Nuevo',
        tabBarIcon:({color,size})=><Ionicons name="add-circle-outline" color={color} size={size}/>
      }}/>
      <Tabs.Screen name="perfil" options={{
        title:'Perfil',
        tabBarIcon:({color,size})=><Ionicons name="person-outline" color={color} size={size}/>
      }}/>
      {/* Ocultas de tabs pero navegables */}
      <Tabs.Screen name="expedientes/[id]" options={{ href:null, title:'Detalle' }}/>
      <Tabs.Screen name="expedientes/adjuntar" options={{ href:null, title:'Adjuntar' }}/>
    </Tabs>
  );
}
