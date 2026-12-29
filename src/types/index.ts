export type UserRole = 'admin' | 'in_charge';
export type ChitType = 'Daily' | 'Weekly' | 'Monthly';
export type DueStatus = 'Paid' | 'Partial' | 'Pending' | 'Overdue' | 'Upcoming';
export type PaymentMode = 'Cash' | 'UPI' | 'Bank';

export interface AuthUser {
  id: string;
  name: string;
  mobile: string;
  role: UserRole;
  isActive?: boolean;
  assignedChits?: { id: string; title: string; type: ChitType }[];
}

export interface ChitSummary {
  id: string;
  title: string;
  type: ChitType;
  instalmentAmount: number;
  duration: number;
  cycleCount: number;
  startDate: string;
  endDate: string;
  collectByDay: number | null;
  totalPerPerson: number;
  commissionPercent?: number;
  collectionPerDue: number;
  totalChitValue: number;
  memberCount: number;
  takenCount: number;
  totalCollected: number;
  totalScheduled: number;
  activeDueNo: number;
  firstDueDate: string;
  lastDueDate: string;
  inCharge: { id: string; name: string; mobile: string } | null;
  status: 'Active' | 'Completed';
  notes: string;
}

export interface DashboardSummary {
  kpis: {
    toCollect: number;
    collected: number;
    pending: number;
    overdueMembers: number;
    pendingPaymentsCount: number;
    collectionRate: number;
    grandTotalChitValue: number;
    grandTotalCollected: number;
    totalChits: number;
    totalMembers: number;
    totalSeats: number;
    totalPayouts: number;
    totalCommission: number;
    totalCash: number;
    totalOnline: number;
    todayCash: number;
    todayOnline: number;
    todayTotal: number;
  };
  chits: {
    id: string;
    title: string;
    type: ChitType;
    instalmentAmount: number;
    duration: number;
    memberCount: number;
    totalPerPerson: number;
    totalChitValue: number;
    collectionPerDue: number;
    activeDueNo: number;
    dueExpected: number;
    dueCollected: number;
    duePending: number;
    duePaidCount: number;
    dueNotPaidCount: number;
    overdueMembersCount: number;
    totalCollectedAllDues: number;
    inChargeName: string;
  }[];
}

export interface ReceiptData {
  id: string;
  receiptNo: string;
  chitTitle: string;
  chitType?: ChitType;
  memberName: string;
  memberMobile: string;
  amount: number;
  mode: PaymentMode;
  paidAt: string;
  allocations: { dueNo: number; amountApplied: number }[];
  note?: string;
  status: 'Active' | 'Cancelled';
  cancelReason?: string;
  cancelledAt?: string | null;
  collectedBy: string;
  cancelledBy?: string;
}
