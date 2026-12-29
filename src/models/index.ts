import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, trim: true, match: /^\d{10}$/ },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'in_charge'], default: 'in_charge' },
    isActive: { type: Boolean, default: true },
  },
  { collection: 'users', timestamps: true },
);

const MemberSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, unique: true, trim: true, match: /^\d{10}$/ },
    nomineeName: { type: String, required: true, trim: true },
    nomineeMobile: { type: String, required: true, trim: true, match: /^\d{10}$/ },
    aadhaarEncrypted: { type: String, default: '', select: false },
    aadhaarLast4: { type: String, default: '', maxlength: 4 },
    address: { type: String, default: '', trim: true },
  },
  { collection: 'members', timestamps: true },
);

const ChitSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ['Daily', 'Weekly', 'Monthly'], required: true },
    instalmentAmount: { type: Number, required: true, min: 1 },
    duration: { type: Number, required: true, min: 1 },
    cycleCount: { type: Number, required: true, min: 1 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    collectByDay: { type: Number, default: null },
    inChargeId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    totalPerPerson: { type: Number, required: true, min: 1 },
    commissionPercent: { type: Number, default: 5, min: 0, max: 100 },
    status: { type: String, enum: ['Active', 'Completed'], default: 'Active' },
    notes: { type: String, default: '', trim: true },
  },
  { collection: 'chits', timestamps: true },
);

const EnrolmentSchema = new Schema(
  {
    chitId: { type: Schema.Types.ObjectId, ref: 'Chit', required: true, index: true },
    memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    ticketNo: { type: Number, required: true, min: 1 },
    joinedAt: { type: Date, default: () => new Date() },
    hasTakenPayout: { type: Boolean, default: false },
    payoutTakenAt: { type: Date, default: null },
    payoutId: { type: Schema.Types.ObjectId, ref: 'Payout', default: null },
    status: { type: String, enum: ['Active', 'Completed'], default: 'Active' },
  },
  { collection: 'enrolments', timestamps: true },
);
EnrolmentSchema.index({ chitId: 1, memberId: 1 }, { unique: true });
EnrolmentSchema.index({ chitId: 1, ticketNo: 1 }, { unique: true });

const DueSchema = new Schema(
  {
    chitId: { type: Schema.Types.ObjectId, ref: 'Chit', required: true, index: true },
    enrolmentId: { type: Schema.Types.ObjectId, ref: 'Enrolment', required: true, index: true },
    memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    dueNo: { type: Number, required: true, min: 1 },
    dueDate: { type: Date, required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    paidAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['Paid', 'Partial', 'Pending', 'Overdue', 'Upcoming'],
      default: 'Upcoming',
      index: true,
    },
    lastPaidAt: { type: Date, default: null },
    lastPaymentMode: { type: String, enum: ['Cash', 'UPI', 'Bank', null], default: null },
  },
  { collection: 'dues', timestamps: true },
);
DueSchema.index({ enrolmentId: 1, dueNo: 1 }, { unique: true });

const PaymentSchema = new Schema(
  {
    receiptNo: { type: String, required: true, unique: true, index: true },
    chitId: { type: Schema.Types.ObjectId, ref: 'Chit', required: true, index: true },
    enrolmentId: { type: Schema.Types.ObjectId, ref: 'Enrolment', required: true, index: true },
    memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
    mode: { type: String, enum: ['Cash', 'UPI', 'Bank'], required: true },
    paidAt: { type: Date, default: () => new Date(), index: true },
    allocations: [
      {
        _id: false,
        dueId: { type: Schema.Types.ObjectId, ref: 'Due', required: true },
        dueNo: { type: Number, required: true },
        amountApplied: { type: Number, required: true },
      },
    ],
    collectedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    note: { type: String, default: '', trim: true },
    status: { type: String, enum: ['Active', 'Cancelled'], default: 'Active', index: true },
    cancelReason: { type: String, default: '' },
    cancelledBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    cancelledAt: { type: Date, default: null },
  },
  { collection: 'payments', timestamps: true },
);

const PayoutSchema = new Schema(
  {
    chitId: { type: Schema.Types.ObjectId, ref: 'Chit', required: true, index: true },
    enrolmentId: { type: Schema.Types.ObjectId, ref: 'Enrolment', required: true, index: true },
    memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true, index: true },
    turnNo: { type: Number, required: true, min: 1 },
    grossAmount: { type: Number, required: true, min: 1 },
    commissionPercent: { type: Number, default: 0, min: 0, max: 100 },
    commissionAmount: { type: Number, default: 0, min: 0 },
    reductionAmount: { type: Number, default: 0, min: 0 },
    netPayoutAmount: { type: Number, required: true, min: 0 },
    mode: { type: String, enum: ['Cash', 'UPI', 'Bank'], required: true },
    paidAt: { type: Date, default: () => new Date(), index: true },
    paidBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    kulukkalDraw: {
      wasDrawn: { type: Boolean, default: false },
      drawnAt: { type: Date, default: null },
      candidates: [
        {
          _id: false,
          enrolmentId: { type: Schema.Types.ObjectId, ref: 'Enrolment', required: true },
          memberId: { type: Schema.Types.ObjectId, ref: 'Member', required: true },
          name: { type: String, required: true },
          mobile: { type: String, required: true },
        },
      ],
      winnerMemberId: { type: Schema.Types.ObjectId, ref: 'Member', default: null },
      winnerName: { type: String, default: '' },
    },
    complianceWarning: { type: Boolean, default: false },
    note: { type: String, default: '', trim: true },
  },
  { collection: 'payouts', timestamps: true },
);

const AuditLogSchema = new Schema(
  {
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    actorName: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    entity: { type: String, required: true },
    entityId: { type: String, default: '' },
    chitId: { type: Schema.Types.ObjectId, ref: 'Chit', default: null, index: true },
    summary: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { collection: 'auditLogs', timestamps: true },
);

export const User = mongoose.models.User || mongoose.model('User', UserSchema);
export const Member = mongoose.models.Member || mongoose.model('Member', MemberSchema);
export const Chit = mongoose.models.Chit || mongoose.model('Chit', ChitSchema);
export const Enrolment = mongoose.models.Enrolment || mongoose.model('Enrolment', EnrolmentSchema);
export const Due = mongoose.models.Due || mongoose.model('Due', DueSchema);
export const Payment = mongoose.models.Payment || mongoose.model('Payment', PaymentSchema);
export const Payout = mongoose.models.Payout || mongoose.model('Payout', PayoutSchema);
export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);
