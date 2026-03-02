import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { createArea } from '@/lib/storage';

interface Props {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export default function NewAreaModal({ visible, onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [financeType, setFinanceType] = useState<'FRESH' | 'EXISTING'>('FRESH');
  const [openingBalance, setOpeningBalance] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setName(''); setFinanceType('FRESH'); setOpeningBalance(''); setError('');
  };

  const handleSave = async () => {
    setError('');
    if (!name.trim()) { setError('Please enter an area name'); return; }
    if (financeType === 'EXISTING' && (!openingBalance || isNaN(Number(openingBalance)))) {
      setError('Please enter a valid opening balance'); return;
    }
    setLoading(true);
    try {
      await createArea({
        name: name.trim(),
        financeType,
        openingBalance: financeType === 'EXISTING' ? Number(openingBalance) : 0,
      });
      reset();
      onCreated();
    } catch {
      setError('Failed to create area. Please try again.');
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
            <Text style={styles.headerTitle}>New Area</Text>
            <TouchableOpacity onPress={handleSave} style={styles.headerBtn} disabled={loading}>
              <Ionicons name="checkmark" size={24} color={loading ? Colors.textMuted : Colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.red} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.label}>Area Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Anaparthi"
                placeholderTextColor={Colors.textMuted}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Finance Type</Text>
              <View style={styles.typeRow}>
                <TouchableOpacity
                  style={[styles.typeCard, financeType === 'FRESH' && styles.typeCardActive]}
                  onPress={() => setFinanceType('FRESH')}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="star-outline" size={24} color={financeType === 'FRESH' ? Colors.primary : Colors.textMuted} />
                  <Text style={[styles.typeTitle, financeType === 'FRESH' && styles.typeTitleActive]}>Fresh Finance</Text>
                  <Text style={[styles.typeSub, financeType === 'FRESH' && styles.typeSubActive]}>Starting new</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.typeCard, financeType === 'EXISTING' && styles.typeCardActive]}
                  onPress={() => setFinanceType('EXISTING')}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="upload-outline" size={24} color={financeType === 'EXISTING' ? Colors.primary : Colors.textMuted} />
                  <Text style={[styles.typeTitle, financeType === 'EXISTING' && styles.typeTitleActive]}>Existing Finance</Text>
                  <Text style={[styles.typeSub, financeType === 'EXISTING' && styles.typeSubActive]}>Onboarding</Text>
                </TouchableOpacity>
              </View>
            </View>

            {financeType === 'EXISTING' && (
              <View style={styles.section}>
                <Text style={styles.label}>Opening Balance (BF)</Text>
                <TextInput
                  style={styles.input}
                  value={openingBalance}
                  onChangeText={setOpeningBalance}
                  placeholder="0"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                />
                <Text style={styles.hint}>This is the cash you currently have in hand. Past history will not be recalculated.</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.saveButtonText}>{loading ? 'Creating...' : 'Create Area'}</Text>
            </TouchableOpacity>
          </ScrollView>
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
  body: { flex: 1 },
  bodyContent: { padding: 20, gap: 24 },
  section: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  input: {
    backgroundColor: Colors.white, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
  },
  hint: { fontSize: 12, color: Colors.textMuted, lineHeight: 18 },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeCard: {
    flex: 1, backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    alignItems: 'center', gap: 6, borderWidth: 2, borderColor: Colors.border,
  },
  typeCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  typeTitle: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary, textAlign: 'center' },
  typeTitleActive: { color: Colors.primary },
  typeSub: { fontSize: 12, color: Colors.textMuted, textAlign: 'center' },
  typeSubActive: { color: Colors.primary },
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
