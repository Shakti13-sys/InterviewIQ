import { useState, useEffect, useRef, useCallback } from 'react';
import type { InterviewerPersona } from '../types';

// Web Speech API interface definitions for TypeScript
interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionResultItem;
  [index: number]: SpeechRecognitionResultItem;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface ISpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => ISpeechRecognition;
    webkitSpeechRecognition?: new () => ISpeechRecognition;
    webkitAudioContext?: typeof AudioContext;
  }
}

export interface VoiceAssistantOptions {
  onTranscriptChange?: (text: string) => void;
  onTranscriptFinal?: (text: string) => void;
  autoSpeak?: boolean;
}

// Fallback Web Audio Sound Generator for test tones
function playTone(freq: number = 440, duration: number = 0.2) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    /* ignore audio context failure */
  }
}

export function useVoiceAssistant(options: VoiceAssistantOptions = {}) {
  const [isSupported, setIsSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [transcript, setTranscript] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [activePersona, setActivePersona] = useState<InterviewerPersona | null>(null);

  // Store callbacks in persistent refs so they never trigger effect re-instantiation
  const onTranscriptChangeRef = useRef(options.onTranscriptChange);
  const onTranscriptFinalRef = useRef(options.onTranscriptFinal);

  useEffect(() => {
    onTranscriptChangeRef.current = options.onTranscriptChange;
    onTranscriptFinalRef.current = options.onTranscriptFinal;
  });

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const shouldListenRef = useRef(false);
  const baseTextRef = useRef<string>('');
  const keepAliveTimerRef = useRef<any>(null);

  // 1. One-time Setup for Speech Synthesis & Recognition
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const hasTTS = 'speechSynthesis' in window;
    const hasSTT = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    setIsSupported(hasTTS || hasSTT);

    // Initialize TTS
    if (hasTTS) {
      synthRef.current = window.speechSynthesis;

      const loadVoices = () => {
        try {
          const v = window.speechSynthesis.getVoices();
          if (v && v.length > 0) {
            setAvailableVoices(v);
          }
        } catch {
          /* ignore */
        }
      };

      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }

    // Initialize STT (SpeechRecognition)
    if (hasSTT) {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          const recognition = new SpeechRec();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'en-US';

          recognition.onstart = () => {
            setIsListening(true);
            setMicError(null);
            playTone(587.33, 0.1); // D5 chime on mic start
          };

          recognition.onend = () => {
            // Auto restart if shouldListen is true
            if (shouldListenRef.current) {
              try {
                recognition.start();
              } catch {
                setIsListening(false);
              }
            } else {
              setIsListening(false);
            }
          };

          recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
            if (e.error === 'not-allowed') {
              setMicError('Microphone permission blocked. Please click the camera/lock icon in your browser URL bar to allow Microphone.');
              shouldListenRef.current = false;
              setIsListening(false);
            } else if (e.error === 'no-speech') {
              // benign no speech event, keep running
            } else if (e.error !== 'aborted') {
              setMicError(`Microphone notice: ${e.error}`);
            }
          };

          recognition.onresult = (event: SpeechRecognitionEvent) => {
            // Stop interviewer speech if candidate speaks
            if (synthRef.current?.speaking) {
              try {
                synthRef.current.cancel();
              } catch {
                /* ignore */
              }
              setIsSpeaking(false);
            }

            let interim = '';
            let final = '';

            for (let i = event.resultIndex; i < event.results.length; ++i) {
              const res = event.results[i];
              if (res.isFinal) {
                final += res[0].transcript;
              } else {
                interim += res[0].transcript;
              }
            }

            const currentSpoken = (final || interim).trim();
            if (currentSpoken) {
              const prefix = baseTextRef.current ? `${baseTextRef.current.trim()} ` : '';
              const fullText = `${prefix}${currentSpoken}`;
              setTranscript(fullText);
              onTranscriptChangeRef.current?.(fullText);
              if (final) {
                baseTextRef.current = fullText;
                onTranscriptFinalRef.current?.(fullText);
              }
            }
          };

          recognitionRef.current = recognition;
        } catch (err) {
          console.warn('SpeechRecognition init error:', err);
        }
      }
    }

    // Cleanup ONLY when component completely unmounts
    return () => {
      shouldListenRef.current = false;
      if (keepAliveTimerRef.current) {
        clearInterval(keepAliveTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          /* ignore */
        }
      }
      if (synthRef.current) {
        try {
          synthRef.current.cancel();
        } catch {
          /* ignore */
        }
      }
    };
  }, []); // Run ONLY once on mount!

  // Start listening (STT)
  const startListening = useCallback((initialBaseText: string = '') => {
    // Interrupt any active TTS speech
    if (synthRef.current?.speaking) {
      try {
        synthRef.current.cancel();
      } catch {
        /* ignore */
      }
      setIsSpeaking(false);
    }

    baseTextRef.current = initialBaseText || '';
    setMicError(null);

    if (recognitionRef.current) {
      shouldListenRef.current = true;
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        // Recognition might already be running
        setIsListening(true);
      }
    } else {
      setMicError('Speech recognition is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
    }
  }, []);

  // Stop listening
  const stopListening = useCallback(() => {
    shouldListenRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        /* ignore */
      }
    }
    setIsListening(false);
    playTone(440, 0.1); // A4 tone on mic stop
  }, []);

  const toggleListening = useCallback(
    (currentText: string = '') => {
      if (isListening) {
        stopListening();
      } else {
        startListening(currentText);
      }
    },
    [isListening, startListening, stopListening]
  );

  // Text to Speech with Persona calibration and Chrome unfreeze keeper
  const speak = useCallback(
    (text: string, persona?: InterviewerPersona | null) => {
      if (!voiceEnabled || !synthRef.current || !text) return;

      if (keepAliveTimerRef.current) {
        clearInterval(keepAliveTimerRef.current);
        keepAliveTimerRef.current = null;
      }

      // Cancel previous utterance
      try {
        synthRef.current.cancel();
      } catch {
        /* ignore */
      }

      if (persona) {
        setActivePersona(persona);
      }

      // Clean markdown and non-alphanumeric tags
      const cleanText = text
        .replace(/[*_#`~[\]()]/g, '')
        .replace(/https?:\/\/\S+/g, '')
        .replace(/[\u{1F300}-\u{1F9FF}]/gu, '')
        .trim();

      if (!cleanText) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'en-US';
      utterance.volume = 1.0;

      // Calibrate pitch & rate per persona
      if (persona) {
        utterance.pitch = persona.voicePitch ?? 1.0;
        utterance.rate = persona.voiceRate ?? 1.0;
      } else {
        utterance.pitch = 1.0;
        utterance.rate = 1.0;
      }

      // Pick best matching English voice
      const voices = synthRef.current.getVoices().length > 0 ? synthRef.current.getVoices() : availableVoices;
      if (voices.length > 0) {
        if (persona?.id === 'sarah_pm' || persona?.id === 'elena_cx') {
          const femaleVoice =
            voices.find(
              (v) =>
                v.lang.startsWith('en') &&
                (/female|samantha|zira|victoria|karen|susan|jenny|aria|google us english/i.test(v.name) ||
                  (v.name.includes('Google') && !v.name.includes('Male')))
            ) || voices.find((v) => v.lang.startsWith('en'));
          if (femaleVoice) utterance.voice = femaleVoice;
        } else {
          const maleVoice =
            voices.find(
              (v) =>
                v.lang.startsWith('en') &&
                (/male|david|alex|daniel|george|guy|natural|guy|mark/i.test(v.name) ||
                  v.name.includes('Microsoft David'))
            ) || voices.find((v) => v.lang.startsWith('en'));
          if (maleVoice) utterance.voice = maleVoice;
        }
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        // Chrome workaround: resume synth every 5 seconds to prevent freeze
        keepAliveTimerRef.current = setInterval(() => {
          if (window.speechSynthesis && window.speechSynthesis.speaking) {
            window.speechSynthesis.pause();
            window.speechSynthesis.resume();
          }
        }, 5000);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        if (keepAliveTimerRef.current) {
          clearInterval(keepAliveTimerRef.current);
          keepAliveTimerRef.current = null;
        }
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        if (keepAliveTimerRef.current) {
          clearInterval(keepAliveTimerRef.current);
          keepAliveTimerRef.current = null;
        }
      };

      try {
        synthRef.current.speak(utterance);
      } catch (err) {
        console.warn('speak() failed:', err);
        setIsSpeaking(false);
      }
    },
    [voiceEnabled, availableVoices]
  );

  // Play test audio voice / tone to verify speaker
  const testAudio = useCallback(() => {
    playTone(523.25, 0.2); // C5 tone
    setTimeout(() => {
      speak('Hello! The audio system and interviewer voice are working properly.', activePersona);
    }, 150);
  }, [speak, activePersona]);

  // Interrupt active speech immediately
  const interrupt = useCallback(() => {
    if (keepAliveTimerRef.current) {
      clearInterval(keepAliveTimerRef.current);
      keepAliveTimerRef.current = null;
    }
    if (synthRef.current) {
      try {
        synthRef.current.cancel();
      } catch {
        /* ignore */
      }
      setIsSpeaking(false);
    }
  }, []);

  const toggleVoiceEnabled = useCallback(() => {
    setVoiceEnabled((prev) => {
      if (prev && synthRef.current) {
        try {
          synthRef.current.cancel();
        } catch {
          /* ignore */
        }
        setIsSpeaking(false);
      }
      return !prev;
    });
  }, []);

  return {
    isSupported,
    isListening,
    isSpeaking,
    voiceEnabled,
    transcript,
    micError,
    activePersona,
    startListening,
    stopListening,
    toggleListening,
    speak,
    testAudio,
    interrupt,
    toggleVoiceEnabled,
    setTranscript,
  };
}
