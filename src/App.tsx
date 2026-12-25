import { useCallback, useEffect, useState } from 'react';
import { BackgroundPhoto } from './components/BackgroundPhoto';
import { BasyuTopBar, type NavTab } from './components/BasyuTopBar';
import { HistoryView } from './components/HistoryView';
import { LockScreenHub } from './components/LockScreenHub';
import { VoiceStage } from './components/VoiceStage';
import { VoiceStudio } from './components/VoiceStudio';
import { useBasyuLive } from './hooks/useBasyuLive';
import { useKeepAliveAndMediaSession } from './hooks/useKeepAliveAndMediaSession';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useWakeWord } from './hooks/useWakeWord';
import {
  DEFAULT_BASYU_SETTINGS,
  STORAGE_KEYS,
  sanitizeHistory,
  type BasyuSettings,
  type ChatTranscriptItem,
} from './lib/basyuConfig';
import { resolveBackgroundSrc } from './lib/backgroundUtils';

function loadInitialCustomBackground(): string | null {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.customBackground);
    return val && val.startsWith('data:image/') ? val : null;
  } catch {
    return null;
  }
}

function loadInitialSettings(): BasyuSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_BASYU_SETTINGS;
    return { ...DEFAULT_BASYU_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BASYU_SETTINGS;
  }
}

function loadInitialHistory(): ChatTranscriptItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    return sanitizeHistory(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('voice');
  const [settings, setSettings] = useState<BasyuSettings>(loadInitialSettings);
  const [customBackgroundUrl, setCustomBackgroundUrl] = useState<string | null>(
    loadInitialCustomBackground
  );
  const [history, setHistory] = useState<ChatTranscriptItem[]>(loadInitialHistory);
  const [liveReady, setLiveReady] = useState(true);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const pwa = usePWAInstall();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(-200)));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.liveReady === 'boolean') {
          setLiveReady(data.liveReady);
        }
      })
      .catch(() => {
        // Keep optimistic UI state on transient health check failure
      });

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<BasyuSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const saveCustomBackground = useCallback((dataUrl: string): boolean => {
    try {
      localStorage.setItem(STORAGE_KEYS.customBackground, dataUrl);
      setCustomBackgroundUrl(dataUrl);
      setSettings((prev) => ({
        ...prev,
        backgroundVisible: true,
        backgroundPresetId: 'custom',
      }));
      return true;
    } catch {
      return false;
    }
  }, []);

  const removeCustomBackground = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEYS.customBackground);
    } catch {
      // Ignore storage errors
    }
    setCustomBackgroundUrl(null);
    setSettings((prev) => ({
      ...prev,
      backgroundPresetId: 'couple',
      backgroundFocus: 'top',
    }));
  }, []);

  const activeBackgroundSrc = resolveBackgroundSrc(
    settings.backgroundPresetId,
    customBackgroundUrl
  );

  const addTranscript = useCallback((item: ChatTranscriptItem) => {
    setHistory((prev) => [...prev.slice(-199), item]);
  }, []);

  const handleStopCommand = useCallback(() => {
    // Returns cleanly to "Hey Basyu" standby if wake word is enabled
  }, []);

  const live = useBasyuLive({
    settings,
    history,
    onTranscriptAdd: addTranscript,
    onStopCommand: handleStopCommand,
  });

  const isLiveActive =
    live.status === 'connecting' ||
    live.status === 'listening' ||
    live.status === 'speaking' ||
    live.status === 'reconnecting';

  const handleWakeTriggered = useCallback(() => {
    if (!isLiveActive) {
      setActiveTab('voice');
      void live.startSession(
        settings.voiceRole === 'male'
          ? 'The user just woke you up with Hey Basyu. Greet them warmly in 1 short Hinglish line like "Haan bhai bolo, main sun raha hoon!"'
          : 'The user just woke you up with Hey Basyu. Greet them warmly in 1 short Hinglish line like "Haan bolo na, main sun rahi hoon!"'
      );
    }
  }, [isLiveActive, live, settings.voiceRole]);

  const wake = useWakeWord({
    enabled: settings.wakeWordEnabled,
    paused: isLiveActive,
    wakePhrase: settings.wakePhrase,
    lang: settings.wakeLang,
    onWake: handleWakeTriggered,
    onStop: () => {
      if (isLiveActive) live.stopSession('Wake word stop');
    },
  });

  const statusLabel = isLiveActive
    ? live.status === 'speaking'
      ? 'Basyu is speaking'
      : live.status === 'reconnecting'
        ? 'Reconnecting…'
        : 'Listening continuously'
    : wake.listening
      ? `Waiting for "${settings.wakePhrase}"`
      : 'Ready';

  const keepAlive = useKeepAliveAndMediaSession({
    isActive: isLiveActive || wake.listening,
    statusLabel,
    keepScreenAwake: settings.keepScreenAwake,
    keepAliveAudio: settings.keepAliveAudio,
    mediaSessionEnabled: settings.mediaSessionEnabled,
    onMediaPlay: () => {
      if (!isLiveActive) void live.startSession();
    },
    onMediaPauseOrStop: () => {
      live.stopSession('Lock-screen stop');
    },
  });

  const handlePrimaryHeaderAction = useCallback(() => {
    if (isLiveActive) {
      live.stopSession('Header stop');
    } else {
      setActiveTab('voice');
      void live.startSession();
    }
  }, [isLiveActive, live]);

  return (
    <div className="relative min-h-screen bg-[#0D0E11] text-[#F4F1EA]">
      <BackgroundPhoto
        visible={settings.backgroundVisible ?? true}
        dimPercent={settings.backgroundDim ?? 56}
        src={activeBackgroundSrc}
        focus={settings.backgroundFocus ?? 'top'}
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        <BasyuTopBar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          isLiveActive={isLiveActive}
          isInstallable={pwa.isInstallable}
          isInstalled={pwa.isInstalled}
          onPrimaryAction={handlePrimaryHeaderAction}
          onInstallClick={() => void pwa.install()}
        />

        <main className="flex-1">
          {activeTab === 'voice' && (
            <VoiceStage
              status={live.status}
              settings={settings}
              wakeListening={wake.listening}
              wakeSupported={wake.supported}
              wakeLastHeard={wake.lastHeard}
              wakeError={wake.error}
              liveError={live.error}
              liveReady={liveReady}
              muted={live.muted}
              isReplyingText={live.isReplyingText}
              micLevel={live.micLevel}
              aiLevel={live.aiLevel}
              sessionSeconds={live.sessionSeconds}
              reconnectCount={live.reconnectCount}
              liveUserDraft={live.liveUserDraft}
              liveBasyuDraft={live.liveBasyuDraft}
              recentMessages={history}
              onStartChat={() => void live.startSession()}
              onStopChat={() => live.stopSession('Button stop')}
              onToggleMute={live.toggleMute}
              onToggleWakeWord={(enabled) => updateSettings({ wakeWordEnabled: enabled })}
              onToggleNeverAutoStop={(enabled) => updateSettings({ neverAutoStop: enabled })}
              onSendText={(text) => void live.sendTextMessage(text)}
              onOpenPersona={() => setActiveTab('persona')}
            />
          )}

          {activeTab === 'persona' && (
            <VoiceStudio settings={settings} onUpdateSettings={updateSettings} />
          )}

          {activeTab === 'lock' && (
            <LockScreenHub
              settings={settings}
              customBackgroundUrl={customBackgroundUrl}
              onSaveCustomBackground={saveCustomBackground}
              onRemoveCustomBackground={removeCustomBackground}
              isLiveActive={isLiveActive}
              wakeLockSupported={keepAlive.wakeLockSupported}
              wakeLockActive={keepAlive.wakeLockActive}
              mediaSessionSupported={keepAlive.mediaSessionSupported}
              keepAlivePlaying={keepAlive.keepAlivePlaying}
              isInstallable={pwa.isInstallable}
              isInstalled={pwa.isInstalled}
              isIOS={pwa.isIOS}
              onInstall={() => void pwa.install()}
              onUpdateSettings={updateSettings}
              onStartChat={() => {
                setActiveTab('voice');
                void live.startSession();
              }}
              onStopChat={() => live.stopSession('Lock screen panel stop')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView messages={history} onClearHistory={() => setHistory([])} />
          )}
        </main>
      </div>

      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-16 left-4 z-50 rounded-lg border border-[#E5A044]/40 bg-[#1F1A12] px-3 py-1.5 text-xs font-medium text-[#F4E6CE] md:bottom-4"
        >
          Offline — saved history & voice notes remain available.
        </div>
      )}
    </div>
  );
}

export default App;
