'use client';

import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';

interface PinEntryProps {
  onSubmit: (pin: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export function PinEntry({ onSubmit, isLoading, error }: PinEntryProps) {
  const [digits, setDigits] = useState(['', '', '', '']);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newDigits = [...digits];
    newDigits[index] = value.slice(-1);
    setDigits(newDigits);

    // Auto-advance to next input
    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 4 digits entered
    if (value && index === 3) {
      const pin = newDigits.join('');
      if (pin.length === 4) {
        onSubmit(pin);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    const newDigits = [...digits];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setDigits(newDigits);

    if (pasted.length === 4) {
      onSubmit(pasted);
    } else {
      inputRefs.current[Math.min(pasted.length, 3)]?.focus();
    }
  };

  return (
    <GlassCard className="text-center">
      <div className="mb-2 text-sm font-medium text-white/50 uppercase tracking-wider">
        Enter Session PIN
      </div>
      <p className="text-sm text-white/40 mb-6">
        Enter the 4-digit PIN displayed on the board
      </p>

      <div className="flex justify-center gap-3 mb-6">
        {digits.map((digit, i) => (
          <motion.input
            key={i}
            ref={(el) => { inputRefs.current[i] = el; }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={i === 0 ? handlePaste : undefined}
            className="h-16 w-14 rounded-xl border border-white/20 bg-white/10 text-center text-2xl font-bold text-white outline-none backdrop-blur-sm transition focus:border-blue-400 focus:ring-1 focus:ring-blue-400"
            whileFocus={{ scale: 1.05 }}
          />
        ))}
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-4 rounded-lg bg-red-500/20 border border-red-500/30 px-4 py-2 text-sm text-red-300"
        >
          {error}
        </motion.div>
      )}

      <Button
        onClick={() => onSubmit(digits.join(''))}
        isLoading={isLoading}
        disabled={digits.some((d) => !d)}
        className="w-full"
      >
        Verify PIN
      </Button>
    </GlassCard>
  );
}
