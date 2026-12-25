import React from 'react';
import { Download, History, Mic, ShieldCheck, Sliders } from 'lucide-react';
import { APP_TITLE } from '../lib/basyuConfig';

export type NavTab = 'voice' | 'persona' | 'lock' | 'history';

interface BasyuTopBarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  isLiveActive: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  onPrimaryAction: () => void;
  onInstallClick: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'voice', label: 'Voice', icon: Mic },
  { id: 'persona', label: 'Persona', icon: Sliders },
  { id: 'lock', label: 'Lock & App', icon: ShieldCheck },
  { id: 'history', label: 'History', icon: History },
];

export const BasyuTopBar: React.FC<BasyuTopBarProps> = ({
  activeTab,
  onTabChange,
  isLiveActive,
  isInstallable,
  isInstalled,
  onPrimaryAction,
  onInstallClick,
}) => {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[#0D0E11]/72 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('voice')}
            className="font-display text-lg font-bold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A044]"
          >
            {APP_TITLE}
          </button>

          {/* Zone 2: Clean single-line text nav links (desktop) */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A044] ${
                    active ? 'text-[#F4F1EA]' : 'text-[#9E9B93] hover:text-[#F4F1EA]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#E5A044]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            {isInstallable && !isInstalled && !isLiveActive ? (
              <button
                type="button"
                onClick={onInstallClick}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#E5A044] px-4 py-2 text-xs font-semibold text-[#0D0E11] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F0B058] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A044]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Install App
              </button>
            ) : (
              <button
                type="button"
                onClick={onPrimaryAction}
                className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A044] ${
                  isLiveActive
                    ? 'bg-[#2A1D1B] text-[#F4B8AF] border border-[#7C3B31] hover:bg-[#362421]'
                    : activeTab === 'voice'
                      ? 'border border-[var(--border-hairline)] bg-[#14161B] text-[#F4F1EA] hover:border-[#E5A044]/60'
                      : 'bg-[#E5A044] text-[#0D0E11] hover:bg-[#F0B058]'
                }`}
              >
                {isLiveActive ? 'Stop Chat' : 'Start Chat'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar — compact 56px height (< 7% of 844px viewport) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-[var(--border-hairline)] bg-[#0D0E11]/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex h-14 min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                active ? 'text-[#E5A044]' : 'text-[#9E9B93]'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
