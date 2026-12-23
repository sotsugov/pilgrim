import type { Infer } from "convex/values";
import {
  buildFallbackScene,
  type ResolvedOption,
  simpleHash,
} from "./engineHelpers";
import { generateSceneWithProvider } from "./providers";
import type {
  GeneratedScenePayload,
  ProviderGenerationInput,
} from "./providers/types";
import type { TurnState } from "./story";
import type { generationMetaValidator } from "./validators";

export type GeneratedTurn = {
  generatedScene: GeneratedScenePayload;
  generationMeta: Infer<typeof generationMetaValidator>;
};

export function act2Disabled() {
  return process.env.ACT_2_DISABLED?.trim().toLowerCase() !== "false";
}

export function needsGeneration({ transition }: ResolvedOption) {
  return transition.kind === "act2Hook" || transition.kind === "act2Continue";
}

function providerInput(
  { session, storyConfig, sceneDescription, memory, recentTurns }: TurnState,
  { text, effects, transition }: ResolvedOption,
): ProviderGenerationInput {
  return {
    config: {
      provider: storyConfig.provider,
      model: storyConfig.model,
      temperature: storyConfig.temperature,
      maxOutputTokens: storyConfig.maxOutputTokens,
    },
    context: {
      storySlug: session.storySlug,
      act: "act2",
      hookKey: "hookKey" in transition ? transition.hookKey : undefined,
      currentDescription: sceneDescription,
      selectedOptionText: text,
      selectedOptionEffects: effects,
      sessionEffects: session.effects,
      rollingSummary: memory.rollingSummary,
      facts: memory.facts,
      unresolvedThreads: memory.unresolvedThreads,
      resolvedThreads: memory.resolvedThreads,
      tone: memory.tone,
      flags: memory.flags,
      recentTurns,
      choiceCountMin: storyConfig.choiceCountMin,
      choiceCountMax: storyConfig.choiceCountMax,
      systemPromptVersion: storyConfig.systemPromptVersion,
      worldBible: storyConfig.worldBible,
    },
  };
}

export async function generateTurn(
  turn: TurnState,
  option: ResolvedOption,
): Promise<GeneratedTurn> {
  const input = providerInput(turn, option);
  const startedAt = Date.now();
  const generatedScene = await generateSceneWithProvider(input);
  return {
    generatedScene,
    generationMeta: {
      provider: input.config.provider,
      model: input.config.model,
      status: "success",
      latencyMs: Date.now() - startedAt,
      usedFallback: false,
      promptHash: simpleHash(JSON.stringify(input)),
    },
  };
}

export async function generateTurnOrFallback(
  turn: TurnState,
  option: ResolvedOption,
): Promise<GeneratedTurn> {
  const startedAt = Date.now();
  try {
    return await generateTurn(turn, option);
  } catch (error) {
    const input = providerInput(turn, option);
    return {
      generatedScene: buildFallbackScene({ step: turn.session.steps + 1 }),
      generationMeta: {
        provider: input.config.provider,
        model: input.config.model,
        status: "fallback",
        errorCode: errorCode(error),
        latencyMs: Date.now() - startedAt,
        usedFallback: true,
        promptHash: simpleHash(JSON.stringify(input)),
      },
    };
  }
}

function errorCode(error: unknown) {
  const message = error instanceof Error ? error.message : error;
  return typeof message === "string" ? message.slice(0, 400) : "unknown_error";
}
