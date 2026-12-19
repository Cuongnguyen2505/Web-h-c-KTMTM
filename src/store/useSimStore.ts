// Zustand store quản lý toàn bộ trạng thái mô phỏng, camera, presets & quiz
import { create } from 'zustand';
import { ModuleId } from '../data/chapters';
import { CACHE_PRESETS, RISCV_PRESETS } from '../data/presets';
import {
  CacheMappingMode,
  ReplacementPolicy,
  simulateCacheAccesses,
  WritePolicy,
} from '../simulation/memory/cacheEngine';
import { buildLittleEndianSteps } from '../simulation/memory/littleEndian';
import { FlynnMode, IO_TIMELINES, IoMode } from '../simulation/parallel/ioAndFlynn';
import { simulatePipelineProgram } from '../simulation/riscv/pipelineEngine';
import { simulateSingleCycleProgram } from '../simulation/riscv/singleCycleEngine';
import { SYSTEM_BUS_STEPS } from '../simulation/systemBus';

export interface CameraTarget {
  name: string;
  position: [number, number, number];
  lookAt: [number, number, number];
}

export const CAMERA_PRESETS: Record<ModuleId, CameraTarget[]> = {
  mod1: [
    { name: 'Overview', position: [0, 7.5, 13.5], lookAt: [0, 0.5, 0] },
    { name: 'CPU-Focus', position: [-6.5, 4.2, 6.2], lookAt: [-5.5, 0.8, 0] },
    { name: 'Bus-Trace', position: [2.5, 2.2, 8.8], lookAt: [0, 0.3, 0] },
  ],
  mod2: [
    { name: 'Memory-Grid', position: [0, 6.5, 12.5], lookAt: [0, 0.5, 0] },
    { name: 'Float-Anatomy', position: [0, 2.4, 11.2], lookAt: [0, 0.8, 0] },
  ],
  mod3: [
    { name: 'Datapath-TopDown', position: [0, 14.5, 6.5], lookAt: [0, 0.2, 0] },
    { name: 'Stage-Follow', position: [0, 5.2, 14.5], lookAt: [0, 0.8, 0] },
    { name: 'Forwarding-Zoom', position: [0.5, 3.8, 6.8], lookAt: [0.2, 0.8, 0] },
  ],
  mod4: [
    { name: 'Hierarchy-Tower', position: [6.8, 6.8, 12.5], lookAt: [0, 1.0, 0] },
    { name: 'Cache-Table-Close', position: [0, 2.6, 8.4], lookAt: [0, 1.2, 0] },
  ],
  mod5: [
    { name: 'DMA-Bypass', position: [0, 6.8, 13.2], lookAt: [0, 0.5, 0] },
    { name: 'Flynn-Grid', position: [0, 9.2, 14.5], lookAt: [0, 0.3, 0] },
  ],
};

export interface TooltipInfo {
  title: string;
  subtitle?: string;
  description: string;
  accent?: string;
}

export interface SimStoreState {
  // Navigation
  currentModule: ModuleId;
  activeChapter: number;
  leftTab: 'lesson' | 'regs' | 'quiz';
  quizOpen: boolean;
  theme: 'dark' | 'light';

  // Global Playback
  isPlaying: boolean;
  speed: number; // 0.25, 0.5, 1, 2
  cycleIndex: number; // 0-based index into current module's steps

  // Camera & Interaction
  cameraPreset: CameraTarget;
  cameraVersion: number;
  hoveredBlock: TooltipInfo | null;
  selectedBlock: TooltipInfo | null;

  // Module 2 (Memory & IEEE 754)
  mod2SubMode: 'memory' | 'ieee754';
  memPresetId: 'array-hemL' | 'store-123456ab';
  selectedByteAddr: number | null;
  ieeeInput: number;
  twosA: number;
  twosB: number;

  // Module 3 (Datapath & Pipeline)
  mod3SubMode: 'single-cycle' | 'multicycle' | 'pipeline';
  riscvPresetId: string;
  customCode: string;

  // Module 4 (Cache)
  cachePresetId: string;
  cacheMapping: CacheMappingMode;
  cacheReplacement: ReplacementPolicy;
  cacheWritePolicy: WritePolicy;
  cacheMissPenalty: number;

  // Module 5 (I/O & Flynn)
  mod5SubMode: 'io' | 'flynn';
  ioMode: IoMode;
  flynnMode: FlynnMode | 'ALL';

  // Quiz Progress
  quizAnswers: Record<number, number>;

  // Actions
  setModule: (mod: ModuleId, chapter?: number) => void;
  setChapter: (ch: number) => void;
  setLeftTab: (tab: 'lesson' | 'regs' | 'quiz') => void;
  setQuizOpen: (open: boolean) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  setCameraPreset: (preset: CameraTarget) => void;
  setHoveredBlock: (info: TooltipInfo | null) => void;
  setSelectedBlock: (info: TooltipInfo | null) => void;

  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  setSpeed: (speed: number) => void;
  stepForward: () => void;
  stepBackward: () => void;
  resetCycle: () => void;
  setCycleIndex: (idx: number) => void;
  getMaxCycleIndex: () => number;

  // Module-specific setters
  setMod2SubMode: (mode: 'memory' | 'ieee754') => void;
  setMemPreset: (preset: 'array-hemL' | 'store-123456ab') => void;
  setSelectedByteAddr: (addr: number | null) => void;
  setIeeeInput: (val: number) => void;
  setTwosA: (val: number) => void;
  setTwosB: (val: number) => void;

  setMod3SubMode: (mode: 'single-cycle' | 'multicycle' | 'pipeline') => void;
  setRiscvPreset: (presetId: string) => void;
  setCustomCode: (code: string) => void;

  setCachePreset: (presetId: string) => void;
  setCacheMapping: (m: CacheMappingMode) => void;
  setCacheReplacement: (r: ReplacementPolicy) => void;
  setCacheWritePolicy: (w: WritePolicy) => void;
  setCacheMissPenalty: (p: number) => void;

  setMod5SubMode: (mode: 'io' | 'flynn') => void;
  setIoMode: (mode: IoMode) => void;
  setFlynnMode: (mode: FlynnMode | 'ALL') => void;

  answerQuiz: (questionId: number, optionIdx: number) => void;
  resetQuiz: () => void;
  jumpToDemo: (target: { moduleId: ModuleId; subMode?: string; presetId?: string }) => void;
}

export function getActiveRiscvPreset(presetId: string) {
  return RISCV_PRESETS.find((p) => p.id === presetId) ?? RISCV_PRESETS[1];
}

export function getActiveCachePreset(presetId: string) {
  return CACHE_PRESETS.find((p) => p.id === presetId) ?? CACHE_PRESETS[0];
}

const QUIZ_STORAGE_KEY = 'riscv-3d-quiz-answers';
const THEME_STORAGE_KEY = 'riscv-3d-theme';

function loadSavedTheme(): 'dark' | 'light' {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return raw === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function loadSavedQuizAnswers(): Record<number, number> {
  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<number, number>) : {};
  } catch {
    return {};
  }
}

export const useSimStore = create<SimStoreState>((set, get) => ({
  currentModule: 'mod3',
  activeChapter: 5,
  leftTab: 'lesson',
  quizOpen: false,
  theme: loadSavedTheme(),

  isPlaying: false,
  speed: 1,
  cycleIndex: 3, // Start at CC4 of Data Hazard preset so Forwarding is immediately stunning!

  cameraPreset: CAMERA_PRESETS.mod3[1],
  cameraVersion: 0,
  hoveredBlock: null,
  selectedBlock: null,

  mod2SubMode: 'memory',
  memPresetId: 'array-hemL',
  selectedByteAddr: 0x10010041,
  ieeeInput: -13.375,
  twosA: 100,
  twosB: 50,

  mod3SubMode: 'pipeline',
  riscvPresetId: 'data-hazard',
  customCode: RISCV_PRESETS[1].code,

  cachePresetId: 'textbook-ch6',
  cacheMapping: 'direct',
  cacheReplacement: 'LRU',
  cacheWritePolicy: 'write-back',
  cacheMissPenalty: 20,

  mod5SubMode: 'io',
  ioMode: 'dma',
  flynnMode: 'ALL',

  quizAnswers: loadSavedQuizAnswers(),

  setModule: (mod, chapter) =>
    set((s) => ({
      currentModule: mod,
      activeChapter: chapter ?? s.activeChapter,
      cycleIndex: 0,
      isPlaying: false,
      selectedBlock: null,
      cameraPreset: CAMERA_PRESETS[mod][0],
      cameraVersion: s.cameraVersion + 1,
    })),

  setChapter: (ch) => {
    const modMap: Record<number, ModuleId> = {
      1: 'mod1',
      2: 'mod1',
      3: 'mod2',
      4: 'mod2',
      5: 'mod3',
      6: 'mod4',
      7: 'mod5',
      8: 'mod5',
    };
    const nextMod = modMap[ch] ?? 'mod1';
    const cur = get();
    set({
      activeChapter: ch,
      currentModule: nextMod,
      mod2SubMode: ch === 4 ? 'ieee754' : 'memory',
      mod5SubMode: ch === 8 ? 'flynn' : 'io',
      cycleIndex: cur.currentModule === nextMod ? cur.cycleIndex : 0,
      isPlaying: false,
      cameraPreset:
        ch === 4
          ? CAMERA_PRESETS.mod2[1]
          : ch === 8
            ? CAMERA_PRESETS.mod5[1]
            : CAMERA_PRESETS[nextMod][0],
      cameraVersion: cur.cameraVersion + 1,
    });
  },

  setLeftTab: (tab) => set({ leftTab: tab }),
  setQuizOpen: (open) => set({ quizOpen: open, isPlaying: open ? false : get().isPlaying }),
  setTheme: (theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
    set({ theme });
  },
  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
    set({ theme: next });
  },

  setCameraPreset: (preset) =>
    set((s) => ({ cameraPreset: preset, cameraVersion: s.cameraVersion + 1 })),
  setHoveredBlock: (info) => set({ hoveredBlock: info }),
  setSelectedBlock: (info) => set({ selectedBlock: info }),

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setSpeed: (speed) => set({ speed }),

  getMaxCycleIndex: () => {
    const s = get();
    if (s.currentModule === 'mod1') return SYSTEM_BUS_STEPS.length - 1;
    if (s.currentModule === 'mod2') {
      return buildLittleEndianSteps(s.memPresetId).length - 1;
    }
    if (s.currentModule === 'mod3') {
      const p = getActiveRiscvPreset(s.riscvPresetId);
      if (s.mod3SubMode === 'pipeline') {
        return Math.max(0, simulatePipelineProgram(s.customCode, p.initialRegs, p.initialMem).length - 1);
      }
      return Math.max(0, simulateSingleCycleProgram(s.customCode, p.initialRegs, p.initialMem).length - 1);
    }
    if (s.currentModule === 'mod4') {
      const cp = getActiveCachePreset(s.cachePresetId);
      return Math.max(
        0,
        simulateCacheAccesses(
          cp.accesses,
          s.cacheMapping,
          s.cacheReplacement,
          s.cacheWritePolicy,
          1,
          s.cacheMissPenalty
        ).length - 1
      );
    }
    return IO_TIMELINES[s.ioMode].length - 1;
  },

  stepForward: () => {
    const s = get();
    const maxIdx = s.getMaxCycleIndex();
    if (s.cycleIndex < maxIdx) {
      set({ cycleIndex: s.cycleIndex + 1 });
    } else {
      set({ isPlaying: false });
    }
  },

  stepBackward: () => {
    const s = get();
    if (s.cycleIndex > 0) set({ cycleIndex: s.cycleIndex - 1, isPlaying: false });
  },

  resetCycle: () => set({ cycleIndex: 0, isPlaying: false }),
  setCycleIndex: (idx) => set({ cycleIndex: Math.max(0, Math.min(idx, get().getMaxCycleIndex())) }),

  setMod2SubMode: (mode) =>
    set((s) => ({
      mod2SubMode: mode,
      cameraPreset: mode === 'ieee754' ? CAMERA_PRESETS.mod2[1] : CAMERA_PRESETS.mod2[0],
      cameraVersion: s.cameraVersion + 1,
    })),
  setMemPreset: (preset) => set({ memPresetId: preset, cycleIndex: 0, isPlaying: false }),
  setSelectedByteAddr: (addr) => set({ selectedByteAddr: addr }),
  setIeeeInput: (val) => set({ ieeeInput: val }),
  setTwosA: (val) => set({ twosA: val }),
  setTwosB: (val) => set({ twosB: val }),

  setMod3SubMode: (mode) =>
    set((s) => ({
      mod3SubMode: mode,
      cycleIndex: 0,
      isPlaying: false,
      cameraPreset: mode === 'pipeline' ? CAMERA_PRESETS.mod3[1] : CAMERA_PRESETS.mod3[0],
      cameraVersion: s.cameraVersion + 1,
    })),
  setRiscvPreset: (presetId) => {
    const preset = getActiveRiscvPreset(presetId);
    set((s) => ({
      riscvPresetId: presetId,
      customCode: preset.code,
      mod3SubMode: preset.mode === 'single-cycle' ? 'single-cycle' : 'pipeline',
      cycleIndex: presetId === 'data-hazard' ? 3 : 0,
      isPlaying: false,
      cameraPreset: preset.mode === 'pipeline' ? CAMERA_PRESETS.mod3[1] : CAMERA_PRESETS.mod3[0],
      cameraVersion: s.cameraVersion + 1,
    }));
  },
  setCustomCode: (code) => set({ customCode: code, cycleIndex: 0, isPlaying: false }),

  setCachePreset: (presetId) => set({ cachePresetId: presetId, cycleIndex: 0, isPlaying: false }),
  setCacheMapping: (m) => set({ cacheMapping: m, cycleIndex: 0, isPlaying: false }),
  setCacheReplacement: (r) => set({ cacheReplacement: r, cycleIndex: 0, isPlaying: false }),
  setCacheWritePolicy: (w) => set({ cacheWritePolicy: w, cycleIndex: 0, isPlaying: false }),
  setCacheMissPenalty: (p) => set({ cacheMissPenalty: Math.max(1, Math.min(200, p)) }),

  setMod5SubMode: (mode) =>
    set((s) => ({
      mod5SubMode: mode,
      cameraPreset: mode === 'flynn' ? CAMERA_PRESETS.mod5[1] : CAMERA_PRESETS.mod5[0],
      cameraVersion: s.cameraVersion + 1,
    })),
  setIoMode: (mode) => set({ ioMode: mode, cycleIndex: 0, isPlaying: false }),
  setFlynnMode: (mode) => set({ flynnMode: mode }),

  answerQuiz: (questionId, optionIdx) =>
    set((s) => {
      const next = { ...s.quizAnswers, [questionId]: optionIdx };
      try {
        window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return { quizAnswers: next };
    }),
  resetQuiz: () => {
    try {
      window.localStorage.removeItem(QUIZ_STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ quizAnswers: {} });
  },

  jumpToDemo: (target) => {
    const s = get();
    const updates: Partial<SimStoreState> = {
      quizOpen: false,
      currentModule: target.moduleId,
      isPlaying: false,
      cycleIndex: 0,
      cameraPreset: CAMERA_PRESETS[target.moduleId][0],
      cameraVersion: s.cameraVersion + 1,
    };
    if (target.moduleId === 'mod2' && target.subMode) {
      updates.mod2SubMode = target.subMode as 'memory' | 'ieee754';
      updates.activeChapter = target.subMode === 'ieee754' ? 4 : 3;
      if (target.subMode === 'ieee754') {
        updates.ieeeInput = -13.375;
        updates.cameraPreset = CAMERA_PRESETS.mod2[1];
      }
    }
    if (target.moduleId === 'mod3') {
      updates.activeChapter = 5;
      if (target.subMode) updates.mod3SubMode = target.subMode as 'single-cycle' | 'multicycle' | 'pipeline';
      if (target.presetId) {
        const preset = getActiveRiscvPreset(target.presetId);
        updates.riscvPresetId = target.presetId;
        updates.customCode = preset.code;
        if (target.presetId === 'data-hazard') updates.cycleIndex = 3; // CC4 ForwardA=10
        if (target.presetId === 'load-use') updates.cycleIndex = 2; // CC3 Stall!
      }
      updates.cameraPreset = CAMERA_PRESETS.mod3[1];
    }
    if (target.moduleId === 'mod4') updates.activeChapter = 6;
    if (target.moduleId === 'mod5') {
      if (target.subMode) updates.mod5SubMode = target.subMode as 'io' | 'flynn';
      updates.activeChapter = target.subMode === 'flynn' ? 8 : 7;
    }
    set(updates);
  },
}));
