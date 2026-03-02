import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Customer, Loan } from '@/types';
import { createPayment, getTodayDateString } from '@/lib/storage';

interface Props {
  visible: boolean;
  customer: Customer | null;
  loan: Loan | null;
  remainingAmount: number;
  remainingInstallments: number;
  onClose: () => void;
  onSaved: () => void;
}

export default function RecordPaymentModal({ visible, customer, loan, remainingAmount, remainingInstallments, onClose, onSaved }: Props) {
  const [cashAmount, setCashAmount] = useState('');
  const [onlineAmount, setOnlineAmount] = useState('');
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setCashAmount(''); setOnlineAmount(''); setPending(false); setError(''); };

  const handleSave = async () => {
    setError('');
    if (!loan || !customer) return;
    const cash = Number(cashAmount) || 0;
    const online = Number(onlineAmount) || 0;
    if (cash + online <= 0) {
      setError('Enter at least one payment amount');
      return;
    }
    const total = cash + online;
    const perInst = loan.perInstallmentAmount || 1;
    const instCovered = perInst > 0 ? Math.round(total / perInst) : 0;

    setLoading(true);
    try {
      await createPayment({
        loanId: loan.id,
        customerId: customer.id,
        areaId: loan.areaId,
        cashAmount: cash,
        onlineAmount: online,
        installmentsCovered: instCovered,
        paidDate: getTodayDateString(),
        pending,
      });
      reset();
      onSaved();
    } catch {
      setError('Failed to record payment. Please try again.');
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
            <Text style={styles.headerTitle}>Record Payment</Text>
            <TouchableOpacity onPress={handleSave} style={styles.headerBtn} disabled={loading}>
              <Ionicons name="checkmark" size={24} color={loading ? Colors.textMuted : Colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
            {customer && (
              <View style={styles.customerCard}>
                <View style={styles.idBadge}>
                  <Text style={styles.idBadgeText}>#{customer.displayId}</Text>
                </View>
                <View>
                  <Text style={styles.customerName}>{customer.name}</Text>
                  <Text style={styles.customerSub}>{customer.phone}</Text>
                </View>
              </View>
            )}

            <View style={styles.remainingCard}>
              <Text style={styles.remainingLabel}>Remaining</Text>
              <Text style={styles.remainingAmount}>₹{remainingAmount.toLocaleString('en-IN')}</Text>
              <Text style={styles.remainingSub}>{remainingInstallments} installments left</Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.red} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.label}>Cash Amount</Text>
              <TextInput
                style={styles.input}
                value={cashAmount}
                onChangeText={setCashAmount}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                autoFocus
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Online Amount</Text>
              <TextInput
                style={styles.input}
                value={onlineAmount}
                onChangeText={setOnlineAmount}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.pendingRow}>
              <View>
                <Text style={styles.pendingLabel}>Mark as Pending</Text>
                <Text style={styles.pendingHint}>Excludes from dashboard & balance</Text>
              </View>
              <Switch
                value={pending}
                onValueChange={setPending}
                trackColor={{ false: Colors.border, true: Colors.orange }}
                thumbColor={Colors.white}
              />
            </View>

            {pending && (
              <View style={styles.pendingWarning}>
                <Ionicons name="time-outline" size={14} color={Colors.orange} />
                <Text style={styles.pendingWarningText}>This payment will be marked as pending and excluded from all calculations until confirmed.</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Record Payment'}</Text>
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
  bodyContent: { padding: 16, gap: 16, paddingBottom: 40 },
  customerCard: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  idBadge: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  idBadgeText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  customerName: { fontSize: 16, fontWeight: '600', color: Colors.text },
  customerSub: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  remainingCard: {
    backgroundColor: '#FFF8E6', borderRadius: 16, padding: 20,
    alignItems: 'center', gap: 4,
  },
  remainingLabel: { fontSize: 13, color: '#E6A000', fontWeight: '500' },
  remainingAmount: { fontSize: 36, fontWeight: '700', color: '#E6A000' },
  remainingSub: { fontSize: 13, color: '#E6A000' },
  section: { gap: 8 },
  label: { fontSize: 14, fontWeight: '600', color: Colors.text },
  input: {
    backgroundColor: Colors.white, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 22, fontWeight: '500', color: Colors.text, textAlign: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  pendingRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.white, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: Colors.border,
  },
  pendingLabel: { fontSize: 14, fontWeight: '600', color: Colors.text },
  pendingHint: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  pendingWarning: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#FFF8E6', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#F5DEB3',
  },
  pendingWarningText: { fontSize: 12, color: Colors.orange, flex: 1, lineHeight: 18 },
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
