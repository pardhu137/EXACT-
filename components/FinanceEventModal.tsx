import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, Alert, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { createFinanceEvent } from '@/lib/storage';

type EventType = 'EXPENSE' | 'CAPITAL' | 'ADJUSTMENT';

interface Props {
  visible: boolean;
  areaId: string;
  type: EventType;
  onClose: () => void;
  onSaved: () => void;
}

const typeConfig: Record<EventType, { title: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  EXPENSE: { title: 'Add Expense', icon: 'remove-circle-outline', color: Colors.red },
  CAPITAL: { title: 'Add Capital', icon: 'add-circle-outline', color: Colors.primary },
  ADJUSTMENT: { title: 'Adjustment', icon: 'pencil-outline', color: Colors.blue },
};

export default function FinanceEventModal({ visible, areaId, type, onClose, onSaved }: Props) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const config = typeConfig[type];

  const reset = () => { setAmount(''); setNote(''); };

  const handleSave = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      Alert.alert('Error', 'Enter a valid amount');
      return;
    }
    setLoading(true);
    try {
      await createFinanceEvent({ areaId, type, amount: Number(amount), note: note.trim() || undefined });
      reset();
      onSaved();
    } catch {
      Alert.alert('Error', 'Failed to save');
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
            <Text style={styles.headerTitle}>{config.title}</Text>
            <TouchableOpacity onPress={handleSave} style={styles.headerBtn} disabled={loading}>
              <Ionicons name="checkmark" size={24} color={Colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
            <View style={styles.amountContainer}>
              <Ionicons name={config.icon} size={32} color={config.color} />
              <TextInput
                style={[styles.amountInput, { color: config.color }]}
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                autoFocus
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Note (optional)</Text>
              <TextInput
                style={styles.input}
                value={note}
                onChangeText={setNote}
                placeholder="Add a note..."
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={2}
              />
            </View>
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
  bodyContent: { padding: 20, gap: 20, paddingBottom: 40 },
  amountContainer: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 24,
    alignItems: 'center', gap: 12,
  },
  amountInput: {
    fontSize: 40, fontWeight: '700', textAlign: 'center', width: '100%',
  },
  section: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  input: {
    backgroundColor: Colors.white, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
  },
});
