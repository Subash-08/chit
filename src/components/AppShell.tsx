'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Avatar,
  Badge,
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import LayersRoundedIcon from '@mui/icons-material/LayersRounded';
import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import PaymentsRoundedIcon from '@mui/icons-material/PaymentsRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import CalculateRoundedIcon from '@mui/icons-material/CalculateRounded';
import AssessmentRoundedIcon from '@mui/icons-material/AssessmentRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import MoreHorizRoundedIcon from '@mui/icons-material/MoreHorizRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import { useAuth } from './Providers';
import { BrandLogo, BrandMark } from './BrandLogo';
import { BRAND } from '@/lib/theme';

const SIDEBAR_WIDTH = 240;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const muiTheme = useTheme();
  const isDesktop = useMediaQuery(muiTheme.breakpoints.up('md'));
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [overdueCount, setOverdueCount] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch('/api/dashboard/summary')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.kpis?.overdueMembers !== undefined) {
          setOverdueCount(d.kpis.overdueMembers);
        }
      })
      .catch(() => {});
  }, [user, pathname]);

  if (loading || !user) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: BRAND.bg }}>
        <CircularProgress color="primary" />
      </Box>
    );
  }

  const isAdmin = user.role === 'admin';

  const desktopNav = [
    { label: 'Dashboard', href: '/', icon: <HomeRoundedIcon fontSize="small" /> },
    { label: 'Chit Groups', href: '/chits', icon: <LayersRoundedIcon fontSize="small" /> },
    { label: 'Members', href: '/members', icon: <PeopleRoundedIcon fontSize="small" /> },
    { label: 'Collection', href: '/collection', icon: <PaymentsRoundedIcon fontSize="small" /> },
    { label: 'Payouts', href: '/payouts', icon: <EmojiEventsRoundedIcon fontSize="small" /> },
    { label: 'Settlement', href: '/settlement', icon: <CalculateRoundedIcon fontSize="small" /> },
    { label: 'Reports', href: '/reports', icon: <AssessmentRoundedIcon fontSize="small" /> },
    ...(isAdmin
      ? [{ label: 'Users & Audit', href: '/users', icon: <AdminPanelSettingsRoundedIcon fontSize="small" /> }]
      : []),
  ];

  // Mobile 5-tab bottom nav with direct access to Members & Payouts + More drawer for Chits/Settlement/Reports/Users
  const mobileNav = [
    { label: 'Home', href: '/', icon: <HomeRoundedIcon sx={{ fontSize: 21 }} /> },
    { label: 'Members', href: '/members', icon: <PeopleRoundedIcon sx={{ fontSize: 21 }} /> },
    { label: 'Collect', href: '/collection', icon: <PaymentsRoundedIcon sx={{ fontSize: 21 }} /> },
    { label: 'Payouts', href: '/payouts', icon: <EmojiEventsRoundedIcon sx={{ fontSize: 21 }} /> },
  ];

  const mobileMoreItems = [
    { label: 'Chit Groups & P&L', href: '/chits', icon: <LayersRoundedIcon fontSize="small" /> },
    { label: 'Settlement (Day Close)', href: '/settlement', icon: <CalculateRoundedIcon fontSize="small" /> },
    { label: 'Reports & Export', href: '/reports', icon: <AssessmentRoundedIcon fontSize="small" /> },
    ...(isAdmin
      ? [{ label: 'Users & Audit Log', href: '/users', icon: <AdminPanelSettingsRoundedIcon fontSize="small" /> }]
      : []),
  ];

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const isMoreActive = mobileMoreItems.some((item) => isActive(item.href));
  const showAutoBack =
    pathname !== '/' &&
    pathname !== '/chits/new' &&
    !pathname.startsWith('/ledger/');

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const pageTitle = (() => {
    if (pathname === '/') return 'Dashboard';
    if (pathname.startsWith('/chits/new')) return 'Create Chit Plan';
    if (pathname.startsWith('/chits')) return 'Chit Groups';
    if (pathname.startsWith('/members')) return 'Members';
    if (pathname.startsWith('/collection')) return 'Collection';
    if (pathname.startsWith('/ledger')) return 'Member Ledger';
    if (pathname.startsWith('/payouts')) return 'Payouts & Kulukkal';
    if (pathname.startsWith('/settlement')) return 'Cash Settlement';
    if (pathname.startsWith('/reports')) return 'Reports';
    if (pathname.startsWith('/users')) return 'Users & Audit';
    return 'ChitKanakku';
  })();

  const userInitial = (user.name || 'U').trim().charAt(0).toUpperCase();
  const todayLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: BRAND.bg }}>
      {isDesktop && (
        <Box
          component="aside"
          sx={{
            width: SIDEBAR_WIDTH,
            flexShrink: 0,
            bgcolor: BRAND.sidebar,
            color: '#FFFFFF',
            display: 'flex',
            flexDirection: 'column',
            position: 'fixed',
            top: 0,
            bottom: 0,
            left: 0,
            zIndex: 100,
          }}
        >
          <Box sx={{ px: 2.25, py: 2.75 }}>
            <Link href="/">
              <BrandLogo size={34} dark />
            </Link>
          </Box>

          <Box sx={{ px: 1.5, display: 'flex', flexDirection: 'column', gap: 0.4, flex: 1 }}>
            {desktopNav.map((item) => {
              const active = isActive(item.href);
              return (
                <ButtonBase
                  key={item.href}
                  component={Link}
                  href={item.href}
                  sx={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    px: 1.75,
                    py: 1.15,
                    borderRadius: 2.5,
                    color: active ? '#FFFFFF' : 'rgba(255,255,255,0.74)',
                    bgcolor: active ? BRAND.sidebarActive : 'transparent',
                    borderLeft: active ? `3px solid ${BRAND.greenBright}` : '3px solid transparent',
                    gap: 1.35,
                    transition: 'all 0.15s',
                    '&:hover': { bgcolor: BRAND.sidebarHover, color: '#FFFFFF' },
                  }}
                >
                  {item.icon}
                  <Typography variant="body2" sx={{ fontWeight: active ? 700 : 500 }}>
                    {item.label}
                  </Typography>
                </ButtonBase>
              );
            })}
          </Box>

          <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
          <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Box sx={{ overflow: 'hidden' }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: '#FFFFFF' }} noWrap>
                {user.name}
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)' }} noWrap>
                {isAdmin ? 'Admin / Owner' : 'In-charge'} · {user.mobile}
              </Typography>
            </Box>
            <Tooltip title="Sign out">
              <IconButton
                onClick={async () => {
                  await logout();
                  router.replace('/login');
                }}
                sx={{ color: 'rgba(255,255,255,0.75)', '&:hover': { color: '#FFFFFF' } }}
              >
                <LogoutRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      )}

      <Box
        component="main"
        sx={{
          flex: 1,
          ml: isDesktop ? `${SIDEBAR_WIDTH}px` : 0,
          pb: isDesktop ? 4 : '84px',
          minWidth: 0,
          width: isDesktop ? `calc(100% - ${SIDEBAR_WIDTH}px)` : '100%',
          maxWidth: '100%',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Refined Sticky Top ERP Navbar */}
        <Box
          component="header"
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 90,
            height: { xs: 56, md: 60 },
            px: { xs: 1.5, sm: 2, md: 2.5 },
            bgcolor: 'rgba(255,255,255,0.96)',
            backdropFilter: 'blur(8px)',
            borderBottom: `1px solid ${BRAND.border}`,
            boxShadow: '0 1px 3px rgba(10,37,32,0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          {/* Left: Brand mark (mobile) + Breadcrumb & Page Title */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
            {!isDesktop && (
              <Link href="/" style={{ display: 'flex', flexShrink: 0 }}>
                <BrandMark size={30} />
              </Link>
            )}
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="caption"
                sx={{
                  display: { xs: 'none', md: 'flex' },
                  alignItems: 'center',
                  gap: 0.5,
                  color: BRAND.textMuted,
                  fontWeight: 600,
                  fontSize: '0.68rem',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  lineHeight: 1.1,
                }}
              >
                ChitKanakku <Box component="span" sx={{ color: '#A3B5AD' }}>/</Box> {pageTitle}
              </Typography>
              <Typography
                sx={{
                  fontWeight: 800,
                  color: BRAND.text,
                  fontSize: { xs: '1rem', md: '1.08rem' },
                  lineHeight: 1.2,
                }}
                noWrap
              >
                {pageTitle}
              </Typography>
            </Box>
          </Box>

          {/* Right: Date pill + Quick Actions + Live Alerts + Profile Menu */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.75, md: 1.25 } }}>
            {isDesktop && (
              <Box
                sx={{
                  display: { xs: 'none', lg: 'flex' },
                  alignItems: 'center',
                  gap: 0.65,
                  px: 1.25,
                  py: 0.55,
                  borderRadius: 1,
                  bgcolor: '#F3F7F5',
                  border: `1px solid ${BRAND.border}`,
                  color: BRAND.textMuted,
                }}
              >
                <CalendarTodayOutlinedIcon sx={{ fontSize: 13 }} />
                <Typography sx={{ fontSize: '0.73rem', fontWeight: 600 }}>{todayLabel}</Typography>
              </Box>
            )}

            {isDesktop && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                {isAdmin && (
                  <Button
                    component={Link}
                    href="/chits/new"
                    size="small"
                    variant="outlined"
                    startIcon={<AddRoundedIcon sx={{ fontSize: '16px !important' }} />}
                    sx={{ py: 0.5, px: 1.4, fontSize: '0.78rem', height: 34, bgcolor: '#FFFFFF' }}
                  >
                    New Chit
                  </Button>
                )}
                <Button
                  component={Link}
                  href="/collection"
                  size="small"
                  variant="contained"
                  startIcon={<PaymentsRoundedIcon sx={{ fontSize: '15px !important' }} />}
                  sx={{ py: 0.5, px: 1.5, fontSize: '0.78rem', height: 34 }}
                >
                  Collect
                </Button>
              </Box>
            )}

            {isDesktop && <Divider orientation="vertical" flexItem sx={{ my: 1.5, borderColor: BRAND.border }} />}

            <Tooltip title={overdueCount > 0 ? `${overdueCount} overdue member(s)` : 'No overdue alerts'}>
              <IconButton
                component={Link}
                href="/reports?open=unpaid"
                size="small"
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 1,
                  border: `1px solid ${BRAND.border}`,
                  bgcolor: overdueCount > 0 ? '#FEF2F2' : '#FFFFFF',
                  color: overdueCount > 0 ? BRAND.redText : BRAND.text,
                  '&:hover': { bgcolor: overdueCount > 0 ? BRAND.redBg : BRAND.greenSoft },
                }}
              >
                <Badge
                  badgeContent={overdueCount}
                  color="error"
                  max={99}
                  sx={{ '& .MuiBadge-badge': { fontSize: '0.62rem', height: 16, minWidth: 16, fontWeight: 700 } }}
                >
                  <NotificationsOutlinedIcon sx={{ fontSize: 18 }} />
                </Badge>
              </IconButton>
            </Tooltip>

            {/* Interactive Account Trigger */}
            <ButtonBase
              onClick={(e) => setMenuAnchor(e.currentTarget)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                pl: 0.5,
                pr: { xs: 0.5, sm: 1 },
                py: 0.4,
                borderRadius: 1,
                border: `1px solid ${BRAND.border}`,
                bgcolor: '#FFFFFF',
                '&:hover': { bgcolor: '#F3F7F5', borderColor: '#B8CBC2' },
              }}
            >
              <Avatar
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  bgcolor: BRAND.navy,
                  color: BRAND.greenBright,
                  borderRadius: 1,
                }}
              >
                {userInitial}
              </Avatar>
              <Box sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'left', lineHeight: 1.15 }}>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: BRAND.text }} noWrap>
                  {user.name}
                </Typography>
                <Typography sx={{ fontSize: '0.66rem', color: BRAND.textMuted, fontWeight: 600 }}>
                  {isAdmin ? 'Admin / Owner' : 'In-charge'}
                </Typography>
              </Box>
              <KeyboardArrowDownRoundedIcon sx={{ display: { xs: 'none', sm: 'block' }, fontSize: 18, color: BRAND.textMuted }} />
            </ButtonBase>

            <Menu
              anchorEl={menuAnchor}
              open={Boolean(menuAnchor)}
              onClose={() => setMenuAnchor(null)}
              transformOrigin={{ horizontal: 'right', vertical: 'top' }}
              anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
              PaperProps={{
                elevation: 0,
                sx: {
                  mt: 1,
                  minWidth: 220,
                  borderRadius: 1.5,
                  border: `1px solid ${BRAND.border}`,
                  boxShadow: '0 10px 30px rgba(8,37,28,0.1)',
                },
              }}
            >
              <Box sx={{ px: 2, py: 1.25 }}>
                <Typography variant="body2" fontWeight={700}>{user.name}</Typography>
                <Typography variant="caption" color="text.secondary">{user.mobile}</Typography>
                <Box sx={{ mt: 0.75 }}>
                  <Chip
                    size="small"
                    label={isAdmin ? 'Admin / Owner' : 'In-charge'}
                    sx={{
                      height: 20,
                      fontSize: '0.68rem',
                      bgcolor: isAdmin ? BRAND.blueBg : BRAND.greenSoft,
                      color: isAdmin ? BRAND.blueText : BRAND.greenDark,
                      fontWeight: 700,
                    }}
                  />
                </Box>
              </Box>
              <Divider />
              <MenuItem
                component={Link}
                href="/settlement"
                onClick={() => setMenuAnchor(null)}
                sx={{ fontSize: '0.84rem', py: 1 }}
              >
                <ListItemIcon><CalculateRoundedIcon fontSize="small" /></ListItemIcon>
                Cash Settlement
              </MenuItem>
              {isAdmin && (
                <MenuItem
                  component={Link}
                  href="/users"
                  onClick={() => setMenuAnchor(null)}
                  sx={{ fontSize: '0.84rem', py: 1 }}
                >
                  <ListItemIcon><AdminPanelSettingsRoundedIcon fontSize="small" /></ListItemIcon>
                  Users &amp; Audit Log
                </MenuItem>
              )}
              <Divider />
              <MenuItem
                onClick={async () => {
                  setMenuAnchor(null);
                  await logout();
                  router.replace('/login');
                }}
                sx={{ fontSize: '0.84rem', py: 1, color: BRAND.redText }}
              >
                <ListItemIcon><LogoutRoundedIcon fontSize="small" sx={{ color: BRAND.redText }} /></ListItemIcon>
                Sign out
              </MenuItem>
            </Menu>
          </Box>
        </Box>

        <Box
          sx={{
            width: '100%',
            px: { xs: 1.5, sm: 2, md: 2.5 },
            pt: { xs: 1.25, md: 2 },
          }}
        >
          {showAutoBack && (
            <ButtonBase
              onClick={handleBack}
              aria-label="Go back"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.5,
                px: 1,
                py: 0.45,
                mb: 0.75,
                ml: -0.75,
                borderRadius: 1,
                color: BRAND.textMuted,
                '&:hover': { bgcolor: '#E6EFEA', color: BRAND.text },
              }}
            >
              <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
              <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.82rem' }}>
                Back
              </Typography>
            </ButtonBase>
          )}
          {children}
        </Box>
      </Box>

      {!isDesktop && (
        <>
          <Paper
            component="nav"
            elevation={0}
            sx={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              borderTop: `1px solid ${BRAND.border}`,
              borderRadius: 0,
              bgcolor: '#FFFFFF',
              px: 0.75,
              pt: 0.75,
              pb: 'calc(env(safe-area-inset-bottom, 0px) + 8px)',
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              zIndex: 120,
            }}
          >
            {mobileNav.map((item) => {
              const active = isActive(item.href);
              return (
                <ButtonBase
                  key={item.href}
                  component={Link}
                  href={item.href}
                  sx={{
                    flexDirection: 'column',
                    gap: 0.35,
                    py: 0.65,
                    borderRadius: 1.5,
                    color: active ? BRAND.green : BRAND.textMuted,
                    bgcolor: active ? BRAND.greenSoft : 'transparent',
                    transition: 'all 0.15s',
                  }}
                >
                  {item.icon}
                  <Typography sx={{ fontSize: '0.7rem', fontWeight: active ? 700 : 500 }}>
                    {item.label}
                  </Typography>
                </ButtonBase>
              );
            })}
            <ButtonBase
              onClick={() => setMoreOpen(true)}
              sx={{
                flexDirection: 'column',
                gap: 0.35,
                py: 0.65,
                borderRadius: 1.5,
                color: isMoreActive || moreOpen ? BRAND.green : BRAND.textMuted,
                bgcolor: isMoreActive || moreOpen ? BRAND.greenSoft : 'transparent',
                transition: 'all 0.15s',
              }}
            >
              <MoreHorizRoundedIcon sx={{ fontSize: 21 }} />
              <Typography sx={{ fontSize: '0.7rem', fontWeight: isMoreActive || moreOpen ? 700 : 500 }}>
                More
              </Typography>
            </ButtonBase>
          </Paper>

          <Drawer
            anchor="bottom"
            open={moreOpen}
            onClose={() => setMoreOpen(false)}
            PaperProps={{
              sx: {
                borderRadius: '8px 8px 0 0',
                px: 2,
                pt: 2,
                pb: 'calc(env(safe-area-inset-bottom, 0px) + 18px)',
              },
            }}
          >
            <Typography variant="subtitle2" color="text.secondary" sx={{ fontWeight: 700, mb: 1.25, px: 0.5 }}>
              More Menu
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              {mobileMoreItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <ButtonBase
                    key={item.href}
                    component={Link}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    sx={{
                      width: '100%',
                      justifyContent: 'flex-start',
                      gap: 1.5,
                      px: 1.75,
                      py: 1.35,
                      borderRadius: 1.5,
                      bgcolor: active ? BRAND.greenSoft : '#F7FAF8',
                      border: `1px solid ${active ? BRAND.green : BRAND.border}`,
                      color: active ? BRAND.greenDark : BRAND.text,
                    }}
                  >
                    {item.icon}
                    <Typography variant="body2" fontWeight={active ? 700 : 600}>
                      {item.label}
                    </Typography>
                  </ButtonBase>
                );
              })}
              <Divider sx={{ my: 0.5 }} />
              <ButtonBase
                onClick={async () => {
                  setMoreOpen(false);
                  await logout();
                  router.replace('/login');
                }}
                sx={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  gap: 1.5,
                  px: 1.75,
                  py: 1.25,
                  borderRadius: 1.5,
                  color: BRAND.redText,
                  bgcolor: BRAND.redBg,
                }}
              >
                <LogoutRoundedIcon fontSize="small" />
                <Typography variant="body2" fontWeight={700}>
                  Sign out ({user.name})
                </Typography>
              </ButtonBase>
            </Box>
          </Drawer>
        </>
      )}
    </Box>
  );
}
