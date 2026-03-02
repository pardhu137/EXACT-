export interface Area {
  id: string;
  name: string;
  financeType: 'FRESH' | 'EXISTING';
  openingBalance: number;
  createdAt: string;
}

export interface Village {
  id: string;
  areaId: string;
  name: string;
  createdAt: string;
}

export interface Customer {
  id: string;
  displayId: number;
  areaId: string;
  villageId: string;
  name: string;
  phone: string;
  isDeleted: boolean;
  createdAt: string;
}

export interface Loan {
  id: string;
  customerId: string;
  areaId: string;
  type: 'NEW' | 'RENEWED';
  principalGiven: number;
  totalPayable: number;
  totalInstallments: number;
  perInstallmentAmount: number;
  startDate: string;
  closedAt?: string;
  status: 'ACTIVE' | 'CLOSED';
  onboardingInstallmentsPaid: number;
  onboardingAmountPaid: number;
}

export interface Payment {
  id: string;
  loanId: string;
  customerId: string;
  areaId: string;
  cashAmount: number;
  onlineAmount: number;
  totalAmount: number;
  paymentMode: 'CASH' | 'ONLINE' | 'MIXED';
  installmentsCovered: number;
  createdAt: string;
  paidDate: string;
  pending?: boolean;
}

export interface FinanceEvent {
  id: string;
  areaId: string;
  type: 'EXPENSE' | 'CAPITAL' | 'ADJUSTMENT' | 'OPENING_BALANCE';
  amount: number;
  note?: string;
  createdAt: string;
}
