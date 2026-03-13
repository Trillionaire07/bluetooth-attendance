'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';
import type { Session } from '@/lib/types';

interface SessionControlProps {
  activeSession: Session | null;
  isLoading: boolean;
  onStartSession: (roomName: string) => Promise<Session | null>;
  onEndSession: () => Promise<void>;
}

export function SessionControl({
  activeSession,
  isLoading,
  onStartSession,
  onEndSession,
}: SessionControlProps) {
  const [roomName, setRoomName] = useState('');

  const handleStart = async () => {
    if (!roomName.trim()) return;
    await onStartSession(roomName.trim());
    setRoomName('');
  };

  if (activeSession) {
    return (
      <GlassCard className="text-center">
        <div className="mb-2 text-sm font-medium text-white/50 uppercase tracking-wider">
          Active Session
        </div>
        <h2 className="text-xl font-bold text-white mb-1">
          {activeSession.room_name}
        </h2>

        {/* Large PIN display */}
        <div className="my-6">
          <div className="text-sm text-white/50 mb-2">
            Display this PIN on the board
          </div>
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex gap-2"
          >
            {activeSession.session_pin.split('').map((digit, i) => (
              <span
                key={i}
                className="flex h-16 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/30 to-indigo-500/30 border border-blue-400/30 text-3xl font-bold text-white shadow-lg"
              >
                {digit}
              </span>
            ))}
          </motion.div>
        </div>

        <div className="text-xs text-white/40 mb-4">
          Started {new Date(activeSession.created_at).toLocaleTimeString()}
        </div>

        <Button
          variant="danger"
          onClick={onEndSession}
          isLoading={isLoading}
          className="w-full"
        >
          End Session
        </Button>
      </GlassCard>
    );
  }

  return (
    <GlassCard>
      <h2 className="text-lg font-bold text-white mb-4">Start New Session</h2>
      <div className="space-y-3">
        <input
          type="text"
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          placeholder="Room name (e.g. Hall A, Lab 201)"
          className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-white placeholder-white/30 outline-none backdrop-blur-sm transition focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
          onKeyDown={(e) => e.key === 'Enter' && handleStart()}
        />
        <Button
          onClick={handleStart}
          isLoading={isLoading}
          disabled={!roomName.trim()}
          className="w-full"
        >
          Start Session
        </Button>
      </div>
    </GlassCard>
  );
}
