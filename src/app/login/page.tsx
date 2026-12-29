'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  CircularProgress,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined';
import BoltOutlinedIcon from '@mui/icons-material/BoltOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded';
import { useAuth } from '@/components/Providers';
import { BrandLogo } from '@/components/BrandLogo';
import { BRAND } from '@/lib/theme';

const DEMO_ACCOUNTS = [
  { label: 'Owner (Admin)', role: 'All chits', mobile: '9876543210', pass: 'Admin@123', isAdmin: true },
  { label: 'Sankar', role: 'Jan Chit', mobile: '9876543211', pass: 'Chit@123', isAdmin: false },
  { label: 'Mohan', role: 'Mar Chit', mobile: '9876543212', pass: 'Chit@123', isAdmin: false },
  { label: 'Kumaran', role: 'Nov Chit', mobile: '9876543213', pass: 'Chit@123', isAdmin: false },
];

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState('');

  const cleanedMobile = mobile.replace(/\D/g, '');
  const isMobileValid = cleanedMobile.length === 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isMobileValid) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await login(cleanedMobile, password);
      router.replace('/');
    } catch (err: any) {
      setError(err.message || 'Invalid mobile number or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setMobile(acc.mobile);
    setPassword(acc.pass);
    setSelectedDemo(acc.mobile);
    setError('');
  };

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.12fr 1fr' },
        bgcolor: '#F3F7F5',
      }}
    >
      {/* Left Showcase Panel (Desktop) — inspired by modern fintech SaaS login screens */}
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          px: { md: 5, lg: 7 },
          py: { md: 4, lg: 5 },
          bgcolor: '#051D16',
          color: '#FFFFFF',
          position: 'relative',
          overflow: 'hidden',
          backgroundImage:
            'radial-gradient(ellipse at 12% 18%, rgba(16,185,129,0.24), transparent 48%), radial-gradient(ellipse at 92% 88%, rgba(245,183,49,0.16), transparent 44%)',
        }}
      >
        {/* Subtle grid mesh */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            pointerEvents: 'none',
          }}
        />

        {/* Brand */}
        <Box sx={{ position: 'relative', zIndex: 1 }}>
          <BrandLogo size={40} dark />
        </Box>

        {/* Center Headline + Live Preview Card */}
        <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 480 }}>
          <Typography
            variant="h3"
            sx={{
              color: '#FFFFFF',
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: '-0.035em',
              fontSize: { md: '2.05rem', lg: '2.55rem' },
              mb: 1.5,
            }}
          >
            Every due, payout &amp; balance in{' '}
            <Box
              component="span"
              sx={{
                color: '#34D399',
                backgroundImage: 'linear-gradient(90deg, #34D399 0%, #F5B731 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              one clear ledger.
            </Box>
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.68)', fontSize: '0.94rem', lineHeight: 1.55, mb: 3.25 }}>
            Manage daily, weekly &amp; monthly chits — fast FIFO collections, fair kulukkal draws, and live chit-wise P&amp;L.
          </Typography>

          {/* Glassy Product Preview Card */}
          <Box
            sx={{
              p: 2.25,
              borderRadius: 2,
              bgcolor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              backdropFilter: 'blur(14px)',
              boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
              mb: 3,
            }}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}>
              <Box>
                <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: '#34D399', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                  Live Snapshot
                </Typography>
                <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', color: '#FFFFFF' }}>
                  Jan Chit · Monthly (Due 3 of 11)
                </Typography>
              </Box>
              <Box
                sx={{
                  px: 1,
                  py: 0.35,
                  borderRadius: 1,
                  bgcolor: 'rgba(245,183,49,0.16)',
                  color: '#F5B731',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                }}
              >
                77% Collected
              </Box>
            </Box>
            <Typography sx={{ fontSize: '1.55rem', fontWeight: 800, color: '#FFFFFF', mb: 0.75, letterSpacing: '-0.02em' }}>
              ₹1,15,000{' '}
              <Box component="span" sx={{ fontSize: '0.85rem', fontWeight: 500, color: 'rgba(255,255,255,0.55)' }}>
                of ₹1,50,000
              </Box>
            </Typography>
            <LinearProgress
              variant="determinate"
              value={77}
              sx={{
                height: 7,
                borderRadius: 1,
                bgcolor: 'rgba(255,255,255,0.1)',
                mb: 1.5,
                '& .MuiLinearProgress-bar': {
                  borderRadius: 1,
                  background: 'linear-gradient(90deg, #10B981, #F5B731)',
                },
              }}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
              <PreviewStat label="Paid" value="22" color="#34D399" />
              <PreviewStat label="Partial" value="2" color="#F5B731" />
              <PreviewStat label="Not Paid" value="6" color="#FCA5A5" />
            </Box>
          </Box>

          {/* Compact Trust Strip */}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.25 }}>
            <TrustItem icon={<BoltOutlinedIcon sx={{ fontSize: 15 }} />} text="Instant Receipts" />
            <TrustItem icon={<InsightsOutlinedIcon sx={{ fontSize: 15 }} />} text="Chit-wise P&L" />
            <TrustItem icon={<VerifiedUserOutlinedIcon sx={{ fontSize: 15 }} />} text="Encrypted Aadhaar" />
          </Box>
        </Box>

        {/* Subtle Footer */}
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontSize: '0.73rem', color: 'rgba(255,255,255,0.48)' }}>
            © {new Date().getFullYear()} ChitKanakku
          </Typography>
          <Typography sx={{ fontSize: '0.73rem', color: 'rgba(255,255,255,0.48)' }}>
            Zero late fees · Immutable audit trail
          </Typography>
        </Box>
      </Box>

      {/* Right Sign-In Panel */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: { xs: 'flex-start', md: 'center' },
          backgroundImage: {
            xs: 'none',
            md: 'linear-gradient(155deg, #F8FBF9 0%, #EAF2EE 100%)',
          },
          bgcolor: '#FFFFFF',
          px: { xs: 0, md: 4 },
          py: { xs: 0, md: 3 },
        }}
      >
        {/* Crisp Mobile Brand Strip */}
        <Box
          sx={{
            display: { xs: 'flex', md: 'none' },
            flexDirection: 'column',
            width: '100%',
            px: 2.5,
            pt: 4,
            pb: 2.75,
            bgcolor: '#051D16',
            borderBottom: '3px solid #F5B731',
            backgroundImage: 'radial-gradient(circle at 88% 15%, rgba(16,185,129,0.28), transparent 56%)',
          }}
        >
          <BrandLogo size={36} dark />
          <Typography sx={{ color: 'rgba(255,255,255,0.72)', fontSize: '0.8rem', mt: 1 }}>
            Every due, payout &amp; balance in one clear ledger.
          </Typography>
        </Box>

        {/* Elevated Sign-In Card */}
        <Box
          sx={{
            width: '100%',
            maxWidth: 420,
            px: { xs: 2.5, sm: 3.75 },
            py: { xs: 3, sm: 3.75 },
            bgcolor: '#FFFFFF',
            border: { xs: 'none', md: '1px solid rgba(14,107,78,0.14)' },
            borderRadius: { xs: 0, md: 2 },
            boxShadow: { xs: 'none', md: '0 20px 50px rgba(5,29,22,0.08)' },
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: 800, color: BRAND.text, fontSize: '1.45rem', letterSpacing: '-0.02em', mb: 0.4 }}>
            Welcome back
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.75, fontSize: '0.86rem' }}>
            Sign in with your 10-digit mobile number to continue.
          </Typography>

          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              {error && (
                <Alert severity="error" sx={{ py: 0.5, fontSize: '0.8rem' }}>
                  {error}
                </Alert>
              )}

              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.6 }}>
                  <Typography sx={{ fontSize: '0.77rem', fontWeight: 700, color: BRAND.text }}>
                    Mobile number
                  </Typography>
                  {cleanedMobile.length > 0 && (
                    <Typography
                      sx={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        color: isMobileValid ? BRAND.green : BRAND.textMuted,
                      }}
                    >
                      {cleanedMobile.length}/10
                    </Typography>
                  )}
                </Box>
                <TextField
                  placeholder="98765 43210"
                  fullWidth
                  required
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                    setSelectedDemo('');
                  }}
                  inputProps={{ inputMode: 'numeric', maxLength: 10 }}
                  autoComplete="tel"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Box
                          sx={{
                            pr: 1.25,
                            mr: 0.5,
                            borderRight: `1px solid ${BRAND.border}`,
                            fontSize: '0.84rem',
                            fontWeight: 700,
                            color: BRAND.textMuted,
                          }}
                        >
                          +91
                        </Box>
                      </InputAdornment>
                    ),
                    endAdornment: isMobileValid ? (
                      <InputAdornment position="end">
                        <CheckCircleRoundedIcon sx={{ fontSize: 18, color: BRAND.greenBright }} />
                      </InputAdornment>
                    ) : undefined,
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: '#F8FBFA',
                      '&.Mui-focused': { bgcolor: '#FFFFFF' },
                    },
                  }}
                />
              </Box>

              <Box>
                <Typography sx={{ fontSize: '0.77rem', fontWeight: 700, color: BRAND.text, mb: 0.6 }}>
                  Password
                </Typography>
                <TextField
                  placeholder="Enter your password"
                  fullWidth
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setSelectedDemo('');
                  }}
                  autoComplete="current-password"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlinedIcon sx={{ fontSize: 18, color: BRAND.textMuted }} />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={() => setShowPass((s) => !s)}
                          edge="end"
                          size="small"
                          aria-label={showPass ? 'Hide password' : 'Show password'}
                        >
                          {showPass ? <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} /> : <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: '#F8FBFA',
                      '&.Mui-focused': { bgcolor: '#FFFFFF' },
                    },
                  }}
                />
              </Box>

              <Button
                type="submit"
                variant="contained"
                size="large"
                fullWidth
                disabled={submitting}
                endIcon={
                  submitting ? (
                    <CircularProgress size={16} color="inherit" />
                  ) : (
                    <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} />
                  )
                }
                sx={{
                  py: 1.35,
                  mt: 0.25,
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  bgcolor: BRAND.green,
                  transition: 'all 0.15s',
                  '&:hover': { bgcolor: BRAND.greenDark, transform: 'translateY(-1px)' },
                }}
              >
                {submitting ? 'Signing in...' : 'Sign in'}
              </Button>
            </Stack>
          </form>

          {/* 2x2 Quick Demo Accounts */}
          {process.env.NEXT_PUBLIC_HIDE_DEMO_ACCOUNTS !== 'true' && (
          <Box sx={{ mt: 2.75 }}>
            <Divider sx={{ mb: 1.5 }}>
              <Typography
                variant="caption"
                sx={{ fontWeight: 700, fontSize: '0.66rem', color: BRAND.textMuted, letterSpacing: '0.07em', textTransform: 'uppercase' }}
              >
                Quick Demo Access
              </Typography>
            </Divider>

            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.9 }}>
              {DEMO_ACCOUNTS.map((acc) => {
                const active = selectedDemo === acc.mobile;
                return (
                  <ButtonBase
                    key={acc.mobile}
                    onClick={() => fillDemo(acc)}
                    sx={{
                      p: 1.05,
                      borderRadius: 1.25,
                      border: `1.5px solid ${active ? BRAND.green : BRAND.border}`,
                      bgcolor: active ? BRAND.greenSoft : '#F8FBFA',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 0.75,
                      textAlign: 'left',
                      transition: 'all 0.15s',
                      '&:hover': { borderColor: BRAND.green, bgcolor: BRAND.greenSoft },
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, minWidth: 0 }}>
                      <Box
                        sx={{
                          width: 28,
                          height: 28,
                          borderRadius: 1,
                          bgcolor: acc.isAdmin ? BRAND.blueBg : '#E2EFE9',
                          color: acc.isAdmin ? BRAND.blueText : BRAND.greenDark,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {acc.isAdmin ? (
                          <AdminPanelSettingsOutlinedIcon sx={{ fontSize: 16 }} />
                        ) : (
                          <PersonOutlineRoundedIcon sx={{ fontSize: 16 }} />
                        )}
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: BRAND.text, lineHeight: 1.15 }} noWrap>
                          {acc.label}
                        </Typography>
                        <Typography sx={{ fontSize: '0.66rem', color: BRAND.textMuted }} noWrap>
                          {acc.role}
                        </Typography>
                      </Box>
                    </Box>
                    {active && <CheckCircleRoundedIcon sx={{ fontSize: 16, color: BRAND.green, flexShrink: 0 }} />}
                  </ButtonBase>
                );
              })}
            </Box>

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', textAlign: 'center', mt: 1.5, fontSize: '0.69rem' }}
            >
              Tap a role to auto-fill · Secured with rate limiting
            </Typography>
          </Box>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function PreviewStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <Box sx={{ p: 1, borderRadius: 1, bgcolor: 'rgba(255,255,255,0.05)', textAlign: 'center' }}>
      <Typography sx={{ fontSize: '1.05rem', fontWeight: 800, color, lineHeight: 1.15 }}>{value}</Typography>
      <Typography sx={{ fontSize: '0.66rem', color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>{label}</Typography>
    </Box>
  );
}

function TrustItem({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.65, color: 'rgba(255,255,255,0.72)' }}>
      <Box sx={{ color: '#34D399', display: 'flex' }}>{icon}</Box>
      <Typography sx={{ fontSize: '0.78rem', fontWeight: 600 }}>{text}</Typography>
    </Box>
  );
}
