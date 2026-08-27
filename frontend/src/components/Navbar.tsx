import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Settings, HelpCircle, Sun, Moon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/Logo';
import { useUIStore } from '@/store/uiStore';
import { useTheme } from '@/lib/useTheme';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { openSettings, openHelp } = useUIStore();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="fixed top-0 inset-x-0 z-40">
      <div className="glass mx-4 mt-4 flex max-w-6xl items-center justify-between rounded-2xl px-6 py-3 md:mx-auto">
        <Link to="/" className="flex items-center gap-2.5">
          <Logo size={30} />
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold tracking-tight text-[var(--c-text)]">InterviewIQ</span>
            <span className="hidden sm:inline text-[14px] font-mono text-[var(--c-text-muted)] border-l border-[var(--c-border)] pl-2.5">Master Every Interview</span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          <nav className="hidden md:flex items-center gap-0.5 mr-1">
            {[
              { label: 'Product', href: '/' },
              { label: 'Practice', href: '/setup' },
            ].map((l) => (
              <Link
                key={l.label}
                to={l.href}
                className="relative rounded-lg px-3 py-1.5 text-[13px] text-[var(--c-text-2)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] transition-colors"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] transition-colors"
            aria-label="Toggle theme"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#FBBF24]" />
            ) : (
              <Moon className="h-4 w-4 text-[#19B8B5]" />
            )}
          </button>

          <button
            onClick={openHelp}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] transition-colors"
            aria-label="Help & Support"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            onClick={openSettings}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-text-3)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] transition-colors"
            aria-label="Settings"
          >
            <Settings className="h-4 w-4" />
          </button>

          <div className="hidden md:block ml-1">
            <Link to="/setup">
              <Button size="sm">Launch session</Button>
            </Link>
          </div>

          <button
            className="md:hidden flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-text-2)]"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="md:hidden glass mx-4 mt-2 rounded-xl p-3 flex flex-col gap-1"
          >
            <Link to="/" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-[var(--c-text-2)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)]">Product</Link>
            <Link to="/setup" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm text-[var(--c-text-2)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)]">Practice</Link>
            <button onClick={() => { toggleTheme(); }} className="rounded-lg px-3 py-2 text-sm text-[var(--c-text-2)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] text-left flex items-center justify-between">
              <span>Theme</span>
              <span className="text-xs font-mono text-[var(--c-text-3)]">{theme === 'dark' ? 'Dark 🌙' : 'Light ☀️'}</span>
            </button>
            <button onClick={() => { setOpen(false); openHelp(); }} className="rounded-lg px-3 py-2 text-sm text-[var(--c-text-2)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] text-left">Help &amp; Support</button>
            <button onClick={() => { setOpen(false); openSettings(); }} className="rounded-lg px-3 py-2 text-sm text-[var(--c-text-2)] hover:text-[var(--c-text)] hover:bg-[var(--c-hover-overlay)] text-left">Settings</button>
            <Link to="/setup" onClick={() => setOpen(false)}>
              <Button size="sm" className="w-full mt-1">Launch session</Button>
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}