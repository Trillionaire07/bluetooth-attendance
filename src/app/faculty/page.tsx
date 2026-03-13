'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { useSession } from '@/hooks/useSession';
import { createClient } from '@/lib/supabase/client';
import { SessionControl } from '@/components/faculty/SessionControl';
import { AttendanceRoster } from '@/components/faculty/AttendanceRoster';
import { Button } from '@/components/ui/Button';
import type { User } from '@/lib/types';

export default function FacultyDashboard() {
  const router = useRouter();
  const { profile, isLoading: authLoading, signOut } = useAuth();
  const {
    activeSession,
    attendees,
    isLoading: sessionLoading,
    startSession,
    endSession,
    manualMark,
  } = useSession(profile?.id);

  const [allStudents, setAllStudents] = useState<User[]>([]);

  // Fetch all students for the roster
  useEffect(() => {
    if (!profile || profile.role !== 'faculty') return;

    const fetchStudents = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'student')
        .order('full_name');

      if (data) setAllStudents(data);
    };

    fetchStudents();
  }, [profile]);

  // Redirect non-faculty users
  useEffect(() => {
    if (!authLoading && profile && profile.role !== 'faculty') {
      router.push('/student');
    }
  }, [authLoading, profile, router]);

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
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex items-center justify-between"
        >
          <div>
            <h1 className="text-2xl font-bold text-white">
              Faculty Dashboard
            </h1>
            <p className="text-sm text-white/50">
              Welcome, {profile.full_name}
            </p>
          </div>
          <Button variant="ghost" onClick={signOut}>
            Sign Out
          </Button>
        </motion.div>

        {/* Main grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <SessionControl
              activeSession={activeSession}
              isLoading={sessionLoading}
              onStartSession={startSession}
              onEndSession={endSession}
            />
          </div>

          <div>
            {activeSession ? (
              <AttendanceRoster
                attendees={attendees}
                allStudents={allStudents}
                onManualMark={manualMark}
              />
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-white/10 p-8">
                <p className="text-center text-white/30">
                  Start a session to view the attendance roster
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
