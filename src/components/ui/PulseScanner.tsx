'use client';

import { motion } from 'framer-motion';

interface PulseScannerProps {
  isScanning: boolean;
}

export function PulseScanner({ isScanning }: PulseScannerProps) {
  if (!isScanning) return null;

  return (
    <div className="flex flex-col items-center gap-4 py-8">
      <div className="relative flex items-center justify-center">
        {/* Outer pulse rings */}
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute rounded-full border-2 border-blue-400/40"
            initial={{ width: 40, height: 40, opacity: 0.8 }}
            animate={{
              width: [40, 120],
              height: [40, 120],
              opacity: [0.8, 0],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              delay: i * 0.6,
              ease: 'easeOut',
            }}
          />
        ))}

        {/* Center Bluetooth icon */}
        <motion.div
          className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/40"
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <svg
            className="h-8 w-8 text-white"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M14.88 16.29L13 18.17V14.41l1.88 1.88zM13 5.83l1.88 1.88L13 9.59V5.83zM17.71 7.71L12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29 4.3-4.29zM13 18.17V14.41l1.88 1.88L13 18.17zM14.88 7.71L13 5.83v3.76l1.88-1.88z" />
          </svg>
        </motion.div>
      </div>

      <motion.p
        className="text-sm font-medium text-blue-300"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        Scanning for nearby devices...
      </motion.p>
    </div>
  );
}
