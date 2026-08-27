import { Link } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { useUIStore } from '@/store/uiStore';

export function Footer() {
  const { openHelp } = useUIStore();

  return (
    <footer className="w-full border-t border-[var(--c-border-subtle)] bg-[var(--c-surface)]/40 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
          
          {/* Brand Info (Span 5) */}
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <Logo size={28} />
              <span className="text-sm font-semibold text-[var(--c-text)] tracking-tight">InterviewIQ</span>
            </div>
            <p className="text-xs font-medium text-[var(--c-text-2)]">
              Master Every Interview with AI
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-[var(--c-text-muted)]">
              Real-time AI interview operating system designed for professionals preparing for top-tier technical and executive roles.
            </p>
          </div>

          {/* System Status / Badge (Centered Label & Badge) */}
          <div className="md:col-span-3 flex flex-col items-center justify-center self-center text-center gap-2 py-2">
            <span className="label-mono text-[10px] text-[var(--c-text-muted)] tracking-wider w-full text-center">SYSTEM STATUS</span>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--c-border-subtle)] bg-[var(--c-surface)] px-3.5 py-1 text-[11px] font-mono text-[var(--c-text-2)] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-[#19B8B5] animate-pulse-soft" />
              <span>AI Engine Operational</span>
            </div>
          </div>

          {/* Navigation Links (Span 4) */}
          <div className="md:col-span-4 flex justify-start md:justify-end gap-12 text-xs">
            <div>
              <h4 className="label-mono mb-3 text-[var(--c-text-muted)]">Product</h4>
              <ul className="space-y-2 text-[var(--c-text-2)]">
                <li><Link to="/" className="hover:text-[var(--c-text)] transition-colors">Overview</Link></li>
                <li><Link to="/setup" className="hover:text-[var(--c-text)] transition-colors">Practice</Link></li>
                <li><Link to="/setup" className="hover:text-[var(--c-text)] transition-colors">Methodology</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="label-mono mb-3 text-[var(--c-text-muted)]">Support</h4>
              <ul className="space-y-2 text-[var(--c-text-2)]">
                <li><button onClick={openHelp} className="hover:text-[var(--c-text)] transition-colors text-left">Help Center</button></li>
                <li><button onClick={openHelp} className="hover:text-[var(--c-text)] transition-colors text-left">FAQ</button></li>
                <li><button onClick={openHelp} className="hover:text-[var(--c-text)] transition-colors text-left">Contact</button></li>
              </ul>
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-[var(--c-border-subtle)] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-[11px] font-mono text-[var(--c-text-muted)]">
          <div className="flex items-center gap-2">
            <span>Built by</span>
            <span className="font-semibold text-[var(--c-text)]">Shakti Rajora</span>
            <span>•</span>
            <span>Version 1.0</span>
          </div>

          {/* Social Links */}
          <div className="flex items-center gap-5">
            <a
              href="mailto:shaktirajora41@gmail.com"
              className="flex items-center gap-1.5 hover:text-[var(--c-text)] transition-colors"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>
              <span>Email</span>
            </a>
            <a
              href="https://www.linkedin.com/in/shakti-rajora-67a35231b"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-[var(--c-text)] transition-colors"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>
              <span>LinkedIn</span>
            </a>
            <a
              href="https://github.com/Shakti13-sys"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 hover:text-[var(--c-text)] transition-colors"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24"><path d="M12 2A10 10 0 0 0 2 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.1-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z"/></svg>
              <span>GitHub</span>
            </a>
          </div>

          <p className="text-[10px] text-[var(--c-text-muted)]">
            © 2026 InterviewIQ. All Rights Reserved.
          </p>
        </div>

      </div>
    </footer>
  );
}