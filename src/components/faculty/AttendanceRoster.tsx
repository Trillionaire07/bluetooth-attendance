'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { Button } from '@/components/ui/Button';
import type { AttendanceWithStudent, User } from '@/lib/types';

interface AttendanceRosterProps {
  attendees: AttendanceWithStudent[];
  allStudents: User[];
  onManualMark: (studentId: string) => Promise<void>;
}

export function AttendanceRoster({
  attendees,
  allStudents,
  onManualMark,
}: AttendanceRosterProps) {
  const presentIds = new Set(attendees.map((a) => a.student_id));

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-white">Attendance Roster</h2>
        <span className="rounded-full bg-green-500/20 border border-green-500/30 px-3 py-1 text-sm font-medium text-green-400">
          {attendees.length} present
        </span>
      </div>

      {/* Checked-in students */}
      <div className="space-y-2 mb-6">
        <h3 className="text-sm font-medium text-white/50 uppercase tracking-wider">
          Checked In
        </h3>
        <AnimatePresence>
          {attendees.length === 0 ? (
            <p className="text-sm text-white/30 py-2">
              Waiting for students to check in...
            </p>
          ) : (
            attendees.map((record) => (
              <motion.div
                key={record.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center justify-between rounded-xl bg-green-500/10 border border-green-500/20 px-4 py-3"
              >
                <div>
                  <div className="font-medium text-white">
                    {record.users.full_name}
                  </div>
                  <div className="text-xs text-white/40">
                    {record.users.email}
                    {record.rssi_strength && (
                      <span className="ml-2">
                        Signal: {record.rssi_strength} dBm
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      record.status === 'manual_override'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-green-500/20 text-green-400'
                    }`}
                  >
                    {record.status === 'manual_override' ? 'Manual' : 'BT'}
                  </span>
                  <span className="text-xs text-white/40">
                    {new Date(record.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Not yet checked in */}
      {allStudents.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-white/50 uppercase tracking-wider">
            Not Checked In
          </h3>
          {allStudents
            .filter((s) => !presentIds.has(s.id))
            .map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-4 py-3"
              >
                <div>
                  <div className="font-medium text-white/70">
                    {student.full_name}
                  </div>
                  <div className="text-xs text-white/30">{student.email}</div>
                </div>
                <Button
                  variant="ghost"
                  onClick={() => onManualMark(student.id)}
                  className="text-xs px-3 py-1.5"
                >
                  Manual Mark
                </Button>
              </div>
            ))}
          {allStudents.filter((s) => !presentIds.has(s.id)).length === 0 && (
            <p className="text-sm text-green-400/60 py-2">
              All students are present!
            </p>
          )}
        </div>
      )}
    </GlassCard>
  );
}
