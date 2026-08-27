import { motion, AnimatePresence } from 'framer-motion';
import { X, Settings, Sparkles, Info, Volume2, Move, Type, Zap } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { usePreferencesStore, type FontSize } from '@/store/preferencesStore';
import { Logo } from '@/components/Logo';

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${checked ? 'bg-[#19B8B5]/30' : 'bg-[var(--c-hover-overlay-strong)]'}`}
    >
      <motion.span
        className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full"
        animate={{
          x: checked ? 16 : 0,
          backgroundColor: checked ? '#19B8B5' : '#486070',
        }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </button>
  );
}

function SettingRow({
  icon: Icon,
  title,
  desc,
  children,
}: {
  icon: typeof Settings;
  title: string;
  desc: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--c-hover-overlay)]">
        <Icon className="h-4 w-4 text-[#67E8F9]" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium text-[var(--c-text)]">{title}</div>
        <div className="text-[11px] text-[var(--c-text-3)]">{desc}</div>
      </div>
      {children}
    </div>
  );
}

export function SettingsPanel() {
  const { settingsOpen, closeSettings } = useUIStore();
  const prefs = usePreferencesStore();

  const fontSizes: { value: FontSize; label: string }[] = [
    { value: 'small', label: 'A' },
    { value: 'medium', label: 'A' },
    { value: 'large', label: 'A' },
  ];

  return (
    <AnimatePresence>
      {settingsOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={closeSettings}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 400, damping: 40 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col border-l border-[var(--c-border)] bg-[var(--c-surface)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--c-border-subtle)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Settings className="h-4 w-4 text-[#19B8B5]" />
                <span className="text-sm font-semibold text-[var(--c-text)]">Settings</span>
              </div>
              <button
                onClick={closeSettings}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] transition-colors"
                aria-label="Close settings"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {/* Theme — read only */}
              <div className="mb-5">
                <span className="label-mono mb-3 block">Appearance</span>
                <div className="rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--c-bg)] border border-[var(--c-border)]">
                      <Logo size={20} />
                    </div>
                    <div className="flex-1">
                      <div className="text-[13px] font-medium text-[var(--c-text)]">Petroleum Intelligence</div>
                      <div className="text-[11px] text-[var(--c-text-3)]">Locked for this session</div>
                    </div>
                    <span className="rounded-md border border-[#19B8B5]/20 bg-[#19B8B5]/8 px-2 py-0.5 text-[10px] font-mono text-[#19B8B5]">Active</span>
                  </div>
                </div>
              </div>

              {/* Preferences */}
              <div className="mb-5">
                <span className="label-mono mb-2 block">Preferences</span>
                <div className="divide-y divide-[var(--c-border-subtle)]">
                  <SettingRow icon={Zap} title="Reduce Motion" desc="Minimize animations and transitions">
                    <Toggle checked={prefs.reduceMotion} onChange={prefs.setReduceMotion} label="Reduce motion" />
                  </SettingRow>
                  <SettingRow icon={Volume2} title="Sound Effects" desc="Subtle audio cues for interactions">
                    <Toggle checked={prefs.soundEffects} onChange={prefs.setSoundEffects} label="Sound effects" />
                  </SettingRow>
                  <SettingRow icon={Move} title="Auto Scroll" desc="Automatically scroll to new content">
                    <Toggle checked={prefs.autoScroll} onChange={prefs.setAutoScroll} label="Auto scroll" />
                  </SettingRow>
                </div>
              </div>

              {/* Font size */}
              <div className="mb-5">
                <span className="label-mono mb-2 block">Font Size</span>
                <div className="flex gap-2">
                  {fontSizes.map((f, i) => {
                    const active = prefs.fontSize === f.value;
                    return (
                      <button
                        key={f.value}
                        onClick={() => prefs.setFontSize(f.value)}
                        className={`flex flex-1 items-center justify-center rounded-lg border py-2.5 transition-all ${active ? 'border-[#19B8B5]/40 bg-[#19B8B5]/8 text-[#19B8B5]' : 'border-[var(--c-border)] bg-[var(--c-card)] text-[var(--c-text-3)] hover:border-[var(--c-border-strong)]'}`}
                        style={{ fontSize: 12 + i * 3 }}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* About */}
              <div>
                <span className="label-mono mb-2 block">About</span>
                <div className="rounded-xl border border-[var(--c-border-subtle)] bg-[var(--c-card)] p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Logo size={28} />
                    <div>
                      <div className="text-[13px] font-semibold text-[var(--c-text)]">InterviewIQ</div>
                      <div className="text-[11px] text-[var(--c-text-3)]">Master Every Interview with AI</div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 text-[var(--c-text-3)]"><Info className="h-3 w-3" /> Version</span>
                      <span className="font-mono text-[var(--c-text-2)]">1.0.0</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 text-[var(--c-text-3)]"><Sparkles className="h-3 w-3" /> Engine</span>
                      <span className="font-mono text-[var(--c-text-2)]">AI Interview OS</span>
                    </div>
                  </div>
                  <p className="mt-3 text-[10px] leading-relaxed text-[var(--c-text-muted)]">
                    Crafted for professionals preparing for their next opportunity.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
