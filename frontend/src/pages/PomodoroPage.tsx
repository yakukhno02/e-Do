import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BellOff,
  Clock,
  Coffee,
  Flame,
  ListTodo,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Sparkles,
  StopCircle,
  Volume2,
} from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { pomodoroApi } from '../api/pomodoro.api';
import { tasksApi } from '../api/tasks.api';
import { Alert } from '../components/common/Alert';
import { Button } from '../components/common/Button';
import { Modal } from '../components/common/Modal';
import type { TaskItem } from '../types/api';
import { sound } from '../utils/sound';

export const PomodoroPage: React.FC = () => {
  // Settings
  const [pomodoroMinutes, setPomodoroMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Timer State
  const [mode, setMode] = useState<'FOCUS' | 'BREAK'>('FOCUS');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  // Feedback & Tasks
  const [completionMessage, setCompletionMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');

  const targetEndTimeRef = useRef<number | null>(null);
  const activeSessionIdRef = useRef<string | null>(null);
  const modeRef = useRef<'FOCUS' | 'BREAK'>('FOCUS');
  const soundEnabledRef = useRef<boolean>(true);
  const pomodoroMinutesRef = useRef<number>(25);
  const breakMinutesRef = useRef<number>(5);

  useEffect(() => {
    activeSessionIdRef.current = activeSessionId;
  }, [activeSessionId]);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    pomodoroMinutesRef.current = pomodoroMinutes;
  }, [pomodoroMinutes]);

  useEffect(() => {
    breakMinutesRef.current = breakMinutes;
  }, [breakMinutes]);

  // Load tasks for linking focus session & restore active session if any
  useEffect(() => {
    tasksApi
      .getTasks()
      .then((list) => {
        setTasks(list.filter((t) => t.status !== 'DONE'));
      })
      .catch(() => {});

    try {
      const savedRaw = localStorage.getItem('edo_active_pomodoro_session');
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved?.sessionId && saved?.startTime && saved?.durationMinutes) {
          const endTimeMs = Date.parse(saved.startTime) + saved.durationMinutes * 60 * 1000;
          const remaining = Math.ceil((endTimeMs - Date.now()) / 1000);
          if (remaining > 0) {
            setActiveSessionId(saved.sessionId);
            activeSessionIdRef.current = saved.sessionId;
            setPomodoroMinutes(saved.durationMinutes);
            setBreakMinutes(saved.breakDurationMinutes || 5);
            setSecondsLeft(remaining);
            targetEndTimeRef.current = endTimeMs + 500;
            setIsRunning(true);
          } else {
            localStorage.removeItem('edo_active_pomodoro_session');
          }
        }
      }
    } catch {
      // ignore invalid cache
    }
  }, []);

  // Handle session auto-completion (FR-19 & FR-21)
  const handleSessionComplete = useCallback(async () => {
    setIsRunning(false);
    targetEndTimeRef.current = null;

    if (soundEnabledRef.current) {
      sound.playCompleteChime();
    }

    if (modeRef.current === 'FOCUS') {
      const minutesEarned = pomodoroMinutesRef.current;
      const currentSessionId = activeSessionIdRef.current;

      if (currentSessionId) {
        try {
          await pomodoroApi.complete(currentSessionId);
        } catch (err: unknown) {
          setErrorMessage(
            extractErrorMessage(err, 'Не вдалося зафіксувати завершення сесії на сервері')
          );
        }
      }

      setActiveSessionId(null);
      activeSessionIdRef.current = null;
      setCompletionMessage(
        `Чудова робота! Ви завершили фокус-сесію тривалістю ${minutesEarned} хв. Час відпочити!`
      );

      // Automatically switch to break mode (FR-21)
      setMode('BREAK');
      setSecondsLeft(breakMinutesRef.current * 60);
    } else {
      setCompletionMessage('Перерва закінчилася! Готові до нового продуктивного фокусу?');
      setMode('FOCUS');
      setSecondsLeft(pomodoroMinutesRef.current * 60);
    }
  }, []);

  // Main Timer Countdown Engine
  useEffect(() => {
    let intervalId: number | undefined;

    if (isRunning) {
      if (!targetEndTimeRef.current) {
        targetEndTimeRef.current = Date.now() + secondsLeft * 1000;
      }

      intervalId = window.setInterval(() => {
        if (!targetEndTimeRef.current) return;
        const remaining = Math.max(0, Math.ceil((targetEndTimeRef.current - Date.now()) / 1000));
        setSecondsLeft(remaining);

        if (remaining <= 0) {
          window.clearInterval(intervalId);
          void handleSessionComplete();
        }
      }, 250);
    } else {
      targetEndTimeRef.current = null;
    }

    return () => {
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [isRunning, handleSessionComplete]);

  // Start or Resume Timer (FR-17)
  const handleStart = async () => {
    if (isSubmitting) return;
    setCompletionMessage(null);
    setErrorMessage(null);

    if (!isRunning && mode === 'FOCUS' && !activeSessionId) {
      try {
        setIsSubmitting(true);
        const session = await pomodoroApi.start({
          durationMinutes: pomodoroMinutes,
          breakDurationMinutes: breakMinutes,
        });
        setActiveSessionId(session.sessionId);
        activeSessionIdRef.current = session.sessionId;

        const serverStartMs = Date.parse(session.startTime);
        const endMs = Number.isFinite(serverStartMs)
          ? serverStartMs + session.durationMinutes * 60 * 1000 + 500
          : Date.now() + secondsLeft * 1000;
        targetEndTimeRef.current = endMs;
        setSecondsLeft(Math.max(1, Math.ceil((endMs - Date.now()) / 1000)));
        setIsRunning(true);
      } catch (err: unknown) {
        setErrorMessage(extractErrorMessage(err, 'Не вдалося запустити фокус-сесію'));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Resume from pause or start BREAK timer
    targetEndTimeRef.current = Date.now() + secondsLeft * 1000;
    setIsRunning(true);
  };

  // Pause Timer (preserves remaining secondsLeft!)
  const handlePause = () => {
    if (targetEndTimeRef.current) {
      const remaining = Math.max(0, Math.ceil((targetEndTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }
    setIsRunning(false);
    targetEndTimeRef.current = null;
  };

  // Early cancellation / Stop (FR-20)
  const handleCancel = async () => {
    if (
      !window.confirm(
        'Ви дійсно бажаєте достроково завершити сесію? Зароблений час не буде зараховано.'
      )
    ) {
      return;
    }
    setIsRunning(false);
    targetEndTimeRef.current = null;
    setErrorMessage(null);

    if (activeSessionId) {
      try {
        setIsSubmitting(true);
        await pomodoroApi.cancel(activeSessionId);
      } catch (err: unknown) {
        setErrorMessage(extractErrorMessage(err, 'Не вдалося скасувати сесію на сервері'));
      } finally {
        setIsSubmitting(false);
      }
      setActiveSessionId(null);
      activeSessionIdRef.current = null;
    }

    setSecondsLeft(mode === 'FOCUS' ? pomodoroMinutes * 60 : breakMinutes * 60);
    setCompletionMessage('Сесію скасовано.');
  };

  // Reset Timer
  const handleReset = async () => {
    if (activeSessionId) {
      await handleCancel();
      return;
    }
    setIsRunning(false);
    targetEndTimeRef.current = null;
    setErrorMessage(null);
    setSecondsLeft(mode === 'FOCUS' ? pomodoroMinutes * 60 : breakMinutes * 60);
  };

  // Switch between Focus and Break modes
  const switchMode = (newMode: 'FOCUS' | 'BREAK') => {
    if (isRunning || activeSessionId) {
      if (!window.confirm('Сесію ще не завершено. Змінити режим і скинути прогрес?')) return;
      if (activeSessionId) {
        void pomodoroApi.cancel(activeSessionId).catch(() => {});
        setActiveSessionId(null);
        activeSessionIdRef.current = null;
      }
    }
    setIsRunning(false);
    targetEndTimeRef.current = null;
    setMode(newMode);
    setSecondsLeft(newMode === 'FOCUS' ? pomodoroMinutes * 60 : breakMinutes * 60);
    setCompletionMessage(null);
    setErrorMessage(null);
  };

  // Visual calculation
  const totalSeconds = (mode === 'FOCUS' ? pomodoroMinutes : breakMinutes) * 60;
  const progressPercent = Math.min(
    100,
    Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100)
  );

  const minutesDisplay = Math.floor(secondsLeft / 60);
  const secondsDisplay = secondsLeft % 60;
  const formattedTime = `${String(minutesDisplay).padStart(2, '0')}:${String(
    secondsDisplay
  ).padStart(2, '0')}`;

  return (
    <div className="max-w-3xl mx-auto space-y-8 py-4">
      {/* Page Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider border border-indigo-200">
          <Sparkles className="w-3.5 h-3.5" />
          Індивідуальний Pomodoro · Спринт 2
        </div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Таймер фокусування</h1>
        <p className="text-sm text-slate-500">
          Техніка чергування глибокої концентрації та відновлювальних перерв
        </p>
      </div>

      {errorMessage && (
        <Alert type="error" message={errorMessage} onClose={() => setErrorMessage(null)} />
      )}

      {completionMessage && (
        <Alert
          type="success"
          message={completionMessage}
          onClose={() => setCompletionMessage(null)}
        />
      )}

      {/* Main Timer Container */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-8 sm:p-12 text-center space-y-8 relative overflow-hidden">
        {/* Top Controls: Mode Switcher & Sound / Settings */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="inline-flex p-1 bg-slate-100 rounded-2xl gap-1 shadow-2xs">
            <button
              onClick={() => switchMode('FOCUS')}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'FOCUS'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Flame className="w-4 h-4" />
              Фокус ({pomodoroMinutes} хв)
            </button>
            <button
              onClick={() => switchMode('BREAK')}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'BREAK'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Coffee className="w-4 h-4" />
              Перерва ({breakMinutes} хв)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-indigo-200 text-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 text-slate-400 hover:text-slate-600'
              }`}
              title={soundEnabled ? 'Звук увімкнено' : 'Звук вимкнено'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setIsSettingsOpen(true)}
              disabled={isRunning || !!activeSessionId}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
              title="Налаштування тривалості (FR-16)"
            >
              <Settings className="w-4 h-4" />
              Налаштувати
            </button>
          </div>
        </div>

        {/* Linked Task Selector */}
        {tasks.length > 0 && mode === 'FOCUS' && (
          <div className="max-w-sm mx-auto">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-2xl px-3.5 py-2">
              <ListTodo className="w-4 h-4 text-indigo-600 shrink-0" />
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                disabled={isRunning}
                className="w-full bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="">Без привʼязки до завдання</option>
                {tasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    Фокус: {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Circular SVG Progress Ring + Digital Clock */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              className="text-slate-100"
            />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray="282.7"
              strokeDashoffset={282.7 - (282.7 * progressPercent) / 100}
              className={`transition-all duration-300 ${
                mode === 'FOCUS' ? 'text-indigo-600' : 'text-emerald-500'
              }`}
            />
          </svg>

          {/* Digital Countdown Display */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-6xl sm:text-7xl font-black text-slate-900 tracking-tighter tabular-nums select-none">
              {formattedTime}
            </span>
            <div className="flex items-center gap-1.5 mt-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                {isRunning
                  ? mode === 'FOCUS'
                    ? 'Фокусування...'
                    : 'Перерва...'
                  : secondsLeft < totalSeconds
                  ? 'На паузі'
                  : 'Готовий'}
              </span>
            </div>
          </div>
        </div>

        {/* Timer Control Buttons */}
        <div className="flex items-center justify-center gap-4 pt-2 flex-wrap">
          {!isRunning ? (
            <Button
              size="lg"
              variant="primary"
              onClick={handleStart}
              isLoading={isSubmitting}
              className="w-44 shadow-lg shadow-indigo-200"
            >
              <Play className="w-5 h-5 mr-2" />
              {secondsLeft < totalSeconds ? 'Продовжити' : 'Старт'}
            </Button>
          ) : (
            <Button
              size="lg"
              variant="secondary"
              onClick={handlePause}
              className="w-44 shadow-md"
            >
              <Pause className="w-5 h-5 mr-2" />
              Пауза
            </Button>
          )}

          {(isRunning || activeSessionId) && mode === 'FOCUS' && (
            <Button
              size="lg"
              variant="danger"
              onClick={handleCancel}
              isLoading={isSubmitting}
              title="Достроково завершити сесію (FR-20)"
            >
              <StopCircle className="w-5 h-5 mr-1" />
              Скасувати
            </Button>
          )}

          <Button
            size="lg"
            variant="outline"
            onClick={handleReset}
            title="Скинути таймер"
          >
            <RotateCcw className="w-5 h-5 text-slate-600" />
          </Button>
        </div>
      </div>

      {/* Preset Duration Buttons */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          <Clock className="w-4 h-4 text-indigo-600" />
          Швидкі пресети тривалості:
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {[15, 25, 45, 60].map((mins) => (
            <button
              key={mins}
              onClick={() => {
                if (isRunning || activeSessionId) return;
                setPomodoroMinutes(mins);
                if (mode === 'FOCUS') setSecondsLeft(mins * 60);
              }}
              disabled={isRunning || !!activeSessionId}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                pomodoroMinutes === mins
                  ? 'bg-indigo-50 border border-indigo-300 text-indigo-700'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
              } disabled:opacity-50`}
            >
              {mins} хв
            </button>
          ))}
        </div>
      </div>

      {/* Settings Modal (FR-16) */}
      <Modal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        title="Налаштування таймера Pomodoro"
      >
        <div className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Тривалість фокусу (1 - 120 хв)
            </label>
            <input
              type="number"
              min={1}
              max={120}
              value={pomodoroMinutes}
              onChange={(e) => {
                const val = Math.max(1, Math.min(120, Number(e.target.value) || 25));
                setPomodoroMinutes(val);
                if (mode === 'FOCUS' && !isRunning) setSecondsLeft(val * 60);
              }}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
              Тривалість перерви (1 - 60 хв)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={breakMinutes}
              onChange={(e) => {
                const val = Math.max(1, Math.min(60, Number(e.target.value) || 5));
                setBreakMinutes(val);
                if (mode === 'BREAK' && !isRunning) setSecondsLeft(val * 60);
              }}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button variant="primary" onClick={() => setIsSettingsOpen(false)}>
              Зберегти налаштування
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
