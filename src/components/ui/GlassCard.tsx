'use client';

import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
}

export function GlassCard({ children, className = '' }: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={`
        rounded-2xl border border-white/20
        bg-white/10 backdrop-blur-xl
        shadow-[0_8px_32px_rgba(0,0,0,0.12)]
        p-6
        ${className}
      `}
    >
      {children}
    </motion.div>
  );
}
