import { useEffect, useRef } from 'react';
import { wsUrl } from '@/lib/apiClient';

export type SessionWsEvent =
  | { type: 'module_start'; module: string; label: string }
  | { type: 'module_progress'; module: string; progress: number }
  | { type: 'module_complete'; module: string }
  | { type: 'module_error'; module: string };

/**
 * Opens one WebSocket per session and keeps it open for the lifetime of the
 * interview, forwarding every server-pushed event to `onEvent`. The backend
 * pushes real-time AI-module progress while an agent call is in flight
 * (see `app/services/progress.py`), which drives the existing
 * AIThinkingVisualization / AIModulePipeline components.
 */
export function useSessionSocket(sessionId: string | null, onEvent: (event: SessionWsEvent) => void) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!sessionId) return;
    const ws = new WebSocket(wsUrl(`/ws/sessions/${sessionId}`));
    ws.onmessage = (msg) => {
      try {
        const data = JSON.parse(msg.data) as SessionWsEvent;
        onEventRef.current(data);
      } catch {
        /* ignore malformed frames */
      }
    };
    return () => ws.close();
  }, [sessionId]);
}
