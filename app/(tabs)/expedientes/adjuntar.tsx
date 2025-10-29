// app/(tabs)/expedientes/adjuntar.tsx
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors } from '../../../constants/Colors';
import { useApi } from '../../../hooks/useApi';

type PickKind = 'camera' | 'gallery' | 'file';

type RNFile = { uri: string; name: string; type: string };

// --- helpers ----
const guessMime = (name?: string, fallback = 'application/octet-stream') => {
  const n = (name || '').toLowerCase();
  if (n.endsWith('.pdf')) return 'application/pdf';
  if (n.endsWith('.jpg') || n.endsWith('.jpeg')) return 'image/jpeg';
  if (n.endsWith('.png')) return 'image/png';
  if (n.endsWith('.heic')) return 'image/heic';
  return fallback;
};

const ensureFile = (uri: string, name?: string | null, type?: string | null, defName: string): RNFile => {
  const safeName = name && name.includes('.') ? name : defName;
  const safeType = type || guessMime(safeName, 'application/octet-stream');
  return { uri, name: safeName, type: safeType };
};

export default function Adjuntar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const api = useApi();

  // Arrays para permitir múltiples archivos
  const [requi, setRequi] = useState<RNFile[]>([]);
  const [factura, setFactura] = useState<RNFile[]>([]);
  const [recibos, setRecibos] = useState<RNFile[]>([]);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [sheetMode, setSheetMode] = useState<'requi' | 'factura' | 'recibo'>('requi');

  // Limpia selección al cambiar de expediente y al desmontar
  useEffect(() => {
    setRequi([]);
    setFactura([]);
    setRecibos([]);
  }, [id]);
  useEffect(() => {
    return () => {
      setRequi([]);
      setFactura([]);
      setRecibos([]);
    };
  }, []);

  const canSend = (requi.length + factura.length + recibos.length) > 0;

  /* --------- pick helpers --------- */
  const pickFromCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Otorga acceso a la cámara.');
      return null;
    }
    const res = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    if (!res.canceled) {
      const a = res.assets[0];
      return ensureFile(a.uri, a.fileName, a.mimeType, 'camera.jpg');
    }
    return null;
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso requerido', 'Otorga acceso a la galería.');
      return null;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      quality: 0.85,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      // allowsMultipleSelection: true, // si luego quieres multi-selección
    });
    if (!res.canceled) {
      const a = res.assets[0];
      return ensureFile(a.uri, a.fileName, a.mimeType, 'gallery.jpg');
    }
    return null;
  };

  const pickFromFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'] });
    if (!res.canceled) {
      const a = res.assets[0];
      return ensureFile(a.uri, a.name, a.mimeType, 'file.pdf');
    }
    return null;
  };

  /* --------- actions from sheet --------- */
  const handlePick = async (kind: PickKind) => {
    setSheetVisible(false);
    try {
      let file: RNFile | null = null;
      if (kind === 'camera') file = await pickFromCamera();
      if (kind === 'gallery') file = await pickFromGallery();
      if (kind === 'file') file = await pickFromFile();
      if (!file) return;

      if (sheetMode === 'requi') setRequi(prev => [...prev, file!]);
      else if (sheetMode === 'factura') setFactura(prev => [...prev, file!]);
      else setRecibos(prev => [...prev, file!]);
    } catch {
      Alert.alert('Error', 'No se pudo seleccionar el archivo.');
    }
  };

  const openSheet = (mode: 'requi' | 'factura' | 'recibo') => {
    setSheetMode(mode);
    setSheetVisible(true);
  };

  const removeAt = (arrSetter: React.Dispatch<React.SetStateAction<RNFile[]>>, idx: number) =>
    arrSetter(arr => arr.filter((_, i) => i !== idx));

  /* --------- send --------- */
  const send = async () => {
    if (!canSend) {
      Alert.alert('Adjuntar', 'Debes adjuntar al menos un archivo.');
      return;
    }
    try {
      const form = new FormData();
      // Siempre como arrays en los nombres
      requi.forEach(f   => form.append('requi[]',   f as any));
      factura.forEach(f => form.append('factura[]', f as any));
      recibos.forEach(f => form.append('recibos[]', f as any));

      await api.post(`/expedientes/${id}/adjuntos`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      // Limpia selección y vuelve
      setRequi([]); setFactura([]); setRecibos([]);
      Alert.alert('Listo', 'Archivos adjuntados correctamente', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'No se pudo adjuntar');
    }
  };

  return (
    <>
      <ScrollView style={{ flex: 1, backgroundColor: '#f8fafc' }} contentContainerStyle={{ padding: 16, gap: 16 }}>
        <View style={styles.card}>
          <Text style={styles.label}>Adjuntar a expediente #{id}</Text>

          {/* REQUI */}
          <PrimaryButton
            icon="camera-outline"
            text="Agregar REQUI (cámara/galería/archivo)"
            onPress={() => openSheet('requi')}
          />
          {requi.length > 0 && (
            <View style={styles.wrapRow}>
              {requi.map((f, i) => (
                <Chip key={`rq_${i}`} text={f.name || `requi_${i + 1}`} onRemove={() => removeAt(setRequi, i)} />
              ))}
            </View>
          )}

          {/* FACTURA */}
          <PrimaryButton
            icon="document-text-outline"
            text="Agregar FACTURA (cámara/galería/archivo)"
            onPress={() => openSheet('factura')}
          />
          {factura.length > 0 && (
            <View style={styles.wrapRow}>
              {factura.map((f, i) => (
                <Chip key={`fa_${i}`} text={f.name || `factura_${i + 1}`} onRemove={() => removeAt(setFactura, i)} />
              ))}
            </View>
          )}

          {/* RECIBOS */}
          <PrimaryButton
            icon="add-outline"
            text="Agregar RECIBO (cámara/galería/archivo)"
            onPress={() => openSheet('recibo')}
          />
          {recibos.length > 0 && (
            <View style={styles.wrapRow}>
              {recibos.map((f, i) => (
                <Chip key={`rc_${i}`} text={f.name || `recibo_${i + 1}`} onRemove={() => removeAt(setRecibos, i)} />
              ))}
            </View>
          )}
        </View>

        <TouchableOpacity
          disabled={!canSend}
          onPress={send}
          style={[styles.sendBtn, !canSend && { opacity: 0.6 }]}
        >
          <Ionicons name="cloud-upload-outline" size={18} color="#fff" />
          <Text style={styles.sendText}>ENVIAR</Text>
        </TouchableOpacity>
      </ScrollView>

      <OptionSheet
        visible={sheetVisible}
        mode={sheetMode}
        onClose={() => setSheetVisible(false)}
        onPick={handlePick}
      />
    </>
  );
}

/* ---------- UI helpers ---------- */

function PrimaryButton({
  icon,
  text,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.primaryBtn}>
      <Ionicons name={icon} size={18} color="#fff" />
      <Text style={styles.primaryText}>{text}</Text>
    </TouchableOpacity>
  );
}

function Chip({ text, onRemove }: { text: string; onRemove: () => void }) {
  return (
    <View style={styles.chip}>
      <Text style={{ color: '#111827' }} numberOfLines={1}>{text}</Text>
      <Pressable onPress={onRemove} hitSlop={8} style={{ marginLeft: 6 }}>
        <Ionicons name="close-circle" size={18} color="#6b7280" />
      </Pressable>
    </View>
  );
}

function OptionSheet({
  visible,
  mode,
  onClose,
  onPick,
}: {
  visible: boolean;
  mode: 'requi' | 'factura' | 'recibo';
  onClose: () => void;
  onPick: (k: PickKind) => void;
}) {
  const title = mode === 'requi' ? 'REQUI' : mode === 'factura' ? 'FACTURA' : 'RECIBO';

  const options: { icon: keyof typeof Ionicons.glyphMap; label: string; key: PickKind }[] = [
    { icon: 'camera-outline',  label: 'Cámara',  key: 'camera'  },
    { icon: 'images-outline',  label: 'Galería', key: 'gallery' },
    { icon: 'document-outline',label: 'Archivo', key: 'file'    },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose}>
        <Pressable style={styles.sheetCard} onPress={() => {}}>
          <Text style={styles.sheetTitle}>Selecciona ({title})</Text>
          {options.map(o => (
            <TouchableOpacity key={o.key} style={styles.sheetItem} onPress={() => onPick(o.key)}>
              <Ionicons name={o.icon} size={18} color="#111827" />
              <Text style={styles.sheetItemText}>{o.label}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={[styles.sheetItem, { justifyContent: 'center' }]} onPress={onClose}>
            <Text style={[styles.sheetItemText, { color: Colors.primary, fontWeight: '700' }]}>Cancelar</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/* ---------- styles ---------- */

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    gap: 12,
  },
  label: { color: '#6b7280', marginBottom: 6 },
  primaryBtn: {
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryText: { color: '#fff', fontWeight: '800' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    maxWidth: '100%',
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sendBtn: {
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  sendText: { color: '#fff', fontWeight: '800' },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    padding: 24,
    justifyContent: 'flex-end',
  },
  sheetCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 4 },
  sheetTitle: { fontWeight: '700', color: '#111827', marginBottom: 8, fontSize: 16 },
  sheetItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  sheetItemText: { color: '#111827', fontSize: 15 },
});
