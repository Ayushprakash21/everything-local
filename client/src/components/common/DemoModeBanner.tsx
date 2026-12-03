import React from 'react';
import { FlaskConical, ShieldAlert } from 'lucide-react';
import { User } from '../../types';

export function isDemoUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return Boolean(
    user.isDemoAccount ||
    user.id?.startsWith('demo21-') ||
    user.email?.toLowerCase().endsWith('@demo.everybazaar.local')
  );
}

export const DemoModeBanner: React.FC<{ user: User | null | undefined; contextLabel?: string }> = ({
  user,
  contextLabel = 'Marketplace'
}) => {
  if (!isDemoUser(user)) return null;

  return (
    <div
      data-testid="demo-mode-banner"
      className="bg-amber-50 border-b border-amber-300/80 text-amber-950 px-4 py-2 text-xs font-semibold flex flex-wrap items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider">
          <FlaskConical className="w-3 h-3" />
          DEMO MODE
        </span>
        <span>
          Synthetic {contextLabel} Environment — Isolated from LIVE stores, inventory &amp; financial settlements.
        </span>
      </div>
      <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 font-bold">
        <ShieldAlert className="w-3.5 h-3.5" />
        Staging Sandbox Only
      </span>
    </div>
  );
};
