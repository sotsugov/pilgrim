import { v } from "convex/values";
import { internalMutation, type MutationCtx } from "./_generated/server";
import { authoredScenes, toAct1Nodes } from "./act1";
import { DEFAULT_STORY_CONFIG, DEFAULT_STORY_SLUG } from "./engineConstants";
import { getAct1Node, getStoryConfig } from "./story";

const storySettings = {
  active: v.optional(v.boolean()),
  provider: v.optional(v.string()),
  model: v.optional(v.string()),
  temperature: v.optional(v.number()),
  maxOutputTokens: v.optional(v.number()),
  choiceCountMin: v.optional(v.number()),
  choiceCountMax: v.optional(v.number()),
  act1EndLegacyId: v.optional(v.number()),
  memoryWindowSize: v.optional(v.number()),
  systemPromptVersion: v.optional(v.string()),
  worldBible: v.optional(v.string()),
};

type StorySettings = Partial<typeof DEFAULT_STORY_CONFIG> & {
  worldBible?: string;
};

// These functions are internal. The browser holds the deployment URL, so a
// public mutation here would let any visitor rewrite the story.
export const upsertStoryConfig = internalMutation({
  args: { storySlug: v.optional(v.string()), ...storySettings },
  handler: async (ctx, { storySlug = DEFAULT_STORY_SLUG, ...settings }) =>
    saveStoryConfig(ctx, storySlug, settings),
});

export const act1 = internalMutation({
  args: { storySlug: v.optional(v.string()), model: v.optional(v.string()) },
  handler: async (ctx, { storySlug = DEFAULT_STORY_SLUG, model }) => {
    const now = Date.now();
    await saveStoryConfig(ctx, storySlug, model ? { model } : {});

    let inserted = 0;
    let updated = 0;
    for (const node of toAct1Nodes(authoredScenes)) {
      const existing = await getAct1Node(ctx, storySlug, node.legacyId);
      if (existing) {
        await ctx.db.patch(existing._id, { ...node, updatedAt: now });
        updated += 1;
      } else {
        await ctx.db.insert("act1Nodes", {
          storySlug,
          ...node,
          createdAt: now,
          updatedAt: now,
        });
        inserted += 1;
      }
    }

    return { storySlug, inserted, updated };
  },
});

// Settings left out of a call keep the value already saved.
async function saveStoryConfig(
  ctx: MutationCtx,
  slug: string,
  settings: StorySettings,
) {
  const now = Date.now();
  const existing = await getStoryConfig(ctx, slug);
  if (existing) {
    await ctx.db.patch(existing._id, {
      systemPromptVersion: DEFAULT_STORY_CONFIG.systemPromptVersion,
      ...settings,
      updatedAt: now,
    });
    return existing._id;
  }
  return ctx.db.insert("storyConfigs", {
    slug,
    ...DEFAULT_STORY_CONFIG,
    ...settings,
    createdAt: now,
    updatedAt: now,
  });
}
