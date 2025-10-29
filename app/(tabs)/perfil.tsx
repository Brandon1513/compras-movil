// app/(tabs)/perfil.tsx
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors } from '../../constants/Colors';
import { useAuth } from '../../lib/auth';

export default function Perfil() {
  const { user, logout } = useAuth();

  const name  = user?.name  || 'Usuario';
  const email = user?.email || '';

  // <-- Arreglo de roles y una versión “string” para filas
  const rolesArr   = Array.isArray(user?.roles) ? user!.roles : (user?.role ? [user.role] : []);
  const rolesLabel = rolesArr.length ? rolesArr.join(', ') : '—';

  const initials =
    (name.split(' ').filter(Boolean).map(w => w[0]?.toUpperCase()).slice(0, 2).join('')) || 'U';

  const confirmLogout = () => {
    Alert.alert('Cerrar sesión', '¿Seguro que deseas salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', style: 'destructive', onPress: async () => { await logout(); } },
    ]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#f8fafc' }}
      contentContainerStyle={{ padding: 16, gap: 16 }}
    >
      {/* Card: Header de perfil */}
      <View
        style={{
          backgroundColor: '#fff',
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e5e7eb',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <View
          style={{
            width: 68,
            height: 68,
            borderRadius: 999,
            backgroundColor: '#ede9fe',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: '#ddd6fe',
          }}
        >
          <Text style={{ color: Colors.primary, fontWeight: '800', fontSize: 24 }}>
            {initials}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{ color: '#111827', fontWeight: '700', fontSize: 18 }}>
            {name}
          </Text>
          {!!email && (
            <Text style={{ color: '#6b7280', marginTop: 2 }}>{email}</Text>
          )}

          {/* Chips con todos los roles */}
          {rolesArr.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {rolesArr.map((r) => (
                <View
                  key={r}
                  style={{
                    backgroundColor: '#f1f5f9',
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderWidth: 1,
                    borderColor: '#e5e7eb',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Ionicons name="shield-checkmark-outline" size={14} color="#374151" />
                  <Text style={{ color: '#374151', fontSize: 12, fontWeight: '600' }}>{r}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* Card: datos */}
      <View
        style={{
          backgroundColor: '#fff',
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e5e7eb',
          gap: 12,
        }}
      >
        <Row icon="person-outline" label="Nombre" value={name} />
        <Row icon="mail-outline"   label="Correo" value={email || '—'} />
        <Row icon="layers-outline" label="Roles"  value={rolesLabel} />
      </View>

      {/* Cerrar sesión */}
      <TouchableOpacity
        onPress={confirmLogout}
        style={{
          backgroundColor: Colors.primary,
          height: 48,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
        }}
      >
        <Ionicons name="log-out-outline" size={18} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '800' }}>CERRAR SESIÓN</Text>
      </TouchableOpacity>

      <Text style={{ textAlign: 'center', color: '#9ca3af', marginTop: 8 }}>
        v{Constants.expoConfig?.version} · {Constants.expoConfig?.name}
      </Text>
    </ScrollView>
  );
}

/* --------- UI helpers ---------- */
function Row({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string; // mantenemos string aquí
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
      <Ionicons name={icon} size={18} color="#6b7280" />
      <Text style={{ color: '#6b7280', width: 90 }}>{label}</Text>
      <Text style={{ color: '#111827', fontWeight: '600', flex: 1 }} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}
