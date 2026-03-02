import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  TextInput,
  Platform,
  Animated,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { Area, Village, Customer, Loan, Payment, FinanceEvent } from "@/types";
import {
  getAreas,
  getVillagesByArea,
  getCustomersByArea,
  getLoansByArea,
  getPaymentsByArea,
  getFinanceEventsByArea,
  calcDashboard,
  calcLoanStats,
  getTodayDateString,
  deleteArea,
} from "@/lib/storage";
import NewVillageModal from "@/components/NewVillageModal";
import NewCustomerModal from "@/components/NewCustomerModal";
import FinanceEventModal from "@/components/FinanceEventModal";

type Tab = "dashboard" | "customers" | "history";
type HistoryFilter =
  | "ALL"
  | "NEW_LOAN"
  | "RENEWED_LOAN"
  | "PAYMENT"
  | "CASH"
  | "ONLINE"
  | "MIXED"
  | "EXPENSE"
  | "CAPITAL"
  | "ADJUSTMENT";

function formatDate(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }) +
    ", " +
    d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
  );
}

function formatCurrency(n: number) {
  return "₹" + Math.abs(n).toLocaleString("en-IN");
}

// ─── DASHBOARD TAB ───────────────────────────────────────────────────────────
function DashboardTab({
  area,
  loans,
  payments,
  events,
  onRefresh,
}: {
  area: Area;
  loans: Loan[];
  payments: Payment[];
  events: FinanceEvent[];
  onRefresh: () => void;
}) {
  const [eventType, setEventType] = useState<
    "EXPENSE" | "CAPITAL" | "ADJUSTMENT" | null
  >(null);
  const stats = calcDashboard(area, loans, payments, events);

  const Row = ({
    label,
    value,
    color,
    bold,
  }: {
    label: string;
    value: string;
    color?: string;
    bold?: boolean;
  }) => (
    <View style={dashStyles.row}>
      <Text
        style={[
          dashStyles.rowLabel,
          bold && { fontWeight: "700", fontSize: 15 },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          dashStyles.rowValue,
          { color: color || Colors.text },
          bold && { fontWeight: "700", fontSize: 15 },
        ]}
      >
        {value}
      </Text>
    </View>
  );

  return (
    <>
      <ScrollView
        style={dashStyles.container}
        contentContainerStyle={dashStyles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={dashStyles.filterRow}>
          <TouchableOpacity style={dashStyles.filterBtn}>
            <Ionicons name="calendar-outline" size={14} color={Colors.text} />
            <Text style={dashStyles.filterText}>All Time</Text>
            <Ionicons name="chevron-down" size={14} color={Colors.text} />
          </TouchableOpacity>
        </View>

        <View style={dashStyles.card}>
          {area.openingBalance > 0 ||
          events.some((e) => e.type === "OPENING_BALANCE") ? (
            <Row
              label="Opening Balance (BF)"
              value={formatCurrency(stats.openingBalance)}
              bold
            />
          ) : (
            <Row label="Opening Balance (BF)" value="₹0" bold />
          )}

          <View style={dashStyles.divider} />
          <View style={dashStyles.sectionHeader}>
            <Text style={dashStyles.sectionLabel}>NEW LOANS</Text>
          </View>
          <Row label="Count" value={String(stats.newLoanCount)} />
          <Row
            label="Total Given"
            value={
              stats.newLoanTotalGiven > 0
                ? `- ${formatCurrency(stats.newLoanTotalGiven)}`
                : "- ₹0"
            }
            color={stats.newLoanTotalGiven > 0 ? Colors.red : Colors.text}
          />
          <Row
            label="VK (Margin)"
            value={formatCurrency(stats.newLoanMargin)}
            color={stats.newLoanMargin > 0 ? Colors.orange : Colors.text}
          />

          <View style={dashStyles.divider} />
          <View style={dashStyles.sectionHeader}>
            <Text style={dashStyles.sectionLabel}>RENEWED LOANS</Text>
          </View>
          <Row label="Count" value={String(stats.renewedLoanCount)} />
          <Row
            label="Total Given"
            value={
              stats.renewedLoanTotalGiven > 0
                ? `- ${formatCurrency(stats.renewedLoanTotalGiven)}`
                : "- ₹0"
            }
            color={stats.renewedLoanTotalGiven > 0 ? Colors.red : Colors.text}
          />
          <Row
            label="VK (Margin)"
            value={formatCurrency(stats.renewedLoanMargin)}
            color={stats.renewedLoanMargin > 0 ? Colors.orange : Colors.text}
          />

          <View style={dashStyles.divider} />
          <View style={dashStyles.sectionHeader}>
            <Text style={dashStyles.sectionLabel}>COLLECTIONS</Text>
          </View>
          <View style={dashStyles.row}>
            <View>
              <Text style={dashStyles.rowLabel}>Total Collected</Text>
              <View style={dashStyles.modeRow}>
                <Text style={[dashStyles.modeBadge, { color: Colors.green }]}>
                  <MaterialCommunityIcons
                    name="cash"
                    size={12}
                    color={Colors.green}
                  />{" "}
                  ₹{stats.totalCashCollected.toLocaleString("en-IN")}
                </Text>
                <Text style={[dashStyles.modeBadge, { color: Colors.blue }]}>
                  <Ionicons
                    name="globe-outline"
                    size={12}
                    color={Colors.blue}
                  />{" "}
                  ₹{stats.totalOnlineCollected.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>
            <Text
              style={[
                dashStyles.rowValue,
                {
                  color: stats.totalCollected > 0 ? Colors.green : Colors.text,
                },
              ]}
            >
              {stats.totalCollected > 0
                ? `+ ${formatCurrency(stats.totalCollected)}`
                : "+ ₹0"}
            </Text>
          </View>

          <Row
            label="Expenses"
            value={
              stats.expenses > 0
                ? `- ${formatCurrency(stats.expenses)}`
                : "- ₹0"
            }
            color={stats.expenses > 0 ? Colors.red : Colors.text}
          />
          <Row
            label="Capital Added"
            value={
              stats.capital > 0 ? `+ ${formatCurrency(stats.capital)}` : "+ ₹0"
            }
            color={stats.capital > 0 ? Colors.green : Colors.text}
          />

          <View style={dashStyles.divider} />
          <Row
            label="Closing Balance"
            value={formatCurrency(stats.closingBalance)}
            color={stats.closingBalance >= 0 ? Colors.green : Colors.red}
            bold
          />
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={dashStyles.actionBar}>
        <TouchableOpacity
          style={dashStyles.actionBtn}
          onPress={() => setEventType("EXPENSE")}
        >
          <Ionicons name="remove-circle-outline" size={18} color={Colors.red} />
          <Text style={[dashStyles.actionText, { color: Colors.red }]}>
            Expense
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={dashStyles.actionBtn}
          onPress={() => setEventType("CAPITAL")}
        >
          <Ionicons
            name="add-circle-outline"
            size={18}
            color={Colors.primary}
          />
          <Text style={[dashStyles.actionText, { color: Colors.primary }]}>
            Capital
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={dashStyles.actionBtn}
          onPress={() => setEventType("ADJUSTMENT")}
        >
          <Feather name="edit-2" size={16} color={Colors.blue} />
          <Text style={[dashStyles.actionText, { color: Colors.blue }]}>
            Adjust
          </Text>
        </TouchableOpacity>
      </View>

      {eventType && (
        <FinanceEventModal
          visible
          areaId={area.id}
          type={eventType}
          onClose={() => setEventType(null)}
          onSaved={() => {
            setEventType(null);
            onRefresh();
          }}
        />
      )}
    </>
  );
}

const dashStyles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 100 },
  filterRow: { marginBottom: 12 },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterText: { fontSize: 13, fontWeight: "500", color: Colors.text },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLabel: { fontSize: 14, color: Colors.text },
  rowValue: { fontSize: 14, fontWeight: "600", color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border },
  sectionHeader: {
    backgroundColor: Colors.background,
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  modeRow: { flexDirection: "row", gap: 8, marginTop: 2 },
  modeBadge: { fontSize: 12, fontWeight: "500" },
  actionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingVertical: 12,
  },
  actionBtn: {
    flex: 1,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  actionText: { fontSize: 14, fontWeight: "600" },
});

// ─── CUSTOMERS TAB ───────────────────────────────────────────────────────────
function CustomersTab({
  area,
  villages,
  customers,
  loans,
  payments,
  onRefresh,
}: {
  area: Area;
  villages: Village[];
  customers: Customer[];
  loans: Loan[];
  payments: Payment[];
  onRefresh: () => void;
}) {
  const [selectedVillage, setSelectedVillage] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showNewVillage, setShowNewVillage] = useState(false);
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const today = getTodayDateString();

  const displayVillages = villages;

  const activeVillage = selectedVillage || (displayVillages[0]?.id ?? null);

  const filteredCustomers = customers.filter((c) => {
    if (activeVillage && c.villageId !== activeVillage) return false;
    if (search) {
      return (
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.phone.includes(search)
      );
    }
    return true;
  });

  const isPaidToday = (customerId: string) => {
    return payments.some(
      (p) => p.customerId === customerId && p.paidDate === today,
    );
  };

  const sorted = [...filteredCustomers].sort((a, b) => {
    const aPaid = isPaidToday(a.id);
    const bPaid = isPaidToday(b.id);
    if (aPaid !== bPaid) return aPaid ? 1 : -1;
    return a.displayId - b.displayId;
  });

  const getActiveLoan = (customerId: string) => {
    return loans.find(
      (l) => l.customerId === customerId && l.status === "ACTIVE",
    );
  };

  const getLoanPayments = (loanId: string) => {
    return payments.filter((p) => p.loanId === loanId);
  };

  return (
    <View style={custStyles.container}>
      {displayVillages.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={custStyles.pillScroll}
          contentContainerStyle={custStyles.pillContent}
        >
          {displayVillages.map((v) => (
            <TouchableOpacity
              key={v.id}
              style={[
                custStyles.pill,
                activeVillage === v.id && custStyles.pillActive,
              ]}
              onPress={() => setSelectedVillage(v.id)}
            >
              <Text
                style={[
                  custStyles.pillText,
                  activeVillage === v.id && custStyles.pillTextActive,
                ]}
              >
                {v.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={custStyles.searchRow}>
        <View style={custStyles.searchBox}>
          <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
          <TextInput
            style={custStyles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search in village..."
            placeholderTextColor={Colors.textMuted}
          />
        </View>
      </View>

      {activeVillage ? (
        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          contentContainerStyle={custStyles.listContent}
          ListHeaderComponent={
            <View style={custStyles.villageHeader}>
              <Text style={custStyles.villageHeaderText}>
                {villages.find((v) => v.id === activeVillage)?.name ?? ""}
              </Text>
              <TouchableOpacity onPress={() => setShowNewCustomer(true)}>
                <Ionicons
                  name="add-circle-outline"
                  size={24}
                  color={Colors.primary}
                />
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View style={custStyles.empty}>
              <Ionicons
                name="people-outline"
                size={40}
                color={Colors.textMuted}
              />
              <Text style={custStyles.emptyText}>No customers found</Text>
            </View>
          }
          renderItem={({ item }) => {
            const paidToday = isPaidToday(item.id);
            const activeLoan = getActiveLoan(item.id);
            const loanPayments = activeLoan
              ? getLoanPayments(activeLoan.id)
              : [];
            const stats = activeLoan
              ? calcLoanStats(activeLoan, loanPayments)
              : null;

            return (
              <TouchableOpacity
                style={[custStyles.card, paidToday && custStyles.cardPaid]}
                onPress={() =>
                  router.push({
                    pathname: "/customer/[customerId]",
                    params: { customerId: item.id },
                  })
                }
                activeOpacity={0.7}
              >
                <View style={custStyles.cardTop}>
                  <View style={custStyles.cardLeft}>
                    <Text style={custStyles.customerName}>
                      {item.name}
                      {paidToday && (
                        <Text style={custStyles.paidBadge}> PAID TODAY</Text>
                      )}
                    </Text>
                    <Text style={custStyles.customerPhone}>{item.phone}</Text>
                  </View>
                  {stats && (
                    <View style={custStyles.cardRight}>
                      <Text
                        style={[
                          custStyles.remaining,
                          {
                            color:
                              stats.remainingAmount > 0
                                ? Colors.red
                                : Colors.green,
                          },
                        ]}
                      >
                        {formatCurrency(stats.remainingAmount)}
                      </Text>
                      {paidToday && (
                        <Text style={custStyles.paidAmount}>
                          Paid:{" "}
                          {formatCurrency(
                            loanPayments
                              .filter((p) => p.paidDate === today)
                              .reduce((s, p) => s + p.totalAmount, 0),
                          )}
                        </Text>
                      )}
                    </View>
                  )}
                </View>
                {activeLoan && stats && (
                  <View style={custStyles.loanInfo}>
                    <View style={custStyles.idBadge}>
                      <Text style={custStyles.idBadgeText}>
                        #{item.displayId}
                      </Text>
                    </View>
                    <View>
                      <Text style={custStyles.loanLabel}>
                        {activeLoan.type === "NEW"
                          ? "New loan"
                          : "Renewed loan"}
                      </Text>
                      <Text style={custStyles.loanDetail}>
                        Paid: {formatCurrency(stats.amountPaid)} /{" "}
                        {formatCurrency(activeLoan.totalPayable)}
                      </Text>
                      <Text style={custStyles.loanDetail}>
                        Installments: {stats.installmentsPaid} /{" "}
                        {activeLoan.totalInstallments}
                      </Text>
                      <Text style={custStyles.loanDetail}>
                        {stats.installmentsPaid}/{activeLoan.totalInstallments}{" "}
                        installments
                      </Text>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
        />
      ) : (
        <View style={custStyles.empty}>
          <Text style={custStyles.selectVillageLabel}>Select Village</Text>
          <Ionicons name="people-outline" size={40} color={Colors.textMuted} />
          <Text style={custStyles.emptyText}>No customers found</Text>
        </View>
      )}

      <TouchableOpacity
        style={custStyles.addVillageBtn}
        onPress={() => setShowNewVillage(true)}
      >
        <Ionicons name="add" size={16} color={Colors.white} />
        <Text style={custStyles.addVillageBtnText}>Village</Text>
      </TouchableOpacity>

      <NewVillageModal
        visible={showNewVillage}
        areaId={area.id}
        areaName={area.name}
        onClose={() => setShowNewVillage(false)}
        onCreated={() => {
          setShowNewVillage(false);
          onRefresh();
        }}
      />

      <NewCustomerModal
        visible={showNewCustomer}
        areaId={area.id}
        villages={villages}
        onClose={() => setShowNewCustomer(false)}
        onCreated={() => {
          setShowNewCustomer(false);
          onRefresh();
        }}
      />
    </View>
  );
}

const custStyles = StyleSheet.create({
  container: { flex: 1 },
  pillScroll: { maxHeight: 52, flexGrow: 0 },
  pillContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    flexDirection: "row",
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pillText: { fontSize: 13, fontWeight: "500", color: Colors.text },
  pillTextActive: { color: Colors.white },
  searchRow: { paddingHorizontal: 16, paddingBottom: 8 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text },
  listContent: { paddingHorizontal: 16, paddingBottom: 100 },
  villageHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  villageHeaderText: { fontSize: 16, fontWeight: "700", color: Colors.text },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 60,
    gap: 8,
  },
  selectVillageLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: Colors.text,
    marginBottom: 8,
  },
  emptyText: { fontSize: 15, color: Colors.textSecondary, fontWeight: "500" },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardPaid: {
    backgroundColor: Colors.paidTodayBg,
    borderColor: Colors.primaryLight,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardLeft: { flex: 1 },
  cardRight: { alignItems: "flex-end" },
  customerName: { fontSize: 15, fontWeight: "600", color: Colors.text },
  paidBadge: { fontSize: 11, color: Colors.primary, fontWeight: "700" },
  customerPhone: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  remaining: { fontSize: 16, fontWeight: "700" },
  paidAmount: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  loanInfo: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    alignItems: "flex-start",
  },
  idBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  idBadgeText: { fontSize: 12, fontWeight: "700", color: Colors.primary },
  loanLabel: { fontSize: 13, fontWeight: "500", color: Colors.text },
  loanDetail: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  addVillageBtn: {
    position: "absolute",
    bottom: 20,
    right: 16,
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 50,
    gap: 6,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  addVillageBtnText: { color: Colors.white, fontSize: 14, fontWeight: "600" },
});

// ─── HISTORY TAB ─────────────────────────────────────────────────────────────
function HistoryTab({
  area,
  customers,
  loans,
  payments,
  events,
}: {
  area: Area;
  customers: Customer[];
  loans: Loan[];
  payments: Payment[];
  events: FinanceEvent[];
}) {
  const [filter, setFilter] = useState<HistoryFilter>("ALL");

  type HistoryItem = {
    id: string;
    type: "LOAN" | "PAYMENT" | "EVENT";
    createdAt: string;
    data: Loan | Payment | FinanceEvent;
    customerName?: string;
  };

  const allItems: HistoryItem[] = [
    ...loans
      .filter(
        (l) =>
          l.onboardingAmountPaid === 0 && l.onboardingInstallmentsPaid === 0,
      )
      .map((l) => ({
        id: l.id,
        type: "LOAN" as const,
        createdAt: l.startDate,
        data: l,
        customerName: customers.find((c) => c.id === l.customerId)?.name,
      })),
    ...payments.map((p) => ({
      id: p.id,
      type: "PAYMENT" as const,
      createdAt: p.createdAt,
      data: p,
      customerName: customers.find((c) => c.id === p.customerId)?.name,
    })),
    ...events
      .filter((e) => e.type !== "OPENING_BALANCE")
      .map((e) => ({
        id: e.id,
        type: "EVENT" as const,
        createdAt: e.createdAt,
        data: e,
      })),
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const filtered = allItems.filter((item) => {
    if (filter === "ALL") return true;
    if (item.type === "LOAN") {
      const l = item.data as Loan;
      if (filter === "NEW_LOAN") return l.type === "NEW";
      if (filter === "RENEWED_LOAN") return l.type === "RENEWED";
      return false;
    }
    if (item.type === "PAYMENT") {
      const p = item.data as Payment;
      if (filter === "PAYMENT") return true;
      if (filter === "CASH") return p.paymentMode === "CASH";
      if (filter === "ONLINE") return p.paymentMode === "ONLINE";
      if (filter === "MIXED") return p.paymentMode === "MIXED";
      return false;
    }
    if (item.type === "EVENT") {
      const e = item.data as FinanceEvent;
      if (filter === "EXPENSE") return e.type === "EXPENSE";
      if (filter === "CAPITAL") return e.type === "CAPITAL";
      if (filter === "ADJUSTMENT") return e.type === "ADJUSTMENT";
      return false;
    }
    return false;
  });

  const filterChips: { key: HistoryFilter; label: string; color: string }[] = [
    { key: "ALL", label: "All", color: Colors.primary },
    { key: "NEW_LOAN", label: "New Loan", color: Colors.blue },
    { key: "RENEWED_LOAN", label: "Renewed Loan", color: Colors.purple },
    { key: "PAYMENT", label: "Payment", color: Colors.green },
    { key: "ADJUSTMENT", label: "Adjustment", color: Colors.purple },
    { key: "EXPENSE", label: "Expense", color: Colors.red },
    { key: "CAPITAL", label: "Capital", color: Colors.blue },
    { key: "CASH", label: "Cash", color: Colors.orange },
    { key: "ONLINE", label: "Online", color: Colors.blue },
    { key: "MIXED", label: "Mixed", color: Colors.purple },
  ];

  const renderHistoryItem = (item: HistoryItem) => {
    if (item.type === "LOAN") {
      const loan = item.data as Loan;
      return (
        <View style={histStyles.card}>
          <View style={[histStyles.iconBox, { backgroundColor: "#EEF2FF" }]}>
            <Ionicons name="arrow-up-circle" size={26} color={Colors.blue} />
          </View>
          <View style={histStyles.info}>
            <Text style={histStyles.name}>{item.customerName ?? "—"}</Text>
            <Text style={histStyles.sub}>
              {loan.type === "NEW" ? "New Loan" : "Renewed Loan"}
            </Text>
            <Text style={histStyles.date}>{formatDate(item.createdAt)}</Text>
          </View>
          <Text style={[histStyles.amount, { color: Colors.red }]}>
            - Given: {formatCurrency(loan.principalGiven)}
          </Text>
        </View>
      );
    }

    if (item.type === "PAYMENT") {
      const payment = item.data as Payment;
      const modeIcon =
        payment.paymentMode === "CASH" ? (
          <Text style={histStyles.modeText}>
            <MaterialCommunityIcons
              name="cash"
              size={12}
              color={Colors.green}
            />{" "}
            {formatCurrency(payment.cashAmount)}
          </Text>
        ) : payment.paymentMode === "ONLINE" ? (
          <Text style={histStyles.modeText}>
            <Ionicons name="globe-outline" size={12} color={Colors.blue} />{" "}
            {formatCurrency(payment.onlineAmount)}
          </Text>
        ) : (
          <Text style={histStyles.modeText}>
            <MaterialCommunityIcons
              name="cash"
              size={12}
              color={Colors.green}
            />{" "}
            {formatCurrency(payment.cashAmount)}
            {"  "}
            <Ionicons name="globe-outline" size={12} color={Colors.blue} />{" "}
            {formatCurrency(payment.onlineAmount)}
          </Text>
        );

      return (
        <View style={histStyles.card}>
          <View
            style={[
              histStyles.iconBox,
              { backgroundColor: Colors.primaryLight },
            ]}
          >
            <Ionicons name="arrow-down-circle" size={26} color={Colors.green} />
          </View>
          <View style={histStyles.info}>
            <Text style={histStyles.name}>{item.customerName ?? "—"}</Text>
            <Text style={histStyles.sub}>Payment</Text>
            {modeIcon}
            <Text style={histStyles.date}>{formatDate(item.createdAt)}</Text>
          </View>
          <Text style={[histStyles.amount, { color: Colors.green }]}>
            + {formatCurrency(payment.totalAmount)}
          </Text>
        </View>
      );
    }

    if (item.type === "EVENT") {
      const event = item.data as FinanceEvent;
      const isPositive =
        event.type === "CAPITAL" || event.type === "OPENING_BALANCE";
      const iconMap = {
        EXPENSE: {
          icon: "remove-circle-outline" as const,
          color: Colors.red,
          bg: "#FFEEEE",
        },
        CAPITAL: {
          icon: "add-circle-outline" as const,
          color: Colors.green,
          bg: Colors.primaryLight,
        },
        ADJUSTMENT: {
          icon: "create-outline" as const,
          color: Colors.blue,
          bg: "#EEF2FF",
        },
        OPENING_BALANCE: {
          icon: "wallet-outline" as const,
          color: Colors.purple,
          bg: "#F3E8FF",
        },
      };
      const conf = iconMap[event.type];

      return (
        <View style={histStyles.card}>
          <View style={[histStyles.iconBox, { backgroundColor: conf.bg }]}>
            <Ionicons name={conf.icon} size={26} color={conf.color} />
          </View>
          <View style={histStyles.info}>
            <Text style={histStyles.name}>
              {event.note ||
                event.type.charAt(0) + event.type.slice(1).toLowerCase()}
            </Text>
            <Text style={histStyles.sub}>
              {event.type.charAt(0) +
                event.type.slice(1).toLowerCase().replace("_", " ")}
            </Text>
            <Text style={histStyles.date}>{formatDate(item.createdAt)}</Text>
          </View>
          <Text
            style={[
              histStyles.amount,
              { color: isPositive ? Colors.green : Colors.red },
            ]}
          >
            {isPositive ? "+" : "-"} {formatCurrency(event.amount)}
          </Text>
        </View>
      );
    }
    return null;
  };

  return (
    <View style={histStyles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={histStyles.filterScroll}
        contentContainerStyle={histStyles.filterContent}
      >
        {filterChips.map((chip) => (
          <TouchableOpacity
            key={chip.key}
            style={[
              histStyles.chip,
              filter === chip.key && {
                backgroundColor: chip.color,
                borderColor: chip.color,
              },
            ]}
            onPress={() => setFilter(chip.key)}
          >
            {filter !== chip.key && chip.key !== "ALL" && (
              <View
                style={[histStyles.chipDot, { backgroundColor: chip.color }]}
              />
            )}
            <Text
              style={[
                histStyles.chipText,
                filter === chip.key && { color: Colors.white },
              ]}
            >
              {chip.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={histStyles.listContent}
        ListEmptyComponent={
          <View style={histStyles.empty}>
            <Text style={histStyles.emptyText}>No history</Text>
          </View>
        }
        renderItem={({ item }) => renderHistoryItem(item)}
      />
    </View>
  );
}

const histStyles = StyleSheet.create({
  container: { flex: 1 },
  filterScroll: { maxHeight: 54, flexGrow: 0 },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    flexDirection: "row",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontSize: 13, fontWeight: "500", color: Colors.text },
  listContent: { paddingHorizontal: 12, paddingBottom: 80 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 8,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  info: { flex: 1, gap: 1 },
  name: { fontSize: 14, fontWeight: "600", color: Colors.text },
  sub: { fontSize: 12, color: Colors.textSecondary },
  modeText: { fontSize: 12, color: Colors.textSecondary },
  date: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: "700", marginTop: 2 },
  empty: { flex: 1, alignItems: "center", paddingTop: 60 },
  emptyText: { fontSize: 14, color: Colors.textSecondary },
});

// ─── MAIN AREA DETAIL SCREEN ─────────────────────────────────────────────────
export default function AreaDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [area, setArea] = useState<Area | null>(null);
  const [villages, setVillages] = useState<Village[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [events, setEvents] = useState<FinanceEvent[]>([]);

  const load = useCallback(async () => {
    if (!id) return;
    const [areas, vs, cs, ls, ps, es] = await Promise.all([
      getAreas(),
      getVillagesByArea(id),
      getCustomersByArea(id),
      getLoansByArea(id),
      getPaymentsByArea(id),
      getFinanceEventsByArea(id),
    ]);
    const a = areas.find((x) => x.id === id);
    if (a) setArea(a);
    setVillages(vs);
    setCustomers(cs);
    setLoans(ls);
    setPayments(ps);
    setEvents(es);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleDelete = () => {
    Alert.alert(
      "Delete Area",
      `Delete "${area?.name}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (id) {
              await deleteArea(id);
              router.back();
            }
          },
        },
      ],
    );
  };

  if (!area)
    return <View style={{ flex: 1, backgroundColor: Colors.background }} />;

  return (
    <View
      style={[styles.container, { paddingTop: topPad, paddingBottom: botPad }]}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{area.name}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.tabBar}>
        {(["dashboard", "customers", "history"] as Tab[]).map((t) => (
          <TouchableOpacity
            key={t}
            style={styles.tabItem}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
            {tab === t && <View style={styles.tabIndicator} />}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.content}>
        {tab === "dashboard" && (
          <DashboardTab
            area={area}
            loans={loans}
            payments={payments}
            events={events}
            onRefresh={load}
          />
        )}
        {tab === "customers" && (
          <CustomersTab
            area={area}
            villages={villages}
            customers={customers}
            loans={loans}
            payments={payments}
            onRefresh={load}
          />
        )}
        {tab === "history" && (
          <HistoryTab
            area={area}
            customers={customers}
            loans={loans}
            payments={payments}
            events={events}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: Colors.text },
  tabBar: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    position: "relative",
  },
  tabText: { fontSize: 14, fontWeight: "500", color: Colors.textMuted },
  tabTextActive: { color: Colors.primary, fontWeight: "600" },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    left: "20%",
    right: "20%",
    height: 2.5,
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  content: { flex: 1 },
});
