import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Village } from '@/types';
import { createCustomer } from '@/lib/storage';

interface Props {
  visible: boolean;
  areaId: string;
  villages: Village[];
  onClose: () => void;
  onCreated: () => void;
}

export default function NewCustomerModal({ visible, areaId, villages, onClose, onCreated }: Props) {
  const [villageId, setVillageId] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [totalPayable, setTotalPayable] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('');
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [installmentsAlreadyPaid, setInstallmentsAlreadyPaid] = useState('');
  const [amountAlreadyPaid, setAmountAlreadyPaid] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible && villages.length > 0 && !villageId) {
      setVillageId(villages[0].id);
    }
  }, [visible, villages]);

  const reset = () => {
    setVillageId(villages[0]?.id || '');
    setName(''); setPhone('');
    setLoanAmount(''); setTotalPayable(''); setTotalInstallments('');
    setIsOnboarding(false); setInstallmentsAlreadyPaid(''); setAmountAlreadyPaid('');
    setError('');
  };

  const handleSave = async () => {
    setError('');
    if (!villageId) { setError('Please select a village'); return; }
    if (!name.trim()) { setError('Please enter customer name'); return; }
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
      await createCustomer({
        areaId,
        villageId,
        name: name.trim(),
        phone: phone.trim(),
        loan: {
          principalGiven: Number(loanAmount),
          totalPayable: Number(totalPayable),
          totalInstallments: Number(totalInstallments),
          onboardingInstallmentsPaid: isOnboarding ? Number(installmentsAlreadyPaid) || 0 : 0,
          onboardingAmountPaid: isOnboarding ? Number(amountAlreadyPaid) || 0 : 0,
        },
      });
      reset();
      onCreated();
    } catch (e) {
      setError('Failed to create customer. Please try again.');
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
            <TouchableOpacity onPress={handleClose} style={styles.headerBtn} testID="close-modal">
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>New Customer</Text>
            <TouchableOpacity onPress={handleSave} style={styles.headerBtn} disabled={loading} testID="save-customer">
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

            <Text style={styles.sectionTitle}>Customer Details</Text>

            <View style={styles.section}>
              <Text style={styles.label}>Village</Text>
              <View style={styles.villageRow}>
                {villages.map(v => (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.villagePill, villageId === v.id && styles.villagePillActive]}
                    onPress={() => setVillageId(v.id)}
                  >
                    <Text style={[styles.villagePillText, villageId === v.id && styles.villagePillTextActive]}>{v.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Customer name"
                placeholderTextColor={Colors.textMuted}
                testID="customer-name"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Phone</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="Phone number"
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                testID="customer-phone"
              />
            </View>

            <View style={styles.divider} />
            <Text style={styles.sectionTitle}>Loan Details</Text>

            <View style={styles.section}>
              <Text style={styles.label}>Loan Amount (Given)</Text>
              <TextInput
                style={styles.input}
                value={loanAmount}
                onChangeText={setLoanAmount}
                placeholder="Amount given to customer"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                testID="loan-amount"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Total Payable Amount</Text>
              <TextInput
                style={styles.input}
                value={totalPayable}
                onChangeText={setTotalPayable}
                placeholder="Total amount to be repaid"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                testID="total-payable"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Total Installments</Text>
              <TextInput
                style={styles.input}
                value={totalInstallments}
                onChangeText={setTotalInstallments}
                placeholder="Number of installments"
                placeholderTextColor={Colors.textMuted}
                keyboardType="numeric"
                testID="total-installments"
              />
            </View>

            <TouchableOpacity style={styles.checkRow} onPress={() => setIsOnboarding(!isOnboarding)} testID="onboarding-toggle">
              <View style={[styles.checkbox, isOnboarding && styles.checkboxChecked]}>
                {isOnboarding && <Ionicons name="checkmark" size={14} color={Colors.white} />}
              </View>
              <Text style={styles.checkLabel}>Onboarding existing customer (has prior payments)</Text>
            </TouchableOpacity>

            {isOnboarding && (
              <>
                <View style={styles.section}>
                  <Text style={styles.label}>Installments Already Paid</Text>
                  <TextInput
                    style={styles.input}
                    value={installmentsAlreadyPaid}
                    onChangeText={setInstallmentsAlreadyPaid}
                    placeholder="0"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.section}>
                  <Text style={styles.label}>Amount Already Paid</Text>
                  <TextInput
                    style={styles.input}
                    value={amountAlreadyPaid}
                    onChangeText={setAmountAlreadyPaid}
                    placeholder="0"
                    placeholderTextColor={Colors.textMuted}
                    keyboardType="numeric"
                  />
                </View>
              </>
            )}

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={loading}
              testID="save-button"
            >
              <Text style={styles.saveButtonText}>{loading ? 'Saving...' : 'Save Customer'}</Text>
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
  bodyContent: { padding: 20, gap: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  section: { gap: 6 },
  label: { fontSize: 14, fontWeight: '500', color: Colors.text },
  input: {
    backgroundColor: Colors.white, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, color: Colors.text, borderWidth: 1, borderColor: Colors.border,
  },
  divider: { height: 1, backgroundColor: Colors.border },
  villageRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  villagePill: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border,
  },
  villagePillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  villagePillText: { fontSize: 14, fontWeight: '500', color: Colors.text },
  villagePillTextActive: { color: Colors.white },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  checkLabel: { flex: 1, fontSize: 14, color: Colors.text, lineHeight: 20 },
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
