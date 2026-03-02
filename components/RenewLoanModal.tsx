import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Customer, Loan } from '@/types';
import { renewLoan } from '@/lib/storage';

interface Props {
  visible: boolean;
  customer: Customer | null;
  activeLoan: Loan | null;
  onClose: () => void;
  onRenewed: () => void;
}

export default function RenewLoanModal({ visible, customer, activeLoan, onClose, onRenewed }: Props) {
  const [loanAmount, setLoanAmount] = useState('');
  const [totalPayable, setTotalPayable] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const reset = () => { setLoanAmount(''); setTotalPayable(''); setTotalInstallments(''); setError(''); };

  const handleSave = async () => {
    setError('');
    if (!activeLoan || !customer) return;
    if (!loanAmount || isNaN(Number(loanAmount)) || Number(loanAmount) <= 0) {
      setError('Enter a valid loan amount'); return;
    }
    if (!totalPayable || isNaN(Number(totalPayable)) || Number(totalPayable) <= 0) {
      setError('Enter a valid total payable amount'); return;
    }
    if (!totalInstallments || isNaN(Number(totalInstallments)) || Number(totalInstallments) <= 0) {
      setError('Enter a valid number of installments'); return;
    }

    setLoading(true);
    try {
      await renewLoan({
        existingLoanId: activeLoan.id,
        customerId: customer.id,
        areaId: activeLoan.areaId,
        principalGiven: Number(loanAmount),
        totalPayable: Number(totalPayable),
        totalInstallments: Number(totalInstallments),
      });
      reset();
      onRenewed();
    } catch {
      setError('Failed to renew loan. Please try again.');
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
            <Text style={styles.headerTitle}>Renew Loan</Text>
            <TouchableOpacity onPress={handleSave} style={styles.headerBtn} disabled={loading}>
              <Ionicons name="checkmark" size={24} color={loading ? Colors.textMuted : Colors.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
            {customer && (
              <View style={styles.customerBadge}>
                <Ionicons name="refresh" size={16} color={Colors.primary} />
                <Text style={styles.customerBadgeText}>{customer.name}</Text>
              </View>
            )}

            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.red} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.label}>Loan Amount (Given)</Text>
              <TextInput
                style={styles.input} value={loanAmount} onChangeText={setLoanAmount}
                placeholder="Amount given to customer" placeholderTextColor={Colors.textMuted}
                keyboardType="numeric" autoFocus
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Total Payable Amount</Text>
              <TextInput
                style={styles.input} value={totalPayable} onChangeText={setTotalPayable}
                placeholder="Total amount to be repaid" placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Total Installments</Text>
              <TextInput
                style={styles.input} value={totalInstallments} onChangeText={setTotalInstallments}
                placeholder="Number of installments" placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              <Text style={styles.saveButtonText}>{loading ? 'Renewing...' : 'Renew Loan'}</Text>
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
  bodyContent: { padding: 20, gap: 20, paddingBottom: 40 },
  customerBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.primaryLight, paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 12, alignSelf: 'flex-start',
  },
  customerBadgeText: { fontSize: 14, fontWeight: '600', color: Colors.primary },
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
