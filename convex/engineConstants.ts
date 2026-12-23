export const DEFAULT_STORY_SLUG = "pilgrim";
export const START_LEGACY_NODE_ID = 0;
export const GAME_OVER_EFFECT = "GAME OVER";
export const RESET_EFFECT = "RESET";
export const DEFAULT_PREFETCH_OPTIONS = 2;
export const PREFETCH_TTL_MS = 1000 * 60 * 5;

export const DEFAULT_STORY_CONFIG = {
  active: true,
  provider: "openai",
  model: "gpt-4.1-mini",
  temperature: 0.8,
  maxOutputTokens: 700,
  choiceCountMin: 2,
  choiceCountMax: 4,
  act1EndLegacyId: 66,
  memoryWindowSize: 12,
  systemPromptVersion: "v2",
};
