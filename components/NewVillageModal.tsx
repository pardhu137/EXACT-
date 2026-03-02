import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { createVillage } from '@/lib/storage';

interface Props {
  visible: boolean;
  areaId: string;
  areaName: string;
  onClose: () => void;
  onCreated: () => void;
}

export default function NewVillageModal({ visible, areaId, areaName, onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setName(''); setError(''); };

  const handleSave = async () => {
    setError('');
    if (!name.trim()) { setError('Please enter a village name'); return; }
    setLoading(true);
    try {
      await createVillage({ areaId, name: name.trim() });
      reset();
      onCreated();
    } catch {
      setError('Failed to create village. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => { reset(); onClose(); };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.headerBtn}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Village</Text>
            <TouchableOpacity onPress={handleSave} style={styles.headerBtn} disabled={loading}>
              <Ionicons name="checkmark" size={24} color={loading ? Colors.textMuted : Colors.primary} />
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            <View style={styles.areaBadge}>
              <Ionicons name="location" size={14} color={Colors.primary} />
              <Text style={styles.areaBadgeText}>{areaName}</Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.red} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.label}>Village Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Ramavaram"
                placeholderTextColor={Colors.textMuted}
                autoFocus
              />
            </View>

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.saveButtonText}>{loading ? 'Creating...' : 'Create Village'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingTop: Platform.OS === 'ios' ? 16 : 20, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.background,
  },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '600', color: Colors.text },
  body: { padding: 20, gap: 16 },
  areaBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.primaryLight, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 20, alignSelf: 'flex-start',
  },
  areaBadgeText: { fontSize: 13, fontWeight: '500', color: Colors.primary },
  section: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  input: {
    backgroundColor: Colors.white, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
  },
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFEEEE', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#FFCCCC',
  },
  errorText: { fontSize: 13, color: Colors.red, flex: 1 },
  saveButton: {
    backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 8,
  },
  saveButtonDisabled: { opacity: 0.6 },
  saveButtonText: { color: Colors.white, fontSize: 16, fontWeight: '600' },
});
