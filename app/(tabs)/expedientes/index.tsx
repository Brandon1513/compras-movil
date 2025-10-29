// app/(tabs)/expedientes/index.tsx
import { Ionicons } from '@expo/vector-icons';
import { Link, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApi } from '../../../hooks/useApi';

const Colors = {
  primary: '#6C2B8F',
  success: '#22c55e',
  warning: '#f59e0b',
  gray: '#9ca3af',
  text: '#111827',
  border: '#e5e7eb',
  card: '#ffffff',
  bg: '#f8fafc',
};

type Expediente = {
  id: number;
  nombre_carpeta: string;
  estado: 'completo' | 'incompleto' | string;
  has_requi?: number | boolean;
  has_factura?: number | boolean;
  otros_count?: number;
  folder_link?: string | null;
  completado_manual?: boolean | 0 | 1; // <-- importante
};

type Filtro = 'todos' | 'completo' | 'incompleto' | 'manual';

const calcProgress = (x: Expediente) =>
  Number(!!x.has_requi) + Number(!!x.has_factura) + ((x.otros_count || 0) > 0 ? 1 : 0);

export default function Expedientes() {
  const api = useApi();

  const [rows, setRows] = useState<Expediente[]>([]);
  const [loading, setLoading] = useState(false);
  const [firstLoad, setFirstLoad] = useState(true);

  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');

  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const fetchData = async (opts?: { force?: boolean }) => {
    if (loading && !opts?.force) return;
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (q.trim()) params.q = q.trim();
      if (filtro === 'completo' || filtro === 'incompleto') params.estado = filtro;
      if (filtro === 'manual') params.manual = '1'; // <-- filtro manual

      const res = await api.get('/expedientes', { params });
      const data: Expediente[] = res.data?.data || res.data || [];
      setRows(data);
    } finally {
      setLoading(false);
      setFirstLoad(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchData({ force: true });
    }, [])
  );

  // debounce para búsqueda/filtros
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchData(), 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, filtro]);

  const Empty = useMemo(
    () => (
      <View style={{ padding: 32, alignItems: 'center' }}>
        <Ionicons name="folder-open-outline" size={44} color={Colors.gray} />
        <Text style={{ marginTop: 8, color: Colors.gray }}>No hay expedientes</Text>
      </View>
    ),
    []
  );

  if (firstLoad && loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      {/* Search + filtros */}
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, gap: 10 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#fff',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: Colors.border,
            paddingHorizontal: 12,
            height: 44,
          }}
        >
          <Ionicons name="search" size={18} color={Colors.gray} />
          <TextInput
            placeholder="Buscar por carpeta..."
            placeholderTextColor={Colors.gray}
            style={{ flex: 1, marginLeft: 8 }}
            value={q}
            onChangeText={setQ}
            autoCorrect={false}
          />
          {!!q && (
            <TouchableOpacity onPress={() => setQ('')}>
              <Ionicons name="close-circle" size={18} color={Colors.gray} />
            </TouchableOpacity>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {(['todos', 'completo', 'incompleto', 'manual'] as const).map((opt) => (
            <FilterChip
              key={opt}
              label={labelFiltro(opt)}
              active={filtro === opt}
              onPress={() => setFiltro(opt)}
            />
          ))}
        </View>
      </View>

      <FlatList
        data={rows}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => fetchData({ force: true })} />}
        contentContainerStyle={{ padding: 12 }}
        keyExtractor={(x) => String(x.id)}
        ListEmptyComponent={Empty}
        renderItem={({ item }) => {
          const progress = calcProgress(item);
          const pct = (progress / 3) * 100;
          const isManual = !!item.completado_manual;

          return (
            <Link href={{ pathname: '/expedientes/[id]', params: { id: item.id } }} asChild>
              <TouchableOpacity
                activeOpacity={0.85}
                style={{
                  marginVertical: 6,
                  backgroundColor: Colors.card,
                  borderRadius: 14,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: Colors.border,
                  shadowColor: '#000',
                  shadowOpacity: 0.05,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 2,
                }}
              >
                {/* Header */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontWeight: '700', color: Colors.text, fontSize: 16 }} numberOfLines={1}>
                    {item.nombre_carpeta}
                  </Text>
                  <StatusPill estado={item.estado} manual={isManual} />
                </View>

                {/* Progreso */}
                <View style={{ marginTop: 10 }}>
                  <View style={{ height: 8, borderRadius: 999, backgroundColor: '#edf2f7', overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${pct}%`,
                        backgroundColor: pct === 100 ? Colors.success : Colors.warning,
                        height: '100%',
                      }}
                    />
                  </View>
                  <Text style={{ marginTop: 6, color: Colors.gray, fontSize: 12 }}>{progress}/3</Text>
                </View>

                {/* Badges */}
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                  <SmallBadge label="Requi" ok={!!item.has_requi} />
                  <SmallBadge label="Factura" ok={!!item.has_factura} />
                  <SmallBadge label="Recibos" ok={(item.otros_count || 0) > 0} />
                </View>

                {/* Actions */}
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: Colors.gray, fontSize: 12 }}>Ver detalles</Text>
                  </View>

                  {item.folder_link ? (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(item.folder_link!)}
                      hitSlop={8}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: Colors.border,
                        backgroundColor: '#f8fafc',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Ionicons name="share-social-outline" size={14} color={Colors.text} />
                      <Text style={{ fontSize: 12, color: Colors.text }}>SharePoint</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </TouchableOpacity>
            </Link>
          );
        }}
      />
    </View>
  );
}

/** Etiquetas bonitas para los filtros */
function labelFiltro(f: Filtro) {
  if (f === 'todos') return 'Todos';
  if (f === 'completo') return 'Completo';
  if (f === 'incompleto') return 'Incompleto';
  return 'Manual';
}

/** Chip de filtro simple */
function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: active ? Colors.primary : Colors.border,
        backgroundColor: active ? '#f3e8ff' : '#fff',
      }}
    >
      <Text style={{ color: active ? Colors.primary : Colors.text, fontSize: 12, fontWeight: '600' }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/** Píldora de estado (Completo / Incompleto / Completo manual) */
function StatusPill({ estado, manual }: { estado: string; manual?: boolean }) {
  const ok = estado === 'completo';
  const bg = manual ? '#f3e8ff' : ok ? '#dcfce7' : '#fee2e2';
  const fg = manual ? '#6C2B8F' : ok ? '#15803d' : '#991b1b';
  const icon = manual ? 'shield-checkmark' : ok ? 'checkmark-circle' : 'close-circle';
  const label = manual ? 'Completo (manual)' : ok ? 'Completo' : 'Incompleto';

  return (
    <View
      style={{
        backgroundColor: bg,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 4,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
      }}
    >
      <Ionicons name={icon as any} size={14} color={fg} />
      <Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{label}</Text>
    </View>
  );
}

/** Badge pequeña */
function SmallBadge({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 999,
        backgroundColor: ok ? '#ecfdf5' : '#f1f5f9',
        borderWidth: 1,
        borderColor: ok ? '#34d399' : '#e2e8f0',
      }}
    >
      <Ionicons name={ok ? 'checkmark' : 'remove'} size={12} color={ok ? '#059669' : Colors.gray} />
      <Text style={{ fontSize: 11, color: ok ? '#065f46' : Colors.gray }}>{label}</Text>
    </View>
  );
}
