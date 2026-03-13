'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Session, AttendanceWithStudent } from '@/lib/types';

function generatePin(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export function useSession(facultyId?: string) {
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [attendees, setAttendees] = useState<AttendanceWithStudent[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const supabase = useMemo(() => createClient(), []);

  const loadAttendees = useCallback(async (sessionId: string) => {
    const { data } = await supabase
      .from('attendance')
      .select('*, users(full_name, email)')
      .eq('session_id', sessionId)
      .order('timestamp', { ascending: true });

    if (data) setAttendees(data as AttendanceWithStudent[]);
  }, [supabase]);

  // Load existing active session on mount
  useEffect(() => {
    if (!facultyId) return;

    const loadActive = async () => {
      const { data } = await supabase
        .from('sessions')
        .select('*')
        .eq('faculty_id', facultyId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (data) {
        setActiveSession(data);
        loadAttendees(data.id);
      }
    };

    loadActive();
  }, [facultyId, supabase, loadAttendees]);

  // Realtime subscription for attendance
  useEffect(() => {
    if (!activeSession) return;

    const channel = supabase
      .channel(`attendance-${activeSession.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'attendance',
          filter: `session_id=eq.${activeSession.id}`,
        },
        async (payload) => {
          const { data: student } = await supabase
            .from('users')
            .select('full_name, email')
            .eq('id', payload.new.student_id)
            .single();

          if (student) {
            const newRecord: AttendanceWithStudent = {
              ...(payload.new as Omit<AttendanceWithStudent, 'users'>),
              users: student,
            };
            setAttendees((prev) => [...prev, newRecord]);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeSession, supabase]);

  const startSession = useCallback(
    async (roomName: string) => {
      if (!facultyId) return null;
      setIsLoading(true);

      const pin = generatePin();

      const { data, error } = await supabase
        .from('sessions')
        .insert({
          faculty_id: facultyId,
          room_name: roomName,
          session_pin: pin,
          is_active: true,
        })
        .select()
        .single();

      setIsLoading(false);

      if (error) throw new Error(error.message);

      setActiveSession(data);
      setAttendees([]);
      return data;
    },
    [facultyId, supabase]
  );

  const endSession = useCallback(async () => {
    if (!activeSession) return;
    setIsLoading(true);

    await supabase
      .from('sessions')
      .update({ is_active: false })
      .eq('id', activeSession.id);

    setActiveSession(null);
    setAttendees([]);
    setIsLoading(false);
  }, [activeSession, supabase]);

  const manualMark = useCallback(
    async (studentId: string) => {
      if (!activeSession) return;

      const { error } = await supabase.from('attendance').insert({
        student_id: studentId,
        session_id: activeSession.id,
        status: 'manual_override',
        rssi_strength: null,
      });

      if (error) throw new Error(error.message);
    },
    [activeSession, supabase]
  );

  return {
    activeSession,
    attendees,
    isLoading,
    startSession,
    endSession,
    manualMark,
  };
}
