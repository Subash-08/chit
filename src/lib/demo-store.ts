import bcrypt from 'bcryptjs';
import { encryptAadhaar } from './crypto';
import { computeDueStatus, computeEndDate, generateDueDates, getActiveDueNo, startOfDay } from './date';
import type { ChitType, DueStatus, PaymentMode, UserRole } from '@/types';

export interface DemoUser {
  _id: string;
  name: string;
  mobile: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoMember {
  _id: string;
  name: string;
  mobile: string;
  nomineeName: string;
  nomineeMobile: string;
  aadhaarEncrypted: string;
  aadhaarLast4: string;
  address: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoChit {
  _id: string;
  title: string;
  type: ChitType;
  instalmentAmount: number;
  duration: number;
  cycleCount: number;
  startDate: Date;
  endDate: Date;
  collectByDay: number | null;
  inChargeId: string;
  totalPerPerson: number;
  commissionPercent: number;
  status: 'Active' | 'Completed';
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoEnrolment {
  _id: string;
  chitId: string;
  memberId: string;
  ticketNo: number;
  joinedAt: Date;
  hasTakenPayout: boolean;
  payoutTakenAt: Date | null;
  payoutId: string | null;
  status: 'Active' | 'Completed';
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoDue {
  _id: string;
  chitId: string;
  enrolmentId: string;
  memberId: string;
  dueNo: number;
  dueDate: Date;
  amount: number;
  paidAmount: number;
  status: DueStatus;
  lastPaidAt: Date | null;
  lastPaymentMode: PaymentMode | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoPaymentAllocation {
  dueId: string;
  dueNo: number;
  amountApplied: number;
}

export interface DemoPayment {
  _id: string;
  receiptNo: string;
  chitId: string;
  enrolmentId: string;
  memberId: string;
  amount: number;
  mode: PaymentMode;
  paidAt: Date;
  allocations: DemoPaymentAllocation[];
  collectedBy: string;
  note: string;
  status: 'Active' | 'Cancelled';
  cancelReason: string;
  cancelledBy: string | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoPayout {
  _id: string;
  chitId: string;
  enrolmentId: string;
  memberId: string;
  turnNo: number;
  grossAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  reductionAmount: number;
  netPayoutAmount: number;
  mode: PaymentMode;
  paidAt: Date;
  paidBy: string;
  kulukkalDraw: {
    wasDrawn: boolean;
    drawnAt: Date | null;
    candidates: {
      enrolmentId: string;
      memberId: string;
      name: string;
      mobile: string;
    }[];
    winnerMemberId: string | null;
    winnerName: string;
  };
  complianceWarning: boolean;
  note: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoAuditLog {
  _id: string;
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  entity: string;
  entityId: string;
  chitId: string | null;
  summary: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface DemoStore {
  users: DemoUser[];
  members: DemoMember[];
  chits: DemoChit[];
  enrolments: DemoEnrolment[];
  dues: DemoDue[];
  payments: DemoPayment[];
  payouts: DemoPayout[];
  auditLogs: DemoAuditLog[];
  seq: number;
}

const globalForDemo = globalThis as typeof globalThis & {
  __chitDemoStore?: DemoStore;
};

export function isValidId(id: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(id);
}

export function nextObjectId(store: DemoStore): string {
  store.seq += 1;
  return `6700000000000000${store.seq.toString(16).padStart(8, '0')}`;
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

function addMonths(base: Date, months: number): Date {
  const d = new Date(base);
  d.setMonth(d.getMonth() + months);
  return d;
}

const FIRST_NAMES = [
  'Arjun', 'Bala', 'Chitra', 'Deepak', 'Eswar', 'Fathima', 'Ganesh', 'Harish', 'Indira', 'Jegan',
  'Karthik', 'Lakshmi', 'Manoj', 'Nandhini', 'Prabhu', 'Priya', 'Ramesh', 'Revathi', 'Sathish', 'Selvi',
  'Suresh', 'Tamilselvan', 'Uma', 'Vignesh', 'Yamuna', 'Anitha', 'Bharath', 'Divya', 'Elango', 'Gokul',
  'Hemalatha', 'Ilavarasan', 'Janani', 'Kavin', 'Lavanya', 'Muthu', 'Nithya', 'Pandi', 'Raghu', 'Sandhya',
  'Saravanan', 'Shanthi', 'Surya', 'Thamarai', 'Uday', 'Vanitha', 'Venkat', 'Vidhya', 'Yogesh', 'Aarthi',
  'Aravind', 'Dinesh', 'Gayathri', 'Jeeva', 'Kalai', 'Madhan', 'Meena', 'Naveen', 'Pavithra', 'Rajesh',
];

const LAST_NAMES = [
  'Murugan', 'Sundaram', 'Natarajan', 'Subramanian', 'Krishnan', 'Rajan', 'Palanisamy', 'Shanmugam', 'Velu', 'Perumal',
  'Gopal', 'Raman', 'Sekar', 'Marimuthu', 'Chelliah', 'Annamalai', 'Karuppiah', 'Durai', 'Arumugam', 'Kandasamy',
];

const AREAS = [
  'RS Puram, Coimbatore',
  'Gandhipuram, Coimbatore',
  'Peelamedu, Coimbatore',
  'Saibaba Colony, Coimbatore',
  'Singanallur, Coimbatore',
  'Anna Nagar, Madurai',
  'KK Nagar, Madurai',
  'Tallakulam, Madurai',
  'Thillai Nagar, Trichy',
  'Fairlands, Salem',
];

function createSeededDemoStore(): DemoStore {
  const now = new Date();
  const today = startOfDay(now);

  const store: DemoStore = {
    users: [],
    members: [],
    chits: [],
    enrolments: [],
    dues: [],
    payments: [],
    payouts: [],
    auditLogs: [],
    seq: 100,
  };

  const adminPassHash = bcrypt.hashSync('Admin@123', 8);
  const staffPassHash = bcrypt.hashSync('Chit@123', 8);

  const adminId = nextObjectId(store);
  const sankarId = nextObjectId(store);
  const mohanId = nextObjectId(store);
  const kumaranId = nextObjectId(store);

  store.users.push(
    {
      _id: adminId,
      name: 'Owner (Admin)',
      mobile: '9876543210',
      passwordHash: adminPassHash,
      role: 'admin',
      isActive: true,
      createdAt: addDays(today, -90),
      updatedAt: addDays(today, -90),
    },
    {
      _id: sankarId,
      name: 'Sankar',
      mobile: '9876543211',
      passwordHash: staffPassHash,
      role: 'in_charge',
      isActive: true,
      createdAt: addDays(today, -88),
      updatedAt: addDays(today, -88),
    },
    {
      _id: mohanId,
      name: 'Mohan',
      mobile: '9876543212',
      passwordHash: staffPassHash,
      role: 'in_charge',
      isActive: true,
      createdAt: addDays(today, -85),
      updatedAt: addDays(today, -85),
    },
    {
      _id: kumaranId,
      name: 'Kumaran',
      mobile: '9876543213',
      passwordHash: staffPassHash,
      role: 'in_charge',
      isActive: true,
      createdAt: addDays(today, -80),
      updatedAt: addDays(today, -80),
    },
  );

  // 3 chits totaling ₹37,00,000 across 60 enrolments (20 each)
  const janStart = addMonths(today, -2);
  const marStart = addDays(today, -28);
  const novStart = addDays(today, -5);

  const chitSpecs: {
    title: string;
    type: ChitType;
    instalmentAmount: number;
    duration: number;
    startDate: Date;
    collectByDay: number | null;
    inChargeId: string;
    notes: string;
  }[] = [
    {
      title: 'Jan Chit',
      type: 'Monthly',
      instalmentAmount: 5000,
      duration: 12,
      startDate: janStart,
      collectByDay: Math.min(today.getDate(), 28),
      inChargeId: sankarId,
      notes: 'Monthly ₹1,00,000 group managed by Sankar',
    },
    {
      title: 'Mar Chit',
      type: 'Weekly',
      instalmentAmount: 2500,
      duration: 20,
      startDate: marStart,
      collectByDay: null,
      inChargeId: mohanId,
      notes: 'Weekly ₹50,000 group managed by Mohan',
    },
    {
      title: 'Nov Chit',
      type: 'Daily',
      instalmentAmount: 1000,
      duration: 75,
      startDate: novStart,
      collectByDay: null,
      inChargeId: kumaranId,
      notes: 'Daily ₹20,000 group managed by Kumaran',
    },
  ];

  let receiptCounter = 1;
  const modes: PaymentMode[] = ['Cash', 'UPI', 'Bank'];

  for (let cIdx = 0; cIdx < chitSpecs.length; cIdx++) {
    const spec = chitSpecs[cIdx];
    const chitId = nextObjectId(store);
    const endDate = computeEndDate(spec.type, spec.startDate, spec.duration, spec.collectByDay);
    const totalPerPerson = spec.instalmentAmount * spec.duration;

    const chit: DemoChit = {
      _id: chitId,
      title: spec.title,
      type: spec.type,
      instalmentAmount: spec.instalmentAmount,
      duration: spec.duration,
      cycleCount: spec.duration,
      startDate: spec.startDate,
      endDate,
      collectByDay: spec.collectByDay,
      inChargeId: spec.inChargeId,
      totalPerPerson,
      commissionPercent: 5,
      status: 'Active',
      notes: spec.notes,
      createdAt: spec.startDate,
      updatedAt: spec.startDate,
    };
    store.chits.push(chit);

    const dueDates = generateDueDates(chit.type, chit.startDate, chit.duration, chit.collectByDay);
    const activeDueNo = getActiveDueNo(dueDates, now);

    const chitEnrolments: { enrol: DemoEnrolment; member: DemoMember }[] = [];

    // 20 members per chit = 60 enrolments total
    for (let mIdx = 0; mIdx < 20; mIdx++) {
      const globalIdx = cIdx * 20 + mIdx;
      const memberId = nextObjectId(store);
      const firstName = FIRST_NAMES[globalIdx % FIRST_NAMES.length];
      const lastName = LAST_NAMES[(globalIdx * 3) % LAST_NAMES.length];
      const nomFirst = FIRST_NAMES[(globalIdx + 7) % FIRST_NAMES.length];
      const mobile = `9${String(710000000 + globalIdx * 137 + 11).padStart(9, '0').slice(0, 9)}`;
      const nomineeMobile = `9${String(610000000 + globalIdx * 173 + 29).padStart(9, '0').slice(0, 9)}`;
      const aadhaarDigits = `4${String(12345678901 + globalIdx * 7919).slice(0, 11)}`;
      const { aadhaarEncrypted, aadhaarLast4 } = encryptAadhaar(aadhaarDigits);

      const member: DemoMember = {
        _id: memberId,
        name: `${firstName} ${lastName}`,
        mobile,
        nomineeName: `${nomFirst} ${lastName}`,
        nomineeMobile,
        aadhaarEncrypted,
        aadhaarLast4,
        address: AREAS[globalIdx % AREAS.length],
        createdAt: spec.startDate,
        updatedAt: spec.startDate,
      };
      store.members.push(member);

      const enrolmentId = nextObjectId(store);
      const enrol: DemoEnrolment = {
        _id: enrolmentId,
        chitId,
        memberId,
        ticketNo: mIdx + 1,
        joinedAt: spec.startDate,
        hasTakenPayout: false,
        payoutTakenAt: null,
        payoutId: null,
        status: 'Active',
        createdAt: spec.startDate,
        updatedAt: spec.startDate,
      };
      store.enrolments.push(enrol);
      chitEnrolments.push({ enrol, member });

      // Generate all scheduled dues for this enrolment
      const memberDues: DemoDue[] = dueDates.map((d, dIdx) => ({
        _id: nextObjectId(store),
        chitId,
        enrolmentId,
        memberId,
        dueNo: dIdx + 1,
        dueDate: d,
        amount: chit.instalmentAmount,
        paidAmount: 0,
        status: computeDueStatus(chit.instalmentAmount, 0, d, now),
        lastPaidAt: null,
        lastPaymentMode: null,
        createdAt: spec.startDate,
        updatedAt: spec.startDate,
      }));
      store.dues.push(...memberDues);

      // Seed realistic payments up to activeDueNo
      for (const due of memberDues) {
        if (due.dueNo > activeDueNo) break;

        let payAmt = 0;
        let payDate = new Date(due.dueDate);
        const mode = modes[(mIdx + due.dueNo + cIdx) % modes.length];

        if (due.dueNo < activeDueNo) {
          // Past dues: 17 full paid, 1 partial, 2 overdue
          if (mIdx === 18 && due.dueNo === activeDueNo - 1) {
            payAmt = Math.round(chit.instalmentAmount / 2);
          } else if (mIdx >= 18 && due.dueNo === activeDueNo - 1) {
            payAmt = 0; // Leave overdue
          } else {
            payAmt = chit.instalmentAmount;
          }
        } else {
          // Active due: 13 full paid (first 5 paid today so settlement & today stats work!), 2 partial, 5 not paid
          if (mIdx < 5) {
            payAmt = chit.instalmentAmount;
            payDate = new Date(today.getTime() + (9 + mIdx) * 3600_000);
          } else if (mIdx < 13) {
            payAmt = chit.instalmentAmount;
            payDate = new Date(Math.min(now.getTime(), new Date(due.dueDate).getTime() + 10 * 3600_000));
          } else if (mIdx < 15) {
            payAmt = Math.round(chit.instalmentAmount * 0.5);
            payDate = new Date(today.getTime() + 11 * 3600_000);
          } else {
            payAmt = 0;
          }
        }

        if (payAmt > 0) {
          due.paidAmount = payAmt;
          due.status = computeDueStatus(due.amount, due.paidAmount, due.dueDate, now);
          due.lastPaidAt = payDate;
          due.lastPaymentMode = mode;

          const receiptNo = `RCP-${now.getFullYear()}-${String(receiptCounter++).padStart(4, '0')}`;
          store.payments.push({
            _id: nextObjectId(store),
            receiptNo,
            chitId,
            enrolmentId,
            memberId,
            amount: payAmt,
            mode,
            paidAt: payDate,
            allocations: [{ dueId: due._id, dueNo: due.dueNo, amountApplied: payAmt }],
            collectedBy: spec.inChargeId,
            note: payAmt < due.amount ? 'Part payment' : '',
            status: 'Active',
            cancelReason: '',
            cancelledBy: null,
            cancelledAt: null,
            createdAt: payDate,
            updatedAt: payDate,
          });
        }
      }

      // Add one historical cancelled receipt on ticket #1 for demo audit visibility
      if (mIdx === 0) {
        const cancelDate = addDays(today, -1);
        const receiptNo = `RCP-${now.getFullYear()}-${String(receiptCounter++).padStart(4, '0')}`;
        store.payments.push({
          _id: nextObjectId(store),
          receiptNo,
          chitId,
          enrolmentId,
          memberId,
          amount: chit.instalmentAmount,
          mode: 'UPI',
          paidAt: cancelDate,
          allocations: [{ dueId: memberDues[0]._id, dueNo: 1, amountApplied: chit.instalmentAmount }],
          collectedBy: spec.inChargeId,
          note: 'Duplicate entry test',
          status: 'Cancelled',
          cancelReason: 'Duplicate receipt entered by mistake',
          cancelledBy: adminId,
          cancelledAt: cancelDate,
          createdAt: cancelDate,
          updatedAt: cancelDate,
        });
      }
    }

    // Seed 2 payouts per chit (6 payouts total)
    for (let turn = 1; turn <= 2; turn++) {
      const winnerItem = chitEnrolments[turn - 1];
      const payoutId = nextObjectId(store);
      const payoutDate = addDays(today, -(3 - turn) * (spec.type === 'Monthly' ? 20 : spec.type === 'Weekly' ? 7 : 2));
      const grossAmount = chit.instalmentAmount * chitEnrolments.length;
      const commPct = 5;
      const commissionAmount = Math.round((grossAmount * commPct) / 100);
      const reductionAmount = turn === 2 ? 1000 : 0;
      const netPayoutAmount = Math.max(0, grossAmount - commissionAmount - reductionAmount);
      const wasDrawn = turn === 2;
      const candidates = wasDrawn
        ? chitEnrolments.slice(1, 5).map((x) => ({
            enrolmentId: x.enrol._id,
            memberId: x.member._id,
            name: x.member.name,
            mobile: x.member.mobile,
          }))
        : [];

      store.payouts.push({
        _id: payoutId,
        chitId,
        enrolmentId: winnerItem.enrol._id,
        memberId: winnerItem.member._id,
        turnNo: turn,
        grossAmount,
        commissionPercent: commPct,
        commissionAmount,
        reductionAmount,
        netPayoutAmount,
        mode: turn === 1 ? 'Bank' : 'UPI',
        paidAt: payoutDate,
        paidBy: adminId,
        kulukkalDraw: {
          wasDrawn,
          drawnAt: wasDrawn ? payoutDate : null,
          candidates,
          winnerMemberId: wasDrawn ? winnerItem.member._id : null,
          winnerName: wasDrawn ? winnerItem.member.name : '',
        },
        complianceWarning: false,
        note: wasDrawn ? 'Kulukkal draw winner' : 'Direct request payout',
        createdAt: payoutDate,
        updatedAt: payoutDate,
      });

      winnerItem.enrol.hasTakenPayout = true;
      winnerItem.enrol.payoutTakenAt = payoutDate;
      winnerItem.enrol.payoutId = payoutId;
    }

    store.auditLogs.push({
      _id: nextObjectId(store),
      actorId: adminId,
      actorName: 'Owner (Admin)',
      actorRole: 'admin',
      action: 'CHIT_CREATED',
      entity: 'chit',
      entityId: chitId,
      chitId,
      summary: `Created ${chit.type} chit "${chit.title}" (₹${chit.instalmentAmount.toLocaleString('en-IN')} × ${chit.duration})`,
      metadata: {},
      createdAt: spec.startDate,
      updatedAt: spec.startDate,
    });
  }

  // Add a few recent payout & settlement audit logs
  for (const p of store.payouts.slice(0, 3)) {
    const chit = store.chits.find((c) => c._id === p.chitId);
    const member = store.members.find((m) => m._id === p.memberId);
    store.auditLogs.push({
      _id: nextObjectId(store),
      actorId: adminId,
      actorName: 'Owner (Admin)',
      actorRole: 'admin',
      action: 'PAYOUT_CONFIRMED',
      entity: 'payout',
      entityId: p._id,
      chitId: p.chitId,
      summary: `Payout #${p.turnNo} confirmed for ${member?.name || 'Member'} in ${chit?.title || 'Chit'}: ₹${p.netPayoutAmount.toLocaleString('en-IN')} (${p.mode})`,
      metadata: {},
      createdAt: p.paidAt,
      updatedAt: p.paidAt,
    });
  }

  store.auditLogs.push({
    _id: nextObjectId(store),
    actorId: sankarId,
    actorName: 'Sankar',
    actorRole: 'in_charge',
    action: 'CASH_SETTLEMENT',
    entity: 'settlement',
    entityId: '',
    chitId: null,
    summary: 'Day closing settlement by Sankar: Counted ₹25,000 (System cash ₹25,000, Diff ₹0)',
    metadata: { totalCounted: 25000, expectedCash: 25000, diff: 0 },
    createdAt: addDays(today, -1),
    updatedAt: addDays(today, -1),
  });

  return store;
}

export function getDemoStore(): DemoStore {
  if (!globalForDemo.__chitDemoStore) {
    globalForDemo.__chitDemoStore = createSeededDemoStore();
  }
  return globalForDemo.__chitDemoStore;
}

