'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User as AppUser } from '@/lib/types';
import type { User as SupabaseUser } from '@supabase/supabase-js';

interface AuthState {
  authUser: SupabaseUser | null;
  profile: AppUser | null;
  isLoading: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    authUser: null,
    profile: null,
    isLoading: true,
  });

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const getSession = async () => {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();

        setState({ authUser: user, profile, isLoading: false });
      } else {
        setState({ authUser: null, profile: null, isLoading: false });
      }
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single();

          setState({ authUser: session.user, profile, isLoading: false });
        } else {
          setState({ authUser: null, profile: null, isLoading: false });
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [supabase]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({ authUser: null, profile: null, isLoading: false });
  }, [supabase]);

  const updateBluetoothId = useCallback(
    async (bluetoothDeviceId: string) => {
      if (!state.authUser) return;

      const { error } = await supabase
        .from('users')
        .update({ bluetooth_device_id: bluetoothDeviceId })
        .eq('id', state.authUser.id);

      if (error) throw new Error(error.message);

      setState((s) => ({
        ...s,
        profile: s.profile
          ? { ...s.profile, bluetooth_device_id: bluetoothDeviceId }
          : null,
      }));
    },
    [state.authUser, supabase]
  );

  return { ...state, signOut, updateBluetoothId };
}
