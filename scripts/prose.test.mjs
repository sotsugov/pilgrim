import { afterEach, expect, test } from "bun:test";
import { buildFallbackScene, terminalScene } from "../convex/engineHelpers";
import { openaiProvider } from "../convex/providers/openai";
import scenes from "../data/destinations.json";
import { checkSceneProse } from "../lib/prose";

test("Act I uses short acts except for the four memories", () => {
  for (const scene of scenes) {
    expect(checkSceneProse(scene, scene.id === 1), "Scene " + scene.id).toEqual(
      [],
    );
  }
  const dream = scenes.find((scene) => scene.id === 1);
  expect(dream.options).toHaveLength(4);
  expect(checkSceneProse(dream).length).toBeGreaterThan(0);
});

test("both fallback scenes and both endings pass the same checks", () => {
  for (const scene of [
    buildFallbackScene({ step: 1 }),
    buildFallbackScene({ step: 2 }),
    terminalScene("GAME_OVER"),
    terminalScene("END"),
  ]) {
    expect(checkSceneProse(scene)).toEqual([]);
  }
});

const draft = buildFallbackScene({ step: 2 });
const [first, second] = draft.options;

test("the checks reject faults in descriptions, titles, options and traits", () => {
  for (const change of [
    { description: "The door shuts behind you." },
    { description: draft.description.repeat(3) },
    { description: draft.description + " A gray light comes on." },
    { description: draft.description + " You hear 2 clicks." },
    { description: draft.description + " The gate opens\u2014then shuts." },
    { description: draft.description + " The gap is two inches wide." },
    { title: "The Second Beat" },
    { title: "THE DOOR" },
    { title: "The sound of the tape" },
    { options: [first, { ...second, text: "Go on" }] },
    { options: [first, { ...second, text: "You touch the wall" }] },
    { options: [first, { ...second, text: "Touch the wall." }] },
    {
      options: [
        first,
        {
          ...second,
          text: "Touch the grey wall and hold your hand there until the bell rings",
        },
      ],
    },
    { options: [first, first] },
    { options: [first, { ...second, requirements: ["Scholar"] }] },
    { options: [first, { ...second, effects: ["BRASS DOOR KEY"] }] },
  ]) {
    expect(checkSceneProse({ ...draft, ...change }).length).toBeGreaterThan(0);
  }
  const description = draft.description + " The plate reads 'Cell 2'.";
  expect(checkSceneProse({ ...draft, description })).toEqual([]);
});

const originalFetch = globalThis.fetch;
const originalKey = process.env.OPENAI_API_KEY;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = originalKey;
});

function mockDrafts(...drafts) {
  process.env.OPENAI_API_KEY = "test";
  const requests = [];
  globalThis.fetch = async (_url, { body }) => {
    const { input, messages } = JSON.parse(body);
    requests.push(messages?.[0].content ?? input[0].content[0].text);
    const content = JSON.stringify(drafts.shift());
    return Response.json(
      input
        ? { output_text: content }
        : { choices: [{ message: { content } }] },
    );
  };
  return requests;
}

function generate(model) {
  return openaiProvider.generateScene({
    config: { model, maxOutputTokens: 700, temperature: 0.8 },
    context: { choiceCountMin: 2, choiceCountMax: 4 },
  });
}

test("a clean draft needs only one request", async () => {
  const requests = mockDrafts(draft);
  const scene = await generate("gpt-4.1-mini");
  expect(scene.description).toBe(draft.description);
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain("British English");
  expect(requests[0]).toContain("second person, present tense");
  expect(requests[0]).toContain("2 to 4 distinct options");
});

test("the provider corrects a failed prose check before returning the scene", async () => {
  const requests = mockDrafts({ ...draft, description: "You wait." }, draft);
  const scene = await generate("gpt-5");
  expect(scene.description).toBe(draft.description);
  expect(requests).toHaveLength(2);
  expect(requests[1]).toContain("write 40 to 110 words of description");
});

test("a second failure passes control to the engine fallback", async () => {
  const invalid = { ...draft, title: "The Second Beat" };
  const requests = mockDrafts(invalid, invalid);
  await expect(generate("gpt-4.1-mini")).rejects.toThrow("copy check");
  expect(requests).toHaveLength(2);
});

function mockFailures(...replies) {
  process.env.OPENAI_API_KEY = "test";
  let requests = 0;
  globalThis.fetch = async () => {
    const reply = replies[Math.min(requests, replies.length - 1)];
    requests += 1;
    return typeof reply === "number"
      ? new Response("refused", { status: reply })
      : Response.json({
          choices: [{ message: { content: JSON.stringify(reply) } }],
        });
  };
  return () => requests;
}

test("a refused key ends the attempt after one request", async () => {
  const requests = mockFailures(401);
  await expect(generate("gpt-4.1-mini")).rejects.toThrow("401");
  expect(requests()).toBe(1);
});

test("a rate limit gets one more request", async () => {
  const recovered = mockFailures(429, draft);
  expect((await generate("gpt-4.1-mini")).title).toBe(draft.title);
  expect(recovered()).toBe(2);

  const limited = mockFailures(429);
  await expect(generate("gpt-4.1-mini")).rejects.toThrow("429");
  expect(limited()).toBe(2);
});

test("a rejected parameter moves on to the next payload", async () => {
  const requests = mockFailures(400, draft);
  expect((await generate("gpt-4.1-mini")).title).toBe(draft.title);
  expect(requests()).toBe(2);
});
