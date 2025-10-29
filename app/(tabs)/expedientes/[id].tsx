// app/(tabs)/expedientes/[id].tsx
import { Ionicons } from '@expo/vector-icons';
import { Link, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApi } from '../../../hooks/useApi';

type Archivo = {
  id?: number;
  tipo: 'requi' | 'factura' | 'otros' | string;
  nombre_original?: string;
  web_url?: string;
  tamano?: number;
};

type Expediente = {
  id: number;
  nombre_carpeta: string;
  estado: 'completo' | 'incompleto' | string;
  has_requi?: boolean | number;
  has_factura?: boolean | number;
  otros_count?: number;
  folder_link?: string | null;
  archivos?: Archivo[];

  // campos de completado manual
  completado_manual?: boolean | 0 | 1;
  completado_en?: string | null;    // ISO
  completado_nota?: string | null;
};

const Colors = {
  primary: '#6C2B8F',
  success: '#22c55e',
  warning: '#f59e0b',
  gray: '#6b7280',
  text: '#111827',
  border: '#e5e7eb',
  card: '#ffffff',
  bg: '#f8fafc',
};

const calcProgress = (x: Expediente) =>
  Number(!!x.has_requi) + Number(!!x.has_factura) + ((x.otros_count || 0) > 0 ? 1 : 0);

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const api = useApi();

  const [item, setItem] = useState<Expediente | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOne = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/expedientes/${id}`);
      setItem(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchOne();
    }, [id])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchOne();
  };

  const grouped = useMemo(() => {
    const g: Record<'requi' | 'factura' | 'otros', Archivo[]> = {
      requi: [],
      factura: [],
      otros: [],
    };
    (item?.archivos || []).forEach((a) => {
      const k = (a.tipo as any) || 'otros';
      if (k === 'requi') g.requi.push(a);
      else if (k === 'factura') g.factura.push(a);
      else g.otros.push(a); // en BD sigue siendo 'otros' (carpeta 03_RECIBOS en SharePoint)
    });
    return g;
  }, [item]);

  if (loading && !item) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }
  if (!item) return null;

  const progress = calcProgress(item);
  const pct = (progress / 3) * 100;
  const isComplete = item.estado === 'completo';
  const isManual = !!item.completado_manual;

  // formatea fecha corta si viene completado_en
  const manualDate = item.completado_en
    ? new Date(item.completado_en)
    : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: Colors.bg }}
      contentContainerStyle={{ padding: 12 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Card principal */}
      <View
        style={{
          backgroundColor: Colors.card,
          borderRadius: 14,
          padding: 14,
          borderWidth: 1,
          borderColor: Colors.border,
        }}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontWeight: '700', color: Colors.text, fontSize: 16 }} numberOfLines={1}>
            {item.nombre_carpeta}
          </Text>
          <StatusPill estado={item.estado} manual={isManual} />
        </View>

        {/* Info de completado manual (si aplica) */}
        {isManual && (
          <View
            style={{
              marginTop: 10,
              backgroundColor: '#f3e8ff',
              borderColor: '#e9d5ff',
              borderWidth: 1,
              borderRadius: 10,
              padding: 10,
              gap: 6,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
              <Text style={{ color: Colors.primary, fontWeight: '700', fontSize: 12 }}>
                Marcado como completado manualmente
              </Text>
            </View>
            {!!manualDate && (
              <Text style={{ color: Colors.text, fontSize: 12 }}>
                Fecha: {manualDate.toLocaleDateString()} {manualDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            )}
            {!!item.completado_nota && (
              <Text style={{ color: Colors.gray, fontSize: 12 }}>Nota: {item.completado_nota}</Text>
            )}
          </View>
        )}

        {/* Progreso */}
        <View style={{ marginTop: 12 }}>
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

        {/* Botones */}
        <View style={{ gap: 10, marginTop: 16 }}>
          {!!item.folder_link && (
            <ActionButton
              label="ABRIR EN SHAREPOINT"
              icon="share-social-outline"
              onPress={() => Linking.openURL(item.folder_link!)}
            />
          )}

          <Link href={{ pathname: '/expedientes/adjuntar', params: { id: String(item.id) } }} asChild>
            <ActionButton
              label={isComplete ? 'EDITAR ARCHIVOS' : 'ADJUNTAR ARCHIVOS'}
              icon={isComplete ? 'create-outline' : 'cloud-upload-outline'}
              onPress={() => {}}
            />
          </Link>
        </View>
      </View>

      {/* Listas de archivos */}
      <Section title="Requisición" empty={grouped.requi.length === 0}>
        {grouped.requi.map((f, idx) => (
          <FileRow key={`${f.web_url || idx}`} file={f} />
        ))}
      </Section>

      <Section title="Factura" empty={grouped.factura.length === 0}>
        {grouped.factura.map((f, idx) => (
          <FileRow key={`${f.web_url || idx}`} file={f} />
        ))}
      </Section>

      <Section title="Recibos" empty={grouped.otros.length === 0}>
        {grouped.otros.map((f, idx) => (
          <FileRow key={`${f.web_url || idx}`} file={f} />
        ))}
      </Section>
    </ScrollView>
  );
}

/* ---------- Subcomponentes ---------- */

function StatusPill({ estado, manual }: { estado: string; manual?: boolean }) {
  const ok = estado === 'completo';
  // manual => morado, completo normal => verde, incompleto => rojo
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

function ActionButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        height: 44,
        borderRadius: 10,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'row',
        gap: 8,
      }}
    >
      <Ionicons name={icon} size={18} color="#fff" />
      <Text style={{ color: '#fff', fontWeight: '700' }}>{label}</Text>
    </TouchableOpacity>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <View
      style={{
        marginTop: 12,
        backgroundColor: Colors.card,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: Colors.border,
      }}
    >
      <Text style={{ fontWeight: '700', color: Colors.text, marginBottom: 8 }}>{title}</Text>
      {empty ? (
        <Text style={{ color: Colors.gray, fontSize: 12 }}>Sin archivos</Text>
      ) : (
        <View style={{ gap: 10 }}>{children}</View>
      )}
    </View>
  );
}

function FileRow({ file }: { file: Archivo }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 10,
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 6,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: Colors.text }}>
          {file.nombre_original || 'Archivo'}
        </Text>
        {!!file.tamano && (
          <Text style={{ color: Colors.gray, fontSize: 12 }}>
            {(file.tamano / 1024).toFixed(0)} KB
          </Text>
        )}
      </View>

      {!!file.web_url && (
        <TouchableOpacity
          onPress={() => Linking.openURL(file.web_url!)}
          style={{
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: Colors.border,
            backgroundColor: '#f8fafc',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Ionicons name="open-outline" size={16} color={Colors.text} />
          <Text style={{ fontSize: 12, color: Colors.text }}>Ver</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
