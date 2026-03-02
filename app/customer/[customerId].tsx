import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Platform, Alert, Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Customer, Loan, Payment, Village } from '@/types';
import {
  getCustomers, getLoansByCustomer, getPaymentsByLoan, getVillages,
  softDeleteCustomer, calcLoanStats, getTodayDateString,
} from '@/lib/storage';
import RecordPaymentModal from '@/components/RecordPaymentModal';
import RenewLoanModal from '@/components/RenewLoanModal';

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' +
    d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatDateShort(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatCurrency(n: number) {
  return '₹' + Math.abs(n).toLocaleString('en-IN');
}

function LoanCard({ loan, payments, isActive }: { loan: Loan; payments: Payment[]; isActive: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const stats = calcLoanStats(loan, payments);

  return (
    <View style={[loanStyles.card, !isActive && loanStyles.cardClosed]}>
      <View style={loanStyles.cardHeader}>
        <View style={loanStyles.headerLeft}>
          <Text style={loanStyles.loanType}>
            {loan.type} LOAN ({formatDateShort(loan.startDate)})
          </Text>
          {!isActive && loan.closedAt && (
            <View style={loanStyles.closedBadge}>
              <Text style={loanStyles.closedBadgeText}>CLOSED {formatDateShort(loan.closedAt)}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={loanStyles.statsRow}>
        <View style={loanStyles.statItem}>
          <Text style={loanStyles.statLabel}>Given</Text>
          <Text style={loanStyles.statValue}>{formatCurrency(loan.principalGiven)}</Text>
        </View>
        <View style={loanStyles.statItem}>
          <Text style={loanStyles.statLabel}>Payable</Text>
          <Text style={loanStyles.statValue}>{formatCurrency(loan.totalPayable)}</Text>
        </View>
        <View style={loanStyles.statItem}>
          <Text style={loanStyles.statLabel}>Remaining</Text>
          <Text style={[loanStyles.statValue, { color: stats.remainingAmount > 0 ? Colors.red : Colors.green }]}>
            {formatCurrency(stats.remainingAmount)}
          </Text>
        </View>
      </View>

      {payments.length > 0 && (
        <TouchableOpacity style={loanStyles.expandBtn} onPress={() => setExpanded(!expanded)}>
          <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textSecondary} />
        </TouchableOpacity>
      )}

      {expanded && payments.length > 0 && (
        <View style={loanStyles.paymentList}>
          {payments
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .map(p => (
              <View key={p.id} style={loanStyles.paymentItem}>
                <View>
                  <Text style={loanStyles.paymentDate}>{formatDate(p.createdAt)}</Text>
                  <View style={loanStyles.modeRow}>
                    {p.cashAmount > 0 && (
                      <Text style={loanStyles.modeText}>
                        <MaterialCommunityIcons name="cash" size={12} color={Colors.green} /> {formatCurrency(p.cashAmount)}
                      </Text>
                    )}
                    {p.onlineAmount > 0 && (
                      <Text style={loanStyles.modeText}>
                        <Ionicons name="globe-outline" size={12} color={Colors.blue} /> {formatCurrency(p.onlineAmount)}
                      </Text>
                    )}
                  </View>
                </View>
                <Text style={loanStyles.paymentAmount}>{formatCurrency(p.totalAmount)}</Text>
              </View>
            ))}
        </View>
      )}
    </View>
  );
}

const loanStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: Colors.border, marginBottom: 12,
  },
  cardClosed: { opacity: 0.85 },
  cardHeader: { marginBottom: 12 },
  headerLeft: { gap: 6 },
  loanType: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.5 },
  closedBadge: {
    backgroundColor: Colors.primaryLight, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 6, alignSelf: 'flex-start',
  },
  closedBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.primary },
  statsRow: { flexDirection: 'row', gap: 8 },
  statItem: { flex: 1 },
  statLabel: { fontSize: 11, color: Colors.textMuted, marginBottom: 2 },
  statValue: { fontSize: 16, fontWeight: '700', color: Colors.text },
  expandBtn: { alignItems: 'center', paddingTop: 12 },
  paymentList: { borderTopWidth: 1, borderTopColor: Colors.border, marginTop: 12, paddingTop: 12, gap: 10 },
  paymentItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  paymentDate: { fontSize: 12, color: Colors.textSecondary },
  modeRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  modeText: { fontSize: 12, color: Colors.textSecondary },
  paymentAmount: { fontSize: 16, fontWeight: '700', color: Colors.green },
});

export default function CustomerDetailScreen() {
  const { customerId } = useLocalSearchParams<{ customerId: string }>();
  const insets = useSafeAreaInsets();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [village, setVillage] = useState<Village | null>(null);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [paymentsByLoan, setPaymentsByLoan] = useState<Record<string, Payment[]>>({});
  const [showPayment, setShowPayment] = useState(false);
  const [showRenew, setShowRenew] = useState(false);

  const load = useCallback(async () => {
    if (!customerId) return;
    const [customers, villages] = await Promise.all([getCustomers(), getVillages()]);
    const c = customers.find(x => x.id === customerId);
    if (!c) return;
    setCustomer(c);
    setVillage(villages.find(v => v.id === c.villageId) ?? null);

    const ls = await getLoansByCustomer(customerId);
    ls.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    setLoans(ls);

    const pMap: Record<string, Payment[]> = {};
    await Promise.all(ls.map(async l => {
      pMap[l.id] = await getPaymentsByLoan(l.id);
    }));
    setPaymentsByLoan(pMap);
  }, [customerId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  const activeLoan = loans.find(l => l.status === 'ACTIVE');
  const activePayments = activeLoan ? (paymentsByLoan[activeLoan.id] ?? []) : [];
  const activeStats = activeLoan ? calcLoanStats(activeLoan, activePayments) : null;

  const allActivePayments = Object.values(paymentsByLoan).flat();
  const totalAmountPaid = loans.reduce((s, l) => {
    const ps = paymentsByLoan[l.id] ?? [];
    return s + calcLoanStats(l, ps).amountPaid;
  }, 0);
  const totalRemaining = activeLoan && activeStats ? activeStats.remainingAmount : 0;

  const handleDelete = () => {
    Alert.alert('Delete Customer', `Delete "${customer?.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        if (customerId) { await softDeleteCustomer(customerId); router.back(); }
      }},
    ]);
  };

  if (!customer) return <View style={{ flex: 1, backgroundColor: Colors.background }} />;

  const progressValue = activeLoan && activeStats
    ? Math.min(activeStats.installmentsPaid / activeLoan.totalInstallments, 1)
    : 0;

  const isFullyPaid = activeLoan && activeStats && activeStats.remainingAmount <= 0;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{customer.name}</Text>
        <TouchableOpacity onPress={handleDelete} style={styles.headerBtn}>
          <Ionicons name="trash-outline" size={22} color={Colors.red} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={[styles.bodyContent, { paddingBottom: botPad + 20 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.idBadge}>
            <Text style={styles.idBadgeText}>#{customer.displayId}</Text>
          </View>
          <View>
            <Text style={styles.customerName}>{customer.name}</Text>
            <Text style={styles.customerVillage}>{village?.name ?? ''}</Text>
            <Text style={styles.customerPhone}>{customer.phone}</Text>
          </View>
        </View>

        {activeLoan && activeStats && (
          <>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Given</Text>
                <Text style={styles.statValue}>{formatCurrency(activeLoan.principalGiven)}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Payable</Text>
                <Text style={styles.statValue}>{formatCurrency(activeLoan.totalPayable)}</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Paid</Text>
                <Text style={[styles.statValue, { color: activeStats.amountPaid > 0 ? Colors.green : Colors.textMuted }]}>
                  {formatCurrency(activeStats.amountPaid)}
                </Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statLabel}>Remaining</Text>
                <Text style={[styles.statValue, { color: activeStats.remainingAmount > 0 ? Colors.red : Colors.green }]}>
                  {formatCurrency(activeStats.remainingAmount)}
                </Text>
              </View>
            </View>

            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressValue * 100}%` }]} />
              </View>
              <Text style={styles.progressText}>
                {activeStats.installmentsPaid}/{activeLoan.totalInstallments} paid
              </Text>
            </View>

            {!isFullyPaid ? (
              <TouchableOpacity style={styles.recordBtn} onPress={() => setShowPayment(true)}>
                <Ionicons name="arrow-down-circle-outline" size={20} color={Colors.white} />
                <Text style={styles.recordBtnText}>Record Payment</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.recordBtn, styles.renewBtn]} onPress={() => setShowRenew(true)}>
                <Ionicons name="refresh" size={20} color={Colors.primary} />
                <Text style={[styles.recordBtnText, { color: Colors.primary }]}>Renew Loan</Text>
              </TouchableOpacity>
            )}
          </>
        )}

        {!activeLoan && loans.length > 0 && (
          <TouchableOpacity style={[styles.recordBtn, styles.renewBtn]} onPress={() => setShowRenew(true)}>
            <Ionicons name="refresh" size={20} color={Colors.primary} />
            <Text style={[styles.recordBtnText, { color: Colors.primary }]}>Renew Loan</Text>
          </TouchableOpacity>
        )}

        <View style={{ gap: 0 }}>
          {loans.map(loan => (
            <LoanCard
              key={loan.id}
              loan={loan}
              payments={paymentsByLoan[loan.id] ?? []}
              isActive={loan.status === 'ACTIVE'}
            />
          ))}
        </View>
      </ScrollView>

      <RecordPaymentModal
        visible={showPayment}
        customer={customer}
        loan={activeLoan ?? null}
        remainingAmount={activeStats?.remainingAmount ?? 0}
        remainingInstallments={activeStats?.remainingInstallments ?? 0}
        onClose={() => setShowPayment(false)}
        onSaved={() => { setShowPayment(false); load(); }}
      />

      <RenewLoanModal
        visible={showRenew}
        customer={customer}
        activeLoan={activeLoan ?? loans[0] ?? null}
        onClose={() => setShowRenew(false)}
        onRenewed={() => { setShowRenew(false); load(); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  headerBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.text },
  body: { flex: 1 },
  bodyContent: { padding: 16, gap: 14 },
  profileCard: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  idBadge: {
    width: 52, height: 52, borderRadius: 14, backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center',
  },
  idBadgeText: { fontSize: 14, fontWeight: '800', color: Colors.primary },
  customerName: { fontSize: 18, fontWeight: '700', color: Colors.text },
  customerVillage: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  customerPhone: { fontSize: 13, color: Colors.textSecondary },
  statsRow: {
    backgroundColor: Colors.white, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 8,
    flexDirection: 'row', borderWidth: 1, borderColor: Colors.border,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: '500' },
  statValue: { fontSize: 15, fontWeight: '700', color: Colors.text },
  progressContainer: { gap: 6 },
  progressTrack: {
    height: 8, backgroundColor: Colors.border, borderRadius: 4, overflow: 'hidden',
  },
  progressFill: {
    height: '100%', backgroundColor: Colors.primary, borderRadius: 4,
  },
  progressText: { fontSize: 12, color: Colors.textSecondary, textAlign: 'right' },
  recordBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  renewBtn: {
    backgroundColor: Colors.primaryLight, borderWidth: 1, borderColor: Colors.primary,
  },
  recordBtnText: { fontSize: 16, fontWeight: '600', color: Colors.white },
});
