import React, { useState } from 'react';
import { BookOpen, Menu, X, Play, LogIn, LogOut } from 'lucide-react';
import { AppView } from '../types/exam';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onStartFullMock: () => void;
  hasActiveSession: boolean;
  onResumeSession: () => void;
  userLabel: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  authBusy: boolean;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'practice', label: 'Practice' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'exams', label: 'Exams' },
  { id: 'reminders', label: 'Reminders' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onNavigate,
  onStartFullMock,
  hasActiveSession,
  onResumeSession,
  userLabel,
  onSignIn,
  onSignOut,
  authBusy,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppView) => {
    setMobileOpen(false);
    if (id === 'practice' && !hasActiveSession) {
      onStartFullMock();
      return;
    }
    onNavigate(id);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E7EC] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E3A5F] text-white">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-[15px] font-bold tracking-tight text-[#0F172A] tabular-nums">
            200 / 200 Score
          </span>
        </button>

        {/* Center: Single-line Nav Links (Desktop) */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id || (activeView === 'results' && item.id === 'practice');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#EEF2F6] text-[#1E3A5F]'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F6F7F9]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right: Single primary CTA + minimal auth control */}
        <div className="flex items-center gap-2 shrink-0">
          {userLabel ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              title={`Signed in as ${userLabel} — Click to sign out`}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#475569] hover:bg-[#F6F7F9] hover:text-[#0F172A] whitespace-nowrap shrink-0 transition-colors"
            >
              <span className="max-w-[110px] truncate">{userLabel}</span>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#475569] hover:bg-[#F6F7F9] hover:text-[#0F172A] whitespace-nowrap shrink-0 transition-colors"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sync</span>
            </button>
          )}

          <button
            type="button"
            onClick={hasActiveSession ? onResumeSession : onStartFullMock}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#162C49] whitespace-nowrap shrink-0 transition-colors"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>{hasActiveSession ? 'Resume Test' : 'Start Mock'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center rounded-md p-2 text-[#475569] hover:bg-[#F6F7F9] hover:text-[#0F172A]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4E7EC] bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id || (activeView === 'results' && item.id === 'practice');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`block w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EEF2F6] text-[#1E3A5F]'
                    : 'text-[#475569] hover:bg-[#F6F7F9] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 mt-2 border-t border-[#E4E7EC]">
            {userLabel ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignOut();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-[#475569] hover:bg-[#F6F7F9]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out ({userLabel})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onSignIn();
                }}
                className="flex w-full items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-[#1E3A5F] hover:bg-[#EEF2F6]"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>Sign in with Google to Sync Progress</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
