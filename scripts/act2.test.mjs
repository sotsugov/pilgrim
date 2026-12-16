import { afterEach, expect, test } from "bun:test";
import { chooseOption, warmCurrentScene } from "../convex/engine";

const initial = process.env.ACT_2_DISABLED;
afterEach(() => {
  if (initial === undefined) delete process.env.ACT_2_DISABLED;
  else process.env.ACT_2_DISABLED = initial;
});

const choice = { sessionId: "test", optionIndex: 0 };

for (const kind of ["act2Hook", "act2Continue"]) {
  test(`disabled Act II blocks generation and prefetch for ${kind}`, async () => {
    process.env.ACT_2_DISABLED = "true";
    let reads = 0;
    let turn;
    const ctx = {
      runQuery: async () => {
        reads++;
        return {
          session: { steps: 16, currentNodeRef: { kind: "act1", legacyId: 50 } },
          options: [{ transition: { kind } }],
        };
      },
      runMutation: async (_, args) => { turn = args; },
    };
    await chooseOption._handler(ctx, choice);
    expect(turn.expectedStep).toBe(16);
    expect(turn.generatedScene).toBeUndefined();
    expect(turn.generationMeta).toBeUndefined();
    const result = await warmCurrentScene._handler(ctx, { sessionId: "test" });
    expect(result.warmed).toBe(0);
    expect(reads).toBe(1);
  });
}

test("only an explicit false enables preparation of Act II", async () => {
  let reads = 0;
  const ctx = {
    runQuery: async () => {
      reads++;
      return { session: { status: "terminal" } };
    },
  };
  delete process.env.ACT_2_DISABLED;
  await warmCurrentScene._handler(ctx, choice);
  expect(reads).toBe(0);
  process.env.ACT_2_DISABLED = "false";
  await warmCurrentScene._handler(ctx, choice);
  expect(reads).toBe(1);
});
