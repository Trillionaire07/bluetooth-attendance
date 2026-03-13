'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-lg">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          {/* Bluetooth Icon */}
          <motion.div
            className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-xl shadow-blue-500/30"
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <svg className="h-10 w-10 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M14.88 16.29L13 18.17V14.41l1.88 1.88zM13 5.83l1.88 1.88L13 9.59V5.83zM17.71 7.71L12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29 4.3-4.29zM13 18.17V14.41l1.88 1.88L13 18.17zM14.88 7.71L13 5.83v3.76l1.88-1.88z" />
            </svg>
          </motion.div>

          <h1 className="text-4xl font-bold tracking-tight text-white">
            Bluetooth Attendance
          </h1>
          <p className="mt-3 text-lg text-white/60">
            Proximity-based check-in powered by Web Bluetooth
          </p>
        </motion.div>

        <GlassCard className="space-y-4">
          <Link href="/login" className="block">
            <Button className="w-full text-lg">
              Get Started
            </Button>
          </Link>

          <div className="grid grid-cols-2 gap-3">
            <Link href="/login?role=faculty">
              <Button variant="secondary" className="w-full">
                Faculty Login
              </Button>
            </Link>
            <Link href="/login?role=student">
              <Button variant="secondary" className="w-full">
                Student Login
              </Button>
            </Link>
          </div>

          <div className="pt-4 border-t border-white/10">
            <h3 className="text-sm font-medium text-white/50 mb-3">How it works</h3>
            <div className="space-y-2">
              {[
                { icon: '1', text: 'Faculty starts a session with a 4-digit PIN' },
                { icon: '2', text: 'Students connect via Bluetooth within range' },
                { icon: '3', text: 'Enter the PIN displayed on the board' },
                { icon: '4', text: 'Attendance marked automatically' },
              ].map((step) => (
                <div key={step.icon} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-xs font-bold text-blue-400">
                    {step.icon}
                  </span>
                  <span className="text-sm text-white/70">{step.text}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      </div>
    </main>
  );
}
