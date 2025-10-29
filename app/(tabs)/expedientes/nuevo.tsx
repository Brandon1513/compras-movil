import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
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
  gray: '#6b7280',
  text: '#111827',
  border: '#e5e7eb',
  card: '#ffffff',
  bg: '#f8fafc',
};

type Picked = { uri: string; name: string; type: string };
const toFile = (uri: string, name: string, type: string) =>
  ({ uri, name, type } as unknown as any);

export default function Nuevo() {
  const api = useApi();

  const [carpeta, setCarpeta] = useState('');
  const [requiList, setRequiList] = useState<Picked[]>([]);
  const [facturaList, setFacturaList] = useState<Picked[]>([]);
  const [recibos, setRecibos] = useState<Picked[]>([]);
  const [sending, setSending] = useState(false);

  const ready = useMemo(
    () =>
      carpeta.trim().length > 0 &&
      (requiList.length > 0 || facturaList.length > 0 || recibos.length > 0),
    [carpeta, requiList, facturaList, recibos]
  );

  type Target = 'requi' | 'factura' | 'recibo';

  /* ---------- helpers para agregar ---------- */
  const push = (target: Target, picked: Picked | Picked[]) => {
    const addMany = Array.isArray(picked) ? picked : [picked];
    if (target === 'requi')   setRequiList(prev => [...prev, ...addMany]);
    if (target === 'factura') setFacturaList(prev => [...prev, ...addMany]);
    if (target === 'recibo')  setRecibos(prev => [...prev, ...addMany]);
  };

  const pickFromCamera = async (target: Target) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Otorga acceso a la cámara.');
      return;
    }
    const r = await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: false });
    if (r.canceled) return;
    const a = r.assets[0];
    push(target, { uri: a.uri, name: `${target}.jpg`, type: 'image/jpeg' });
  };

  const pickFromGallery = async (target: Target) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Otorga acceso a la galería.');
      return;
    }
    const r = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      allowsEditing: false,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true, // iOS 14+; en Android se puede repetir la acción
      selectionLimit: 0,             // 0 = sin límite en iOS
    });
    if (r.canceled) return;
    const files = r.assets.map(a => ({ uri: a.uri, name: `${target}.jpg`, type: 'image/jpeg' }));
    push(target, files);
  };

  const pickFromFiles = async (target: Target) => {
    const r = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (r.canceled) return;
    const files = r.assets.map(a => ({
      uri: a.uri,
      name: a.name || target,
      type: a.mimeType || 'application/octet-stream',
    }));
    push(target, files);
  };

  const handlePick = (target: Target) => {
    const show = (handler: (i: number) => void) =>
      Platform.OS === 'ios'
        ? ActionSheetIOS.showActionSheetWithOptions(
            {
              options: ['Cancelar', 'Tomar foto', 'Galería (múltiple)', 'Archivos PDF/imagen (múltiple)'],
              cancelButtonIndex: 0,
              userInterfaceStyle: 'light',
            },
            handler
          )
        : Alert.alert(
            'Selecciona origen',
            '',
            [
              { text: 'Tomar foto', onPress: () => handler(1) },
              { text: 'Galería (múltiple)', onPress: () => handler(2) },
              { text: 'Archivos (múltiple)', onPress: () => handler(3) },
              { text: 'Cancelar', style: 'cancel' },
            ],
            { cancelable: true }
          );

    show((idx) => {
      if (idx === 1) pickFromCamera(target);
      if (idx === 2) pickFromGallery(target);
      if (idx === 3) pickFromFiles(target);
    });
  };

  /* ---------- remove ---------- */
  const removeAt = (target: Target, idx: number) => {
    if (target === 'requi')   setRequiList(prev => prev.filter((_, i) => i !== idx));
    if (target === 'factura') setFacturaList(prev => prev.filter((_, i) => i !== idx));
    if (target === 'recibo')  setRecibos(prev => prev.filter((_, i) => i !== idx));
  };

  /* ---------- submit ---------- */
  const send = async () => {
    if (!ready) {
      Alert.alert('Faltan datos', 'Escribe el nombre de la carpeta y agrega al menos un archivo.');
      return;
    }
    try {
      setSending(true);
      const form = new FormData();
      form.append('carpeta', carpeta.trim());

      requiList.forEach(f => form.append('requi[]',   toFile(f.uri, f.name, f.type)));
      facturaList.forEach(f => form.append('factura[]', toFile(f.uri, f.name, f.type)));
      recibos.forEach(f => form.append('recibos[]', toFile(f.uri, f.name, f.type)));

      await api.post('/expedientes/carga', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      Alert.alert('Listo', 'El expediente se creó correctamente.');
      setCarpeta(''); setRequiList([]); setFacturaList([]); setRecibos([]);
      router.replace('/(tabs)/expedientes');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'No se pudo subir el expediente.');
    } finally {
      setSending(false);
    }
  };

  const progress =
    (Number(requiList.length > 0) +
      Number(facturaList.length > 0) +
      Number(recibos.length > 0)) / 3;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} contentContainerStyle={{ padding: 12 }}>
      <View style={{ backgroundColor: Colors.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: Colors.border, gap: 14 }}>
        <Text style={{ color: Colors.text, fontWeight: '600' }}>Nombre de la carpeta</Text>
        <TextInput
          placeholder="Ej: EXP-2025-0002 - Proveedor ABC"
          value={carpeta}
          onChangeText={setCarpeta}
          autoCapitalize="none"
          style={{ height: 46, paddingHorizontal: 12, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, backgroundColor: '#fff' }}
        />

        <View style={{ marginTop: 6 }}>
          <View style={{ height: 8, borderRadius: 999, backgroundColor: '#edf2f7', overflow: 'hidden' }}>
            <View style={{ width: `${progress * 100}%`, backgroundColor: progress === 1 ? Colors.success : Colors.warning, height: '100%' }} />
          </View>
          <Text style={{ marginTop: 6, color: Colors.gray, fontSize: 12 }}>Progreso {Math.round(progress * 3)}/3</Text>
        </View>

        {/* Botones para agregar */}
        <BigButton label="AGREGAR REQUI (CÁMARA / GALERÍA / ARCHIVOS)"   icon="documents-outline" onPress={() => handlePick('requi')} />
        <BigButton label="AGREGAR FACTURA (CÁMARA / GALERÍA / ARCHIVOS)" icon="document-attach-outline" onPress={() => handlePick('factura')} />
        <BigButton label="AGREGAR RECIBOS (CÁMARA / GALERÍA / ARCHIVOS)" icon="add-circle-outline" onPress={() => handlePick('recibo')} outline />

        {/* Listas seleccionadas */}
        <ListGroup title={`REQUI (${requiList.length})`} files={requiList} onRemove={(i) => removeAt('requi', i)} />
        <ListGroup title={`FACTURA (${facturaList.length})`} files={facturaList} onRemove={(i) => removeAt('factura', i)} />
        <ListGroup title={`RECIBOS (${recibos.length})`} files={recibos} onRemove={(i) => removeAt('recibo', i)} />

        <TouchableOpacity
          onPress={send}
          disabled={!ready || sending}
          style={{
            height: 46, borderRadius: 10,
            backgroundColor: !ready || sending ? '#ccb3dd' : Colors.primary,
            alignItems: 'center', justifyContent: 'center',
            flexDirection: 'row', gap: 8, marginTop: 6,
          }}
        >
          {sending ? <ActivityIndicator color="#fff" /> : (<><Ionicons name="cloud-upload-outline" size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '700' }}>ENVIAR</Text></>)}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

/* ---------- UI helpers ---------- */
function BigButton({
  label, icon, onPress, outline = false,
}: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void; outline?: boolean; }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        height: 46, borderRadius: 10,
        backgroundColor: outline ? '#fff' : Colors.primary,
        borderWidth: 1, borderColor: outline ? Colors.border : Colors.primary,
        alignItems: 'center', justifyContent: 'center',
        flexDirection: 'row', gap: 8,
      }}
    >
      <Ionicons name={icon} size={18} color={outline ? Colors.text : '#fff'} />
      <Text style={{ color: outline ? Colors.text : '#fff', fontWeight: '700' }}>{label}</Text>
    </TouchableOpacity>
  );
}

function ListGroup({
  title, files, onRemove,
}: { title: string; files: Picked[]; onRemove: (index: number) => void; }) {
  if (files.length === 0) return null;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: Colors.text, fontWeight: '600' }}>{title}</Text>
      {files.map((f, i) => (
        <Chip key={`${f.uri}-${i}`} text={f.name} onRemove={() => onRemove(i)} />
      ))}
    </View>
  );
}

function Chip({ text, onRemove }: { text: string; onRemove: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, borderWidth: 1, borderColor: Colors.border, backgroundColor: '#f8fafc', paddingHorizontal: 12, paddingVertical: 8 }}>
      <Ionicons name="document-outline" size={16} color={Colors.text} />
      <Text style={{ color: Colors.text, flex: 1 }} numberOfLines={1}>{text}</Text>
      <TouchableOpacity onPress={onRemove} hitSlop={10}><Ionicons name="trash-outline" size={16} color="#991b1b" /></TouchableOpacity>
    </View>
  );
}
