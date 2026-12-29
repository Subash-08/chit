export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function formatCompactINR(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(0)}K`;
  return formatINR(amount);
}

export function formatDate(input?: string | Date | null): string {
  if (!input) return '-';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(input?: string | Date | null): string {
  if (!input) return '-';
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function durationUnit(type: 'Daily' | 'Weekly' | 'Monthly', count: number): string {
  if (type === 'Daily') return count === 1 ? 'day' : 'days';
  if (type === 'Weekly') return count === 1 ? 'week' : 'weeks';
  return count === 1 ? 'month' : 'months';
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function buildWhatsAppLink(
  mobile: string,
  memberName: string,
  chitTitle: string,
  dueAmount: number,
  dueNo?: number,
): string {
  const clean = mobile.replace(/\D/g, '').slice(-10);
  const msg = dueNo
    ? `Vanakkam ${memberName}, gentle reminder for ${chitTitle} — Due #${dueNo} amount ${formatINR(dueAmount)} is pending. Kindly pay at your convenience. Thank you!`
    : `Vanakkam ${memberName}, gentle reminder for ${chitTitle} — pending amount ${formatINR(dueAmount)}. Kindly pay at your convenience. Thank you!`;
  return `https://wa.me/91${clean}?text=${encodeURIComponent(msg)}`;
}
