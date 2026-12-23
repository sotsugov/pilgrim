import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  action,
  type ActionCtx,
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import {
  DEFAULT_PREFETCH_OPTIONS,
  DEFAULT_STORY_CONFIG,
  DEFAULT_STORY_SLUG,
  PREFETCH_TTL_MS,
  RESET_EFFECT,
  START_LEGACY_NODE_ID,
} from "./engineConstants";
import {
  applyEffects,
  defaultMemoryState,
  isGameOver,
  mergeMemory,
  mergeRecentTurnIds,
  uniqueStrings,
} from "./engineHelpers";
import {
  act2Disabled,
  type GeneratedTurn,
  generateTurn,
  generateTurnOrFallback,
  needsGeneration,
} from "./generation";
import {
  clearPrefetches,
  getAct1Node,
  getStartNode,
  getStoryConfig,
  loadMemory,
  loadTurn,
  resolveScene,
  saveMemory,
  serializeNodeRef,
  type TurnState,
} from "./story";
import { generatedSceneValidator, generationMetaValidator } from "./validators";

export const startSession = mutation({
  args: {
    storySlug: v.optional(v.string()),
    playerId: v.optional(v.string()),
  },
  handler: async (ctx, { storySlug = DEFAULT_STORY_SLUG, playerId }) => {
    const now = Date.now();
    const startNode = await getStartNode(ctx, storySlug);

    if (!(await getStoryConfig(ctx, storySlug))) {
      await ctx.db.insert("storyConfigs", {
        slug: storySlug,
        ...DEFAULT_STORY_CONFIG,
        createdAt: now,
        updatedAt: now,
      });
    }

    const sessionId = await ctx.db.insert("sessions", {
      playerId,
      storySlug,
      currentNodeRef: { kind: "act1", legacyId: START_LEGACY_NODE_ID },
      effects: uniqueStrings(startNode.effects),
      steps: 0,
      status: "active",
      startedAt: now,
      updatedAt: now,
    });
    await saveMemory(ctx, sessionId, undefined, defaultMemoryState());

    return sessionId;
  },
});

export const getCurrentScene = query({
  // The browser may hold an ID from another deployment. Treat it as a missing
  // session so the page can start a new one.
  args: { sessionId: v.string() },
  handler: async (ctx, args) => {
    const sessionId = ctx.db.normalizeId("sessions", args.sessionId);
    const session = sessionId && (await ctx.db.get(sessionId));
    if (!session) {
      return null;
    }

    const disabled = act2Disabled();
    const paused =
      disabled &&
      Boolean(session.act2Paused || session.currentNodeRef.kind === "act2");
    const { scene, options } = await resolveScene(ctx, session);

    return {
      act2Disabled: disabled,
      act2Paused: paused,
      session: {
        sessionId: session._id,
        steps: session.steps,
        // Players never see traits, so their names stay on the server.
        effectCount: session.effects.length,
      },
      scene: {
        ...scene,
        options: paused ? [] : options.map(({ text }) => ({ text })),
      },
    };
  },
});

export const chooseOption = action({
  args: {
    sessionId: v.id("sessions"),
    optionIndex: v.number(),
  },
  handler: async (ctx, { sessionId, optionIndex }) => {
    const turn = await ctx.runQuery(
      internal.engine.getTurnStateForChoiceInternal,
      { sessionId },
    );
    const option = turn.options[optionIndex];
    if (!option) {
      throw new Error("Selected option is out of range");
    }

    let generated: GeneratedTurn | null = null;
    if (needsGeneration(option) && !act2Disabled()) {
      generated =
        (await ctx.runQuery(internal.engine.getPrefetchedGenerationInternal, {
          sessionId,
          sourceStep: turn.session.steps,
          sourceNodeKey: serializeNodeRef(turn.session.currentNodeRef),
          optionIndex,
        })) ?? (await generateTurnOrFallback(turn, option));
    }

    await ctx.runMutation(internal.engine.commitTurnInternal, {
      sessionId,
      optionIndex,
      expectedStep: turn.session.steps,
      generatedScene: generated?.generatedScene,
      generationMeta: generated?.generationMeta,
    });

    // Prepare the next scenes while the player reads.
    if (!act2Disabled()) {
      await ctx.scheduler.runAfter(
        0,
        internal.engine.warmCurrentSceneInternal,
        { sessionId, maxOptions: DEFAULT_PREFETCH_OPTIONS },
      );
    }

    return { ok: true };
  },
});

const warmArgs = {
  sessionId: v.id("sessions"),
  maxOptions: v.optional(v.number()),
};

export const warmCurrentScene = action({
  args: warmArgs,
  handler: warmScene,
});

export const warmCurrentSceneInternal = internalAction({
  args: warmArgs,
  handler: warmScene,
});

export const getTurnStateForChoiceInternal = internalQuery({
  args: { sessionId: v.id("sessions") },
  handler: (ctx, { sessionId }) => loadTurn(ctx, sessionId),
});

const prefetchKey = {
  sessionId: v.id("sessions"),
  sourceStep: v.number(),
  sourceNodeKey: v.string(),
  optionIndex: v.number(),
};

export const getPrefetchedGenerationInternal = internalQuery({
  args: prefetchKey,
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("prefetchedGenerations")
      .withIndex("by_session_source_option", (q) =>
        q
          .eq("sessionId", args.sessionId)
          .eq("sourceStep", args.sourceStep)
          .eq("optionIndex", args.optionIndex),
      )
      .order("desc")
      .collect();
    const now = Date.now();
    const match = rows.find(
      (row) =>
        !row.consumedAt &&
        row.expiresAt > now &&
        row.sourceNodeKey === args.sourceNodeKey,
    );

    return match
      ? {
          generatedScene: match.generatedScene,
          generationMeta: match.generationMeta,
        }
      : null;
  },
});

export const storePrefetchedGenerationInternal = internalMutation({
  args: {
    ...prefetchKey,
    generatedScene: generatedSceneValidator,
    generationMeta: generationMetaValidator,
  },
  handler: async (ctx, args) => {
    // The player may have moved on while the model was writing.
    const session = await ctx.db.get(args.sessionId);
    if (
      !session ||
      session.steps !== args.sourceStep ||
      serializeNodeRef(session.currentNodeRef) !== args.sourceNodeKey
    ) {
      return;
    }

    const now = Date.now();
    await ctx.db.insert("prefetchedGenerations", {
      ...args,
      createdAt: now,
      expiresAt: now + PREFETCH_TTL_MS,
    });
  },
});

export const commitTurnInternal = internalMutation({
  args: {
    sessionId: v.id("sessions"),
    optionIndex: v.number(),
    expectedStep: v.number(),
    generatedScene: v.optional(generatedSceneValidator),
    generationMeta: v.optional(generationMetaValidator),
  },
  handler: async (ctx, args) => {
    const { sessionId, generatedScene, generationMeta } = args;
    const session = await ctx.db.get(sessionId);
    if (!session) {
      throw new Error("Session not found");
    }
    if (session.steps !== args.expectedStep) {
      throw new Error("The session has changed. Try again.");
    }

    const { options } = await resolveScene(ctx, session);
    const option = options[args.optionIndex];
    if (!option) {
      throw new Error("Selected option is not available");
    }

    const now = Date.now();
    const { transition } = option;
    const { id: memoryId, memory } = await loadMemory(ctx, sessionId);

    if (option.effects.includes(RESET_EFFECT)) {
      const startNode = await getStartNode(ctx, session.storySlug);
      await ctx.db.patch(sessionId, {
        currentNodeRef: { kind: "act1", legacyId: START_LEGACY_NODE_ID },
        effects: uniqueStrings(startNode.effects),
        steps: 0,
        status: "active",
        updatedAt: now,
      });
      await saveMemory(ctx, sessionId, memoryId, defaultMemoryState());
      await clearPrefetches(ctx, sessionId);
      return;
    }

    if (needsGeneration(option) && act2Disabled()) {
      // Keep the last scene and its choices available when Act II reopens.
      await ctx.db.patch(sessionId, { act2Paused: true, updatedAt: now });
      return;
    }

    const storyConfig = await getStoryConfig(ctx, session.storySlug);
    if (!storyConfig) {
      throw new Error(`Story config "${session.storySlug}" not found`);
    }

    const step = session.steps + 1;
    let appliedEffects = option.effects;
    let nodeRef = session.currentNodeRef;

    if (transition.kind === "act1") {
      const node = await getAct1Node(
        ctx,
        session.storySlug,
        transition.legacyId,
      );
      if (!node) {
        throw new Error(
          `Act I node ${transition.legacyId} could not be found`,
        );
      }
      appliedEffects = [...appliedEffects, ...node.effects];
      nodeRef = { kind: "act1", legacyId: transition.legacyId };
    } else if (transition.kind === "gameOver") {
      nodeRef = { kind: "terminal", code: transition.code ?? "GAME_OVER" };
    } else {
      if (!generatedScene || !generationMeta) {
        throw new Error("Act II needs a generated scene");
      }
      const count = generatedScene.options.length;
      const { choiceCountMin, choiceCountMax } = storyConfig;
      if (count < choiceCountMin || count > choiceCountMax) {
        throw new Error(
          `Generated scene has ${count} options, expected ${choiceCountMin} to ${choiceCountMax}`,
        );
      }

      const generatedNodeId = await ctx.db.insert("generatedNodes", {
        sessionId,
        sequence: step,
        ...generatedScene,
        provider: generationMeta.provider,
        model: generationMeta.model,
        promptHash: generationMeta.promptHash,
        originHookKey: transition.hookKey,
        createdAt: now,
      });
      await ctx.db.insert("generationEvents", {
        sessionId,
        step,
        ...generationMeta,
        createdAt: now,
      });
      nodeRef = { kind: "act2", generatedNodeId };
    }

    const effects = applyEffects(session.effects, appliedEffects);
    if (nodeRef.kind !== "terminal" && isGameOver(effects)) {
      nodeRef = { kind: "terminal", code: "GAME_OVER" };
    }

    await ctx.db.patch(sessionId, {
      act2Paused: undefined,
      currentNodeRef: nodeRef,
      effects,
      steps: step,
      status: nodeRef.kind === "terminal" ? "terminal" : "active",
      updatedAt: now,
    });

    const choiceId = await ctx.db.insert("sessionChoices", {
      sessionId,
      step,
      sourceNodeRef: session.currentNodeRef,
      optionIndex: args.optionIndex,
      optionText: option.text,
      appliedEffects,
      resultNodeRef: nodeRef,
      createdAt: now,
    });

    const { memoryWindowSize } = storyConfig;
    await saveMemory(ctx, sessionId, memoryId, {
      ...mergeMemory(memory, {
        choiceText: option.text,
        appliedEffects,
        memoryDelta: generatedScene?.memoryDelta,
      }),
      recentTurnIds: mergeRecentTurnIds(
        memory.recentTurnIds,
        choiceId,
        memoryWindowSize,
      ),
    });
    await clearPrefetches(ctx, sessionId);
  },
});

async function warmScene(
  ctx: ActionCtx,
  args: { sessionId: Id<"sessions">; maxOptions?: number },
): Promise<{ warmed: number; skipped: number; failed: number }> {
  const result = { warmed: 0, skipped: 0, failed: 0 };
  if (act2Disabled()) {
    return result;
  }

  const { sessionId } = args;
  const turn: TurnState = await ctx.runQuery(
    internal.engine.getTurnStateForChoiceInternal,
    { sessionId },
  );
  if (turn.session.status !== "active") {
    return result;
  }

  const limit = Math.max(
    1,
    Math.min(args.maxOptions ?? DEFAULT_PREFETCH_OPTIONS, 4),
  );
  const candidates = turn.options
    .map((option, optionIndex) => ({ option, optionIndex }))
    .filter(({ option }) => needsGeneration(option))
    .slice(0, limit);

  // The player can choose at any moment, so prepare the scenes side by side.
  await Promise.all(
    candidates.map(async ({ option, optionIndex }) => {
      const key = {
        sessionId,
        sourceStep: turn.session.steps,
        sourceNodeKey: serializeNodeRef(turn.session.currentNodeRef),
        optionIndex,
      };
      const ready = await ctx.runQuery(
        internal.engine.getPrefetchedGenerationInternal,
        key,
      );
      if (ready) {
        result.skipped += 1;
        return;
      }

      try {
        await ctx.runMutation(
          internal.engine.storePrefetchedGenerationInternal,
          { ...key, ...(await generateTurn(turn, option)) },
        );
        result.warmed += 1;
      } catch {
        result.failed += 1;
      }
    }),
  );

  return result;
}
