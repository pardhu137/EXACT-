# CashBook - Loan Management App

## Overview
A complete offline-first cashbook / loan management app built with Expo React Native. All data is stored locally using AsyncStorage — no backend required.

## Architecture

### Tech Stack
- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Storage**: AsyncStorage (offline-first, no backend needed)
- **UI**: Custom components, @expo/vector-icons (Ionicons, MaterialCommunityIcons, Feather)

### Key Files
- `types/index.ts` — All data model interfaces (Area, Village, Customer, Loan, Payment, FinanceEvent)
- `lib/storage.ts` — All AsyncStorage operations and calculation helpers
- `constants/colors.ts` — Color theme (primary: #00C07B)
- `app/_layout.tsx` — Root layout with SafeAreaProvider, QueryClient
- `app/index.tsx` — Areas home screen
- `app/area/[id].tsx` — Area detail (Dashboard, Customers, History tabs)
- `app/customer/[customerId].tsx` — Customer detail with payment recording
- `components/` — All modal components

## Screens & Features

### Areas Home (`/`)
- Lists all finance areas with creation date
- Empty state with bank illustration
- "+ New Area" FAB

### Create Area Modal
- Fresh Finance (no opening balance)
- Existing Finance (with opening balance — creates OPENING_BALANCE event)

### Area Detail (`/area/[id]`)
Custom tab bar with three tabs:

**Dashboard Tab:**
- Opening Balance (BF)
- New Loans: Count, Total Given (-), VK Margin
- Renewed Loans: Count, Total Given (-), VK Margin
- Collections: Cash + Online icons, Total Collected (+)
- Expenses (-), Capital Added (+)
- Closing Balance
- Action bar: Expense / Capital / Adjust buttons

**Customers Tab:**
- Village pill filters (horizontal scroll)
- Search bar
- Customer cards with green highlight for "Paid Today"
- Paid-today customers sort to bottom
- Next day → sort by displayId again
- "+ Village" FAB

**History Tab:**
- Filter chips: All / New Loan / Renewed Loan / Payment / Cash / Online / Mixed / Expense / Capital / Adjustment
- Newest first
- No onboarding entries ever shown

### Customer Detail (`/customer/[customerId]`)
- Profile card with displayId badge (#1, #2, etc.)
- 4-column stats: Given / Payable / Paid / Remaining
- Progress bar (installments paid)
- "Record Payment" button (when active loan exists and not fully paid)
- "Renew Loan" button (when fully paid)
- Collapsible payment history per loan
- Closed loans shown below active

## Critical Business Rules

### Onboarding
- Stored ONLY on the Loan entity (`onboardingInstallmentsPaid`, `onboardingAmountPaid`)
- NEVER creates Payment records
- NEVER creates FinanceEvent records
- NEVER appears in History
- NEVER affects Dashboard totals
- NEVER affects "Paid Today" detection

### Loan Calculations
```
amountPaid = loan.onboardingAmountPaid + SUM(payments.totalAmount)
installmentsPaid = loan.onboardingInstallmentsPaid + SUM(payments.installmentsCovered)
remainingAmount = totalPayable - amountPaid
remainingInstallments = totalInstallments - installmentsPaid
```

### Dashboard (uses ONLY Payments + FinanceEvents + Loan principals)
```
closingBalance = openingBalance + totalCollected + capital - expenses - principalGiven + adjustments
```

### Paid Today
- `payment.paidDate === today` (YYYY-MM-DD format)
- Onboarding NEVER counts
- Resets daily — next day sorts by displayId

### Customer Sorting
1. Unpaid today (by displayId)
2. Paid today (by displayId)

### Renew Loan Flow
1. Close active loan (status = CLOSED, closedAt = now)
2. Create new RENEWED loan
3. onboarding values = 0 on renewed loan
