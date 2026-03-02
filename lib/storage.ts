import AsyncStorage from '@react-native-async-storage/async-storage';
import { Area, Village, Customer, Loan, Payment, FinanceEvent } from '@/types';

const KEYS = {
  areas: 'cashbook_areas',
  villages: 'cashbook_villages',
  customers: 'cashbook_customers',
  loans: 'cashbook_loans',
  payments: 'cashbook_payments',
  events: 'cashbook_events',
};

function genId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${ts}-${rand}`;
}

async function getList<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
}

async function setList<T>(key: string, items: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(items));
}

// AREAS
export async function getAreas(): Promise<Area[]> {
  return getList<Area>(KEYS.areas);
}

export async function createArea(data: { name: string; financeType: 'FRESH' | 'EXISTING'; openingBalance: number }): Promise<Area> {
  const areas = await getAreas();
  const area: Area = {
    id: genId(),
    name: data.name,
    financeType: data.financeType,
    openingBalance: data.openingBalance,
    createdAt: new Date().toISOString(),
  };
  await setList(KEYS.areas, [...areas, area]);

  if (data.financeType === 'EXISTING' && data.openingBalance > 0) {
    await createFinanceEvent({
      areaId: area.id,
      type: 'OPENING_BALANCE',
      amount: data.openingBalance,
      note: 'Initial Capital',
    });
  }

  return area;
}

export async function deleteArea(id: string): Promise<void> {
  // Cascade: delete villages, customers, loans, payments, events for this area
  const [villages, customers, loans, payments, events] = await Promise.all([
    getList<Village>(KEYS.villages),
    getList<Customer>(KEYS.customers),
    getList<Loan>(KEYS.loans),
    getList<Payment>(KEYS.payments),
    getList<FinanceEvent>(KEYS.events),
  ]);
  const areaCustomerIds = new Set(customers.filter(c => c.areaId === id).map(c => c.id));
  const areaLoanIds = new Set(loans.filter(l => l.areaId === id).map(l => l.id));

  await Promise.all([
    setList(KEYS.areas, (await getAreas()).filter(a => a.id !== id)),
    setList(KEYS.villages, villages.filter(v => v.areaId !== id)),
    setList(KEYS.customers, customers.filter(c => c.areaId !== id)),
    setList(KEYS.loans, loans.filter(l => l.areaId !== id)),
    setList(KEYS.payments, payments.filter(p => p.areaId !== id)),
    setList(KEYS.events, events.filter(e => e.areaId !== id)),
  ]);
}

// VILLAGES
export async function getVillages(): Promise<Village[]> {
  return getList<Village>(KEYS.villages);
}

export async function getVillagesByArea(areaId: string): Promise<Village[]> {
  const villages = await getVillages();
  return villages.filter(v => v.areaId === areaId);
}

export async function createVillage(data: { areaId: string; name: string }): Promise<Village> {
  const villages = await getVillages();
  const village: Village = {
    id: genId(),
    areaId: data.areaId,
    name: data.name,
    createdAt: new Date().toISOString(),
  };
  await setList(KEYS.villages, [...villages, village]);
  return village;
}

export async function deleteVillage(id: string): Promise<void> {
  // Cascade: delete customers, loans, payments for customers in this village
  const [villages, customers, loans, payments] = await Promise.all([
    getList<Village>(KEYS.villages),
    getList<Customer>(KEYS.customers),
    getList<Loan>(KEYS.loans),
    getList<Payment>(KEYS.payments),
  ]);
  const villageCustomerIds = new Set(customers.filter(c => c.villageId === id).map(c => c.id));
  const villageCustomerLoans = loans.filter(l => villageCustomerIds.has(l.customerId));
  const villageCustomerLoanIds = new Set(villageCustomerLoans.map(l => l.id));

  await Promise.all([
    setList(KEYS.villages, villages.filter(v => v.id !== id)),
    setList(KEYS.customers, customers.filter(c => c.villageId !== id)),
    setList(KEYS.loans, loans.filter(l => !villageCustomerIds.has(l.customerId))),
    setList(KEYS.payments, payments.filter(p => !villageCustomerIds.has(p.customerId))),
  ]);
}

// CUSTOMERS
export async function getCustomers(): Promise<Customer[]> {
  return getList<Customer>(KEYS.customers);
}

export async function getCustomersByArea(areaId: string): Promise<Customer[]> {
  const customers = await getCustomers();
  return customers.filter(c => c.areaId === areaId && !c.isDeleted);
}

export async function createCustomer(data: {
  areaId: string;
  villageId: string;
  name: string;
  phone: string;
  loan: {
    principalGiven: number;
    totalPayable: number;
    totalInstallments: number;
    onboardingInstallmentsPaid: number;
    onboardingAmountPaid: number;
  };
}): Promise<{ customer: Customer; loan: Loan }> {
  const customers = await getCustomers();
  const areaCustomers = customers.filter(c => c.areaId === data.areaId);
  const maxDisplayId = areaCustomers.reduce((max, c) => Math.max(max, c.displayId), 0);

  const customer: Customer = {
    id: genId(),
    displayId: maxDisplayId + 1,
    areaId: data.areaId,
    villageId: data.villageId,
    name: data.name,
    phone: data.phone,
    isDeleted: false,
    createdAt: new Date().toISOString(),
  };
  await setList(KEYS.customers, [...customers, customer]);

  const perInstallment = data.loan.totalInstallments > 0
    ? Math.round(data.loan.totalPayable / data.loan.totalInstallments)
    : 0;

  const loan = await createLoanInternal({
    customerId: customer.id,
    areaId: data.areaId,
    type: 'NEW',
    principalGiven: data.loan.principalGiven,
    totalPayable: data.loan.totalPayable,
    totalInstallments: data.loan.totalInstallments,
    perInstallmentAmount: perInstallment,
    onboardingInstallmentsPaid: data.loan.onboardingInstallmentsPaid,
    onboardingAmountPaid: data.loan.onboardingAmountPaid,
  });

  return { customer, loan };
}

export async function softDeleteCustomer(id: string): Promise<void> {
  const customers = await getCustomers();
  await setList(KEYS.customers, customers.map(c => c.id === id ? { ...c, isDeleted: true } : c));
}

// LOANS
export async function getLoans(): Promise<Loan[]> {
  return getList<Loan>(KEYS.loans);
}

export async function getLoansByCustomer(customerId: string): Promise<Loan[]> {
  const loans = await getLoans();
  return loans.filter(l => l.customerId === customerId);
}

export async function getLoansByArea(areaId: string): Promise<Loan[]> {
  const loans = await getLoans();
  return loans.filter(l => l.areaId === areaId);
}

async function createLoanInternal(data: {
  customerId: string;
  areaId: string;
  type: 'NEW' | 'RENEWED';
  principalGiven: number;
  totalPayable: number;
  totalInstallments: number;
  perInstallmentAmount: number;
  onboardingInstallmentsPaid: number;
  onboardingAmountPaid: number;
}): Promise<Loan> {
  const loans = await getLoans();
  const loan: Loan = {
    id: genId(),
    customerId: data.customerId,
    areaId: data.areaId,
    type: data.type,
    principalGiven: data.principalGiven,
    totalPayable: data.totalPayable,
    totalInstallments: data.totalInstallments,
    perInstallmentAmount: data.perInstallmentAmount,
    startDate: new Date().toISOString(),
    status: 'ACTIVE',
    onboardingInstallmentsPaid: data.onboardingInstallmentsPaid,
    onboardingAmountPaid: data.onboardingAmountPaid,
  };
  await setList(KEYS.loans, [...loans, loan]);
  return loan;
}

export async function renewLoan(params: {
  existingLoanId: string;
  customerId: string;
  areaId: string;
  principalGiven: number;
  totalPayable: number;
  totalInstallments: number;
}): Promise<Loan> {
  const loans = await getLoans();
  const now = new Date().toISOString();
  const updated = loans.map(l =>
    l.id === params.existingLoanId
      ? { ...l, status: 'CLOSED' as const, closedAt: now }
      : l
  );
  await setList(KEYS.loans, updated);

  const perInstallment = params.totalInstallments > 0
    ? Math.round(params.totalPayable / params.totalInstallments)
    : 0;

  return createLoanInternal({
    customerId: params.customerId,
    areaId: params.areaId,
    type: 'RENEWED',
    principalGiven: params.principalGiven,
    totalPayable: params.totalPayable,
    totalInstallments: params.totalInstallments,
    perInstallmentAmount: perInstallment,
    onboardingInstallmentsPaid: 0,
    onboardingAmountPaid: 0,
  });
}

export async function closeLoan(loanId: string): Promise<void> {
  const loans = await getLoans();
  await setList(KEYS.loans, loans.map(l =>
    l.id === loanId ? { ...l, status: 'CLOSED' as const, closedAt: new Date().toISOString() } : l
  ));
}

// PAYMENTS
export async function getPayments(): Promise<Payment[]> {
  return getList<Payment>(KEYS.payments);
}

export async function getPaymentsByLoan(loanId: string): Promise<Payment[]> {
  const payments = await getPayments();
  return payments.filter(p => p.loanId === loanId);
}

export async function getPaymentsByArea(areaId: string): Promise<Payment[]> {
  const payments = await getPayments();
  return payments.filter(p => p.areaId === areaId);
}

export async function createPayment(data: {
  loanId: string;
  customerId: string;
  areaId: string;
  cashAmount: number;
  onlineAmount: number;
  installmentsCovered: number;
  paidDate: string;
  pending?: boolean;
}): Promise<Payment> {
  const payments = await getPayments();
  const total = data.cashAmount + data.onlineAmount;
  let mode: 'CASH' | 'ONLINE' | 'MIXED' = 'CASH';
  if (data.cashAmount > 0 && data.onlineAmount > 0) mode = 'MIXED';
  else if (data.onlineAmount > 0) mode = 'ONLINE';

  const payment: Payment = {
    id: genId(),
    loanId: data.loanId,
    customerId: data.customerId,
    areaId: data.areaId,
    cashAmount: data.cashAmount,
    onlineAmount: data.onlineAmount,
    totalAmount: total,
    paymentMode: mode,
    installmentsCovered: data.installmentsCovered,
    createdAt: new Date().toISOString(),
    paidDate: data.paidDate,
    pending: data.pending ?? false,
  };
  await setList(KEYS.payments, [...payments, payment]);
  return payment;
}

// FINANCE EVENTS
export async function getFinanceEvents(): Promise<FinanceEvent[]> {
  return getList<FinanceEvent>(KEYS.events);
}

export async function getFinanceEventsByArea(areaId: string): Promise<FinanceEvent[]> {
  const events = await getFinanceEvents();
  return events.filter(e => e.areaId === areaId);
}

export async function createFinanceEvent(data: {
  areaId: string;
  type: 'EXPENSE' | 'CAPITAL' | 'ADJUSTMENT' | 'OPENING_BALANCE';
  amount: number;
  note?: string;
}): Promise<FinanceEvent> {
  const events = await getFinanceEvents();
  const event: FinanceEvent = {
    id: genId(),
    areaId: data.areaId,
    type: data.type,
    amount: data.amount,
    note: data.note,
    createdAt: new Date().toISOString(),
  };
  await setList(KEYS.events, [...events, event]);
  return event;
}

// CALCULATIONS
// Feature 10: installmentsPaid = count of non-pending payments (not sum of installmentsCovered)
// Feature 6: pending payments excluded from amount and installment calculations
export function calcLoanStats(loan: Loan, payments: Payment[]) {
  const loanPayments = payments.filter(p => p.loanId === loan.id);
  const nonPending = loanPayments.filter(p => !p.pending);

  const paymentAmountSum = nonPending.reduce((s, p) => s + p.totalAmount, 0);
  // Feature 10: use payment count, not installmentsCovered sum
  const paymentInstallmentsCount = nonPending.length;

  const amountPaid = loan.onboardingAmountPaid + paymentAmountSum;
  const installmentsPaid = loan.onboardingInstallmentsPaid + paymentInstallmentsCount;
  const remainingAmount = Math.max(0, loan.totalPayable - amountPaid);
  const remainingInstallments = Math.max(0, loan.totalInstallments - installmentsPaid);

  return { amountPaid, installmentsPaid, remainingAmount, remainingInstallments };
}

export function calcDashboard(
  area: Area,
  loans: Loan[],
  payments: Payment[],
  events: FinanceEvent[],
  filterDate?: { start?: string; end?: string }
) {
  // Feature 6: always exclude pending payments from dashboard
  const nonPendingPayments = payments.filter(p => !p.pending);

  let filteredPayments = nonPendingPayments;
  let filteredLoans = loans;
  let filteredEvents = events;

  if (filterDate?.start || filterDate?.end) {
    const start = filterDate.start ?? null;
    const end = filterDate.end ?? null;

    // For payments: compare paidDate string (YYYY-MM-DD) for timezone safety
    filteredPayments = nonPendingPayments.filter(p => {
      const d = p.paidDate || p.createdAt.substring(0, 10);
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    });

    filteredLoans = loans.filter(l => {
      const d = l.startDate.substring(0, 10);
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    });

    filteredEvents = events.filter(e => {
      const d = e.createdAt.substring(0, 10);
      if (start && d < start) return false;
      if (end && d > end) return false;
      return true;
    });
  }

  const openingBalanceEvents = filteredEvents.filter(e => e.type === 'OPENING_BALANCE');
  const openingBalance = area.openingBalance + openingBalanceEvents.reduce((s, e) => s + e.amount, 0);

  const newLoans = filteredLoans.filter(l => l.type === 'NEW');
  const renewedLoans = filteredLoans.filter(l => l.type === 'RENEWED');

  const newLoanCount = newLoans.length;
  const newLoanTotalGiven = newLoans.reduce((s, l) => s + l.principalGiven, 0);
  const newLoanMargin = newLoans.reduce((s, l) => s + (l.totalPayable - l.principalGiven), 0);

  const renewedLoanCount = renewedLoans.length;
  const renewedLoanTotalGiven = renewedLoans.reduce((s, l) => s + l.principalGiven, 0);
  const renewedLoanMargin = renewedLoans.reduce((s, l) => s + (l.totalPayable - l.principalGiven), 0);

  const totalCashCollected = filteredPayments.reduce((s, p) => s + p.cashAmount, 0);
  const totalOnlineCollected = filteredPayments.reduce((s, p) => s + p.onlineAmount, 0);
  const totalCollected = totalCashCollected + totalOnlineCollected;

  const expenses = filteredEvents.filter(e => e.type === 'EXPENSE').reduce((s, e) => s + e.amount, 0);
  const capital = filteredEvents.filter(e => e.type === 'CAPITAL').reduce((s, e) => s + e.amount, 0);
  const adjustments = filteredEvents.filter(e => e.type === 'ADJUSTMENT').reduce((s, e) => s + e.amount, 0);

  const principalGiven = filteredLoans.reduce((s, l) => s + l.principalGiven, 0);

  const closingBalance = openingBalance + totalCollected + capital - expenses - principalGiven + adjustments;

  return {
    openingBalance,
    newLoanCount,
    newLoanTotalGiven,
    newLoanMargin,
    renewedLoanCount,
    renewedLoanTotalGiven,
    renewedLoanMargin,
    totalCashCollected,
    totalOnlineCollected,
    totalCollected,
    expenses,
    capital,
    adjustments,
    principalGiven,
    closingBalance,
  };
}

export function getTodayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
