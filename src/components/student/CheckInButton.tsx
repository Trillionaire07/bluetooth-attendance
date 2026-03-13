'use client';

import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';
import { PulseScanner } from '@/components/ui/PulseScanner';

interface CheckInButtonProps {
  isScanning: boolean;
  isConnected: boolean;
  rssi: number | null;
  error: string | null;
  isSupported: boolean;
  onScan: () => void;
}

export function CheckInButton({
  isScanning,
  isConnected,
  rssi,
  error,
  isSupported,
  onScan,
}: CheckInButtonProps) {
  return (
    <GlassCard className="text-center">
      <h2 className="text-lg font-bold text-white mb-2">Bluetooth Check-In</h2>
      <p className="text-sm text-white/40 mb-4">
        Connect to the classroom Bluetooth to verify your presence
      </p>

      {!isSupported && (
        <div className="mb-4 rounded-lg bg-yellow-500/20 border border-yellow-500/30 px-4 py-3 text-sm text-yellow-300">
          Web Bluetooth is not supported in this browser. Please use Chrome on
          Android or Desktop.
        </div>
      )}

      <PulseScanner isScanning={isScanning} />

      {isConnected && rssi !== null && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mb-4 rounded-xl bg-green-500/20 border border-green-500/30 px-4 py-3"
        >
          <div className="text-green-400 font-medium">Connected!</div>
          <div className="text-xs text-green-400/60">
            Signal strength: {rssi} dBm
          </div>
        </motion.div>
      )}

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-4 rounded-lg bg-red-500/20 border border-red-500/30 px-4 py-3 text-sm text-red-300"
        >
          {error}
        </motion.div>
      )}

      {!isConnected && !isScanning && (
        <Button
          onClick={onScan}
          disabled={!isSupported}
          className="w-full"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M14.88 16.29L13 18.17V14.41l1.88 1.88zM13 5.83l1.88 1.88L13 9.59V5.83zM17.71 7.71L12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29 4.3-4.29z" />
          </svg>
          Scan for Bluetooth
        </Button>
      )}
    </GlassCard>
  );
}
