'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import EventSeatOutlinedIcon from '@mui/icons-material/EventSeatOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import DonutLargeRoundedIcon from '@mui/icons-material/DonutLargeRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import { AppShell } from '@/components/AppShell';
import { useAuth } from '@/components/Providers';
import { ChitTypeChip } from '@/components/StatusChip';
import { ChitCollectionBars, PaymentSplitDonut } from '@/components/Charts';
import type { DashboardSummary } from '@/types';
import { durationUnit, formatINR } from '@/lib/format';
import { BRAND } from '@/lib/theme';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    fetch('/api/dashboard/summary')
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.message || 'Failed to load dashboard');
        setData(j);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user]);

  const k = data?.kpis;

  return (
    <AppShell>
      {/* Greeting header inspired by Reference Screenshot #3 */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.25 }}>
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
            Welcome Back,
          </Typography>
          <Typography variant="h4" sx={{ fontSize: { xs: '1.6rem', md: '1.95rem' }, fontWeight: 800 }}>
            {user?.name}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton
            onClick={() => router.push('/reports?open=unpaid')}
            sx={{ bgcolor: '#FFFFFF', border: `1px solid ${BRAND.border}` }}
            aria-label="Overdue alerts"
          >
            <NotificationsOutlinedIcon fontSize="small" />
          </IconButton>
          <IconButton
            onClick={async () => {
              await logout();
              router.replace('/login');
            }}
            sx={{ display: { xs: 'inline-flex', md: 'none' }, bgcolor: '#FFFFFF', border: `1px solid ${BRAND.border}` }}
            aria-label="Sign out"
          >
            <LogoutRoundedIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : k && (
        <Stack spacing={2.25}>
          {/* Hero Today / Active Cycle Collection Card with Cash | Online Split (Screenshot #3) */}
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2.5, md: 3 },
              borderRadius: 4,
              bgcolor: '#FFFFFF',
              textAlign: 'center',
              boxShadow: '0 6px 24px rgba(14,107,78,0.06)',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Active Cycle Collected (of {formatINR(k.toCollect)})
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 800, color: BRAND.greenBright, fontSize: { xs: '2rem', md: '2.4rem' }, my: 0.75 }}>
              {formatINR(k.collected)}
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 2,
                pt: 1.75,
                mt: 1,
                borderTop: `1px solid ${BRAND.border}`,
              }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.06em' }}>
                  CASH (ALL)
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{formatINR(k.totalCash)}</Typography>
              </Box>
              <Box sx={{ borderLeft: `1px solid ${BRAND.border}` }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.06em' }}>
                  UPI / BANK
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>{formatINR(k.totalOnline)}</Typography>
              </Box>
            </Box>
          </Paper>

          {/* 6-Tile Icon KPI Grid inspired by Reference Screenshot #3 */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(3, 1fr)', md: 'repeat(6, 1fr)' },
              gap: 1.35,
            }}
          >
            <MiniStat icon={<GroupsOutlinedIcon fontSize="small" />} iconBg={BRAND.greenSoft} iconColor={BRAND.green} value={String(k.totalChits)} label="Active Chits" />
            <MiniStat icon={<PeopleOutlineRoundedIcon fontSize="small" />} iconBg={BRAND.blueBg} iconColor={BRAND.blue} value={String(k.totalMembers)} label="Members" />
            <MiniStat icon={<EventSeatOutlinedIcon fontSize="small" />} iconBg={BRAND.purpleBg} iconColor={BRAND.purple} value={String(k.totalSeats)} label="Total Seats" />
            <MiniStat icon={<GavelOutlinedIcon fontSize="small" />} iconBg={BRAND.amberBg} iconColor={BRAND.amber} value={String(k.totalPayouts)} label="Payouts Done" />
            <MiniStat icon={<ScheduleRoundedIcon fontSize="small" />} iconBg={BRAND.redBg} iconColor={BRAND.red} value={String(k.overdueMembers)} label="Overdue" />
            <MiniStat icon={<DonutLargeRoundedIcon fontSize="small" />} iconBg="#CCFBF1" iconColor="#0F766E" value={`${k.collectionRate}%`} label="Collected Rate" />
          </Box>

          {/* Portfolio Summary Card (Screenshot #3) */}
          <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 4, bgcolor: '#FFFFFF' }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Portfolio
            </Typography>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 1.5,
                mt: 1.25,
              }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>CHIT VALUE</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: { xs: '0.95rem', md: '1.2rem' } }}>{formatINR(k.grandTotalChitValue)}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>COMMISSION</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: BRAND.purple, fontSize: { xs: '0.95rem', md: '1.2rem' } }}>{formatINR(k.totalCommission)}</Typography>
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>PENDING DUE</Typography>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: BRAND.amber, fontSize: { xs: '0.95rem', md: '1.2rem' } }}>{formatINR(k.pending)}</Typography>
              </Box>
            </Box>
          </Paper>

          {/* Charts Row: Cash vs Online Donut (Screenshot #5) + Collection Bars (Screenshot #8) */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 4, bgcolor: '#FFFFFF' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>
                Receipt Mode Breakdown
              </Typography>
              <PaymentSplitDonut cash={k.totalCash} online={k.totalOnline} />
            </Paper>
            <Paper variant="outlined" sx={{ p: 2.25, borderRadius: 4, bgcolor: '#FFFFFF' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                Current Due Collection by Chit
              </Typography>
              <ChitCollectionBars
                items={(data?.chits || []).map((c) => ({
                  label: c.title.replace(/\s*Chit$/i, ''),
                  collected: c.dueCollected,
                  expected: c.dueExpected,
                }))}
              />
            </Paper>
          </Box>

          {/* Attention Needed Callout (Screenshot #3) */}
          {(k.overdueMembers > 0 || k.pendingPaymentsCount > 0) && (
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
                Attention Needed
              </Typography>
              <Paper
                component={Link}
                href="/reports?open=unpaid"
                variant="outlined"
                sx={{
                  p: 2,
                  borderRadius: 3.5,
                  bgcolor: '#FFFBEB',
                  borderColor: '#FDE68A',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  '&:hover': { borderColor: BRAND.amber },
                }}
              >
                <WarningAmberRoundedIcon sx={{ color: BRAND.amber }} />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: BRAND.amberText }}>
                    {k.pendingPaymentsCount} unpaid/partial dues ({k.overdueMembers} overdue members)
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Tap to open Not Paid List and send WhatsApp reminders
                  </Typography>
                </Box>
                <ChevronRightRoundedIcon sx={{ color: BRAND.amber }} />
              </Paper>
            </Box>
          )}

          {/* Chit Cards */}
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Active Chits</Typography>
              <Button size="small" component={Link} href="/members">View members</Button>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 1.75 }}>
              {(data?.chits || []).map((c) => {
                const pct = c.dueExpected > 0 ? Math.round((c.dueCollected / c.dueExpected) * 100) : 0;
                return (
                  <Paper
                    key={c.id}
                    variant="outlined"
                    component={Link}
                    href={`/collection?chitId=${c.id}`}
                    sx={{
                      p: 2.25,
                      borderRadius: 4,
                      bgcolor: '#FFFFFF',
                      display: 'block',
                      transition: 'border-color 0.15s, transform 0.12s',
                      '&:hover': { borderColor: BRAND.green, transform: 'translateY(-1px)' },
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{c.title}</Typography>
                      <ChitTypeChip type={c.type} />
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.25 }}>
                      {formatINR(c.instalmentAmount)} × {c.duration} {durationUnit(c.type, c.duration)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                      {c.memberCount} members · {c.inChargeName} · {formatINR(c.totalChitValue)}
                    </Typography>
                    <LinearProgress
                      variant="determinate"
                      value={pct}
                      sx={{
                        height: 7,
                        borderRadius: 99,
                        bgcolor: '#E5EFEA',
                        '& .MuiLinearProgress-bar': { bgcolor: BRAND.greenBright, borderRadius: 99 },
                      }}
                    />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.85 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={600}>
                        Due #{c.activeDueNo} · {c.duePaidCount}/{c.memberCount} paid
                      </Typography>
                      <Typography variant="caption" fontWeight={700} color={BRAND.green}>
                        {formatINR(c.dueCollected)}
                      </Typography>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          </Box>

          {/* Mobile quick access row for Members, Payouts, Users */}
          <Box sx={{ display: { xs: 'grid', md: 'none' }, gridTemplateColumns: user?.role === 'admin' ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)', gap: 1 }}>
            <Button variant="outlined" size="small" component={Link} href="/members" sx={{ bgcolor: '#FFFFFF' }}>Members</Button>
            <Button variant="outlined" size="small" component={Link} href="/payouts" sx={{ bgcolor: '#FFFFFF' }}>Payouts</Button>
            {user?.role === 'admin' && (
              <Button variant="outlined" size="small" component={Link} href="/users" sx={{ bgcolor: '#FFFFFF' }}>Users</Button>
            )}
          </Box>
        </Stack>
      )}
    </AppShell>
  );
}

function MiniStat({
  icon,
  iconBg,
  iconColor,
  value,
  label,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  value: string;
  label: string;
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.5,
        borderRadius: 3.5,
        bgcolor: '#FFFFFF',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.6,
      }}
    >
      <Box sx={{ width: 32, height: 32, borderRadius: 2, bgcolor: iconBg, color: iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </Box>
      <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.1, fontSize: '1.15rem' }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem', fontWeight: 600 }}>
        {label}
      </Typography>
    </Paper>
  );
}
