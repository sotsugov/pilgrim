import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { START_LEGACY_NODE_ID } from "./engineConstants";
import {
  hasAnyRequirement,
  memoryFromDoc,
  type ResolvedOption,
  terminalScene,
} from "./engineHelpers";

export async function getStoryConfig(ctx: QueryCtx, storySlug: string) {
  const rows = await ctx.db
    .query("storyConfigs")
    .withIndex("by_slug", (q) => q.eq("slug", storySlug))
    .collect();
  return rows.find((row) => row.active) ?? rows[0] ?? null;
}

export function getAct1Node(
  ctx: QueryCtx,
  storySlug: string,
  legacyId: number,
) {
  return ctx.db
    .query("act1Nodes")
    .withIndex("by_story_legacy", (q) =>
      q.eq("storySlug", storySlug).eq("legacyId", legacyId),
    )
    .unique();
}

export async function getStartNode(ctx: QueryCtx, storySlug: string) {
  const node = await getAct1Node(ctx, storySlug, START_LEGACY_NODE_ID);
  if (!node) {
    throw new Error("Act I data is missing. Import it with bun run seed:act1.");
  }
  return node;
}

export async function loadMemory(ctx: QueryCtx, sessionId: Id<"sessions">) {
  const doc = await ctx.db
    .query("sessionMemories")
    .withIndex("by_session", (q) => q.eq("sessionId", sessionId))
    .unique();
  return { id: doc?._id, memory: memoryFromDoc(doc) };
}

export async function saveMemory(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  id: Id<"sessionMemories"> | undefined,
  memory: ReturnType<typeof memoryFromDoc>,
) {
  const row = { ...memory, updatedAt: Date.now() };
  if (id) {
    await ctx.db.patch(id, row);
  } else {
    await ctx.db.insert("sessionMemories", { sessionId, ...row });
  }
}

// Step numbers start again after an ending, so the memory holds the turns that
// belong to the current run.
async function loadRecentTurns(
  ctx: QueryCtx,
  turnIds: Id<"sessionChoices">[],
) {
  const turns = await Promise.all(turnIds.map((id) => ctx.db.get(id)));
  return turns.flatMap((turn) =>
    turn
      ? [
          {
            step: turn.step,
            optionText: turn.optionText,
            appliedEffects: turn.appliedEffects,
          },
        ]
      : [],
  );
}

export type TurnState = Awaited<ReturnType<typeof loadTurn>>;

// Everything an action needs to write the scene that follows a choice.
export async function loadTurn(ctx: QueryCtx, sessionId: Id<"sessions">) {
  const session = await ctx.db.get(sessionId);
  if (!session) {
    throw new Error("Session not found");
  }
  const storyConfig = await getStoryConfig(ctx, session.storySlug);
  if (!storyConfig) {
    throw new Error(`Story config "${session.storySlug}" not found`);
  }

  const { memory } = await loadMemory(ctx, sessionId);
  const { scene, options } = await resolveScene(ctx, session);

  return {
    session,
    storyConfig,
    sceneDescription: scene.description,
    options,
    memory,
    recentTurns: await loadRecentTurns(ctx, memory.recentTurnIds),
  };
}

export async function clearPrefetches(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
) {
  const rows = await ctx.db
    .query("prefetchedGenerations")
    .withIndex("by_session_source_option", (q) => q.eq("sessionId", sessionId))
    .collect();
  await Promise.all(rows.map((row) => ctx.db.delete(row._id)));
}

export function serializeNodeRef(ref: Doc<"sessions">["currentNodeRef"]) {
  switch (ref.kind) {
    case "act1":
      return `act1:${ref.legacyId}`;
    case "act2":
      return `act2:${ref.generatedNodeId}`;
    case "terminal":
      return `terminal:${ref.code}`;
  }
}

export async function resolveScene(ctx: QueryCtx, session: Doc<"sessions">) {
  const ref = session.currentNodeRef;

  if (session.status === "terminal" || ref.kind === "terminal") {
    const { title, description, options } = terminalScene(
      ref.kind === "terminal" ? ref.code : "GAME_OVER",
    );
    return {
      scene: { act: "terminal" as const, title, description },
      options: options.map(
        (option): ResolvedOption => ({
          ...option,
          transition: { kind: "act1", legacyId: START_LEGACY_NODE_ID },
        }),
      ),
    };
  }

  if (ref.kind === "act1") {
    const node = await getAct1Node(ctx, session.storySlug, ref.legacyId);
    if (!node) {
      throw new Error(`Act I node ${ref.legacyId} was not found in Convex`);
    }
    const options = node.options.map(
      ({ next, ...option }): ResolvedOption => ({
        ...option,
        transition: next,
      }),
    );
    return {
      scene: {
        act: "act1" as const,
        title: node.title,
        description: node.description,
      },
      options: openOptions(options, session.effects, {
        text: "Close your eyes",
        requirements: [],
        effects: [],
        transition: { kind: "act1", legacyId: START_LEGACY_NODE_ID },
      }),
    };
  }

  const node = await ctx.db.get(ref.generatedNodeId);
  if (!node) {
    throw new Error(`Generated node ${ref.generatedNodeId} was not found`);
  }
  const transition = {
    kind: "act2Continue" as const,
    hookKey: node.originHookKey,
  };
  return {
    scene: {
      act: "act2" as const,
      title: node.title,
      description: node.description,
    },
    options: openOptions(
      node.options.map((option) => ({ ...option, transition })),
      session.effects,
      {
        text: "Wait for a sound",
        requirements: [],
        effects: [],
        transition,
      },
    ),
  };
}

// A scene never leaves the player without a choice.
export function openOptions(
  options: ResolvedOption[],
  effects: string[],
  fallback: ResolvedOption,
): ResolvedOption[] {
  const open = options.filter((option) =>
    hasAnyRequirement(option.requirements, effects),
  );
  if (open.length > 0) {
    return open;
  }
  if (options.length === 0) {
    return [fallback];
  }

  // Open the choice with the fewest requirements.
  const easiest = options.reduce((best, option) =>
    option.requirements.length < best.requirements.length ? option : best,
  );
  return [{ ...easiest, requirements: [] }];
}
