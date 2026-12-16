import { Id } from "./_generated/dataModel";
import { Doc } from "./_generated/dataModel";
import {
  GAME_OVER_EFFECT,
  RESET_EFFECT,
  START_LEGACY_NODE_ID,
} from "./engineConstants";
import { GeneratedScenePayload } from "./providers/types";

export type Act1Transition =
  | { kind: "act1"; legacyId: number }
  | { kind: "act2Hook"; hookKey: string }
  | { kind: "gameOver"; code?: string };

export type ResolvedOption = {
  text: string;
  requirements: string[];
  effects: string[];
  transition: Act1Transition | { kind: "act2Continue"; hookKey?: string };
};

export type TerminalScene = {
  kind: "terminal";
  code: string;
  title: string;
  description: string;
  options: Array<{ text: string; requirements: string[]; effects: string[] }>;
};

export function hasAnyRequirement(
  requirements: string[],
  effects: string[],
): boolean {
  return requirements.length === 0 || requirements.some((req) => effects.includes(req));
}

export function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values));
}

export function applyEffects(currentEffects: string[], appliedEffects: string[]) {
  if (appliedEffects.includes(RESET_EFFECT)) {
    return [];
  }
  return uniqueStrings([...currentEffects, ...appliedEffects]);
}

export function isGameOver(effects: string[], explicitGameOver = false): boolean {
  return explicitGameOver || effects.includes(GAME_OVER_EFFECT);
}

export function defaultMemoryState() {
  return {
    rollingSummary: "",
    facts: [] as string[],
    unresolvedThreads: [] as string[],
    resolvedThreads: [] as string[],
    tone: undefined as string | undefined,
    flags: [] as string[],
    recentTurnIds: [] as Id<"sessionChoices">[],
  };
}

export function memoryFromDoc(doc: Doc<"sessionMemories"> | null) {
  if (!doc) {
    return defaultMemoryState();
  }
  return {
    rollingSummary: doc.rollingSummary,
    facts: doc.facts,
    unresolvedThreads: doc.unresolvedThreads,
    resolvedThreads: doc.resolvedThreads,
    tone: doc.tone,
    flags: doc.flags,
    recentTurnIds: doc.recentTurnIds,
  };
}

export function mergeMemory(
  current: ReturnType<typeof defaultMemoryState>,
  args: {
    choiceText: string;
    appliedEffects: string[];
    memoryDelta?: GeneratedScenePayload["memoryDelta"];
    memoryWindowSize: number;
  },
) {
  const memoryDelta = args.memoryDelta ?? {
    facts: [],
    unresolvedThreads: [],
    resolvedThreads: [],
    flags: [],
  };

  const summaryLine = memoryDelta.summarySnippet ?? (
    args.appliedEffects.length
      ? `${args.choiceText} [${args.appliedEffects.join(", ")}]`
      : args.choiceText
  );

  return {
    rollingSummary: mergeSummary(current.rollingSummary, summaryLine),
    facts: uniqueStrings([
      ...current.facts,
      ...memoryDelta.facts,
      ...args.appliedEffects.map((effect) => `effect:${effect}`),
    ]).slice(-80),
    unresolvedThreads: uniqueStrings([
      ...current.unresolvedThreads,
      ...memoryDelta.unresolvedThreads,
    ]).slice(-40),
    resolvedThreads: uniqueStrings([
      ...current.resolvedThreads,
      ...memoryDelta.resolvedThreads,
    ]).slice(-40),
    tone: memoryDelta.tone ?? current.tone,
    flags: uniqueStrings([...current.flags, ...memoryDelta.flags]).slice(-40),
    recentTurnIds: current.recentTurnIds.slice(-args.memoryWindowSize),
  };
}

export function mergeRecentTurnIds(
  recentTurnIds: Id<"sessionChoices">[],
  newTurnId: Id<"sessionChoices">,
  memoryWindowSize: number,
) {
  return [...recentTurnIds, newTurnId].slice(-memoryWindowSize);
}

export function mergeSummary(existingSummary: string, line: string) {
  const trimmedLine = line.trim();
  if (!trimmedLine) {
    return existingSummary;
  }
  const next = existingSummary ? `${existingSummary}\n${trimmedLine}` : trimmedLine;
  return next.slice(-4000);
}

export function simpleHash(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash +=
      (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function buildFallbackScene(args: {
  step: number;
}): GeneratedScenePayload {
  const recording = args.step % 2 === 0;
  const fact = recording
    ? "You hear your own breathing while you hold your breath."
    : "You hear a second beat between the beats of your pulse.";

  return {
    title: recording ? "The click" : "The second beat",
    description: recording
      ? "You hear the last few seconds over again. There is a click at the end this time. You draw breath and hold it. Close to your left ear you go on breathing. A voice says, 'Mark the end of the take.' You feel the words against your teeth."
      : "The sound cuts out in the middle of a breath. You press two fingers under your jaw. Each beat of your pulse comes through twice. The second beat gets fainter as you turn your head. You hold still. It comes up on the other side.",
    options: [
      {
        text: recording ? "Speak over the voice" : "Turn towards the second beat",
        requirements: [],
        effects: [],
      },
      {
        text: recording
          ? "Count the breaths between clicks"
          : "Tap the interval out on your wrist",
        requirements: [],
        effects: ["ANALYTICAL", "CURIOUS"],
      },
    ],
    memoryDelta: {
      facts: [fact],
      unresolvedThreads: [recording ? "The recorded voice" : "The second beat"],
      resolvedThreads: [],
      flags: ["GENERATION_FALLBACK"],
      summarySnippet: fact,
    },
  };
}

export function terminalScene(code: string): TerminalScene {
  const gameOver = code === "GAME_OVER";
  return {
    kind: "terminal",
    code,
    title: gameOver ? "The earpiece" : "The tape",
    description: gameOver
      ? "You feel the hard rim of the earpiece against your skin. Someone peels the tape away, a little at a time. You hear the bed springs take a weight beside you. A thumb presses down on each of your eyelids in turn."
      : "You hear a reel turn in the dark. The loose end of the tape strikes the case with each turn. A switch clicks under your thumb. The reel stops. You take your hand away and another thumb settles in the hollow of the switch.",
    options: [
      {
        text: "Open your eyes",
        requirements: [],
        effects: [RESET_EFFECT],
      },
    ],
  };
}

export function isStartNode(ref: { kind: string; legacyId?: number }) {
  return ref.kind === "act1" && ref.legacyId === START_LEGACY_NODE_ID;
}
