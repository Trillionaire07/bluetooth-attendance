'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { useWebBluetooth } from '@/hooks/useWebBluetooth';
import { createClient } from '@/lib/supabase/client';
import { CheckInButton } from '@/components/student/CheckInButton';
import { PinEntry } from '@/components/student/PinEntry';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';
import type { Session } from '@/lib/types';

type CheckInStep = 'bluetooth' | 'pin' | 'done';

export default function StudentDashboard() {
  const router = useRouter();
  const { profile, isLoading: authLoading, signOut, updateBluetoothId } = useAuth();
  const bluetooth = useWebBluetooth();

  const [step, setStep] = useState<CheckInStep>('bluetooth');
  const [pendingBluetooth, setPendingBluetooth] = useState<{
    deviceId: string;
    rssi: number;
  } | null>(null);
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [pinError, setPinError] = useState<string | null>(null);
  const [isPinLoading, setIsPinLoading] = useState(false);
  const [checkedInSession, setCheckedInSession] = useState<Session | null>(null);

  const supabase = useMemo(() => createClient(), []);

  // Fetch active sessions
  useEffect(() => {
    const fetchSessions = async () => {
      const { data } = await supabase
        .from('sessions')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (data) setActiveSessions(data);
    };

    fetchSessions();

    const channel = supabase
      .channel('active-sessions')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sessions' },
        () => fetchSessions()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [supabase]);

  // Check if already checked in
  useEffect(() => {
    if (!profile || activeSessions.length === 0) return;

    const checkExisting = async () => {
      const sessionIds = activeSessions.map((s) => s.id);
      const { data } = await supabase
        .from('attendance')
        .select('*, sessions(*)')
        .eq('student_id', profile.id)
        .in('session_id', sessionIds)
        .limit(1)
        .single();

      if (data) {
        setCheckedInSession((data as unknown as { sessions: Session }).sessions);
        setStep('done');
      }
    };

    checkExisting();
  }, [profile, activeSessions, supabase]);

  // Auto-check-in: attempt if student has a saved Bluetooth device
  useEffect(() => {
    if (!profile?.bluetooth_device_id || step !== 'bluetooth' || checkedInSession) return;

    const tryAutoConnect = async () => {
      const result = await bluetooth.autoConnect(profile.bluetooth_device_id!);
      if (result) {
        setPendingBluetooth(result);
        setStep('pin');
      }
    };

    tryAutoConnect();
  }, [profile?.bluetooth_device_id, step, checkedInSession, bluetooth]);

  // Redirect non-student users
  useEffect(() => {
    if (!authLoading && profile && profile.role !== 'student') {
      router.push('/faculty');
    }
  }, [authLoading, profile, router]);

  const handleScan = useCallback(async () => {
    const result = await bluetooth.requestDevice();
    if (result) {
      setPendingBluetooth(result);
      await updateBluetoothId(result.deviceId);
      setStep('pin');
    }
  }, [bluetooth, updateBluetoothId]);

  const handlePinSubmit = useCallback(
    async (pin: string) => {
      if (!profile || !pendingBluetooth) return;

      setIsPinLoading(true);
      setPinError(null);

      const session = activeSessions.find((s) => s.session_pin === pin);

      if (!session) {
        setPinError('Invalid PIN. Check the board and try again.');
        setIsPinLoading(false);
        return;
      }

      const { error } = await supabase.from('attendance').insert({
        student_id: profile.id,
        session_id: session.id,
        status: 'present',
        rssi_strength: pendingBluetooth.rssi,
      });

      if (error) {
        if (error.code === '23505') {
          setPinError('You have already checked in for this session.');
        } else {
          setPinError(error.message);
        }
        setIsPinLoading(false);
        return;
      }

      setCheckedInSession(session);
      setStep('done');
      setIsPinLoading(false);
    },
    [profile, pendingBluetooth, activeSessions, supabase]
  );

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-blue-400" />
      </div>
    );
  }

  if (!profile) return null;

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-md">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-center justify-between"
        >
          <div>
            <h1 className="text-2xl font-bold text-white">Check-In</h1>
            <p className="text-sm text-white/50">
              {profile.full_name}
            </p>
          </div>
          <Button variant="ghost" onClick={signOut}>
            Sign Out
          </Button>
        </motion.div>

        {/* Active sessions info */}
        {activeSessions.length === 0 && step !== 'done' && (
          <GlassCard className="mb-6 text-center">
            <div className="text-white/50">No active sessions right now</div>
            <div className="text-sm text-white/30 mt-1">
              Ask your teacher to start a session
            </div>
          </GlassCard>
        )}

        {activeSessions.length > 0 && step === 'bluetooth' && (
          <GlassCard className="mb-6">
            <div className="text-sm text-white/50 mb-2">Active Sessions</div>
            {activeSessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg bg-blue-500/10 border border-blue-500/20 px-3 py-2 mb-1 last:mb-0"
              >
                <span className="text-sm font-medium text-blue-300">
                  {s.room_name}
                </span>
                <span className="text-xs text-white/30">
                  {new Date(s.created_at).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </GlassCard>
        )}

        {/* Step flow */}
        <AnimatePresence mode="wait">
          {step === 'bluetooth' && (
            <motion.div
              key="bluetooth"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <CheckInButton
                isScanning={bluetooth.isScanning}
                isConnected={bluetooth.isConnected}
                rssi={bluetooth.rssi}
                error={bluetooth.error}
                isSupported={bluetooth.isSupported}
                onScan={handleScan}
              />
            </motion.div>
          )}

          {step === 'pin' && (
            <motion.div
              key="pin"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <PinEntry
                onSubmit={handlePinSubmit}
                isLoading={isPinLoading}
                error={pinError}
              />
            </motion.div>
          )}

          {step === 'done' && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <GlassCard className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                  className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-500/20 border border-green-500/30"
                >
                  <svg
                    className="h-10 w-10 text-green-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </motion.div>

                <h2 className="text-xl font-bold text-white mb-1">
                  Attendance Marked!
                </h2>
                <p className="text-sm text-white/50 mb-4">
                  You&apos;re checked in
                  {checkedInSession && (
                    <> for <strong className="text-white/70">{checkedInSession.room_name}</strong></>
                  )}
                </p>

                {pendingBluetooth && (
                  <div className="text-xs text-white/30">
                    Signal: {pendingBluetooth.rssi} dBm
                  </div>
                )}
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
