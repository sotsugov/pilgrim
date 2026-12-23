import { expect, test } from "bun:test";
import { authoredScenes, toAct1Nodes } from "../convex/act1";
import { openOptions } from "../convex/story";

const all = (scenes, key) =>
  scenes.flatMap((scene) => [
    ...(scene[key] ?? []),
    ...scene.options.flatMap((option) => option[key] ?? []),
  ]);

test("every choice leads to a scene or into Act II", () => {
  expect(() => toAct1Nodes(authoredScenes)).not.toThrow();
  expect(() =>
    toAct1Nodes([
      { id: 0, description: "", options: [{ text: "", destination: 101 }] },
    ]),
  ).toThrow("Scene 0 leads to 101");
});

test("scene IDs are unique and every scene can be reached", () => {
  const scenes = new Map(authoredScenes.map((scene) => [scene.id, scene]));
  expect(scenes.size).toBe(authoredScenes.length);

  const reached = new Set([0]);
  for (const id of reached) {
    for (const { destination } of scenes.get(id).options) {
      if (scenes.has(destination)) reached.add(destination);
    }
  }
  expect([...scenes.keys()].filter((id) => !reached.has(id))).toEqual([]);
});

test("every trait or item a choice asks for can be earned", () => {
  const earned = new Set(all(authoredScenes, "effects"));
  const missing = all(authoredScenes, "requirements").filter(
    (token) => !earned.has(token),
  );
  expect([...new Set(missing)]).toEqual([]);
});

test("one of the listed traits opens a choice", () => {
  const act = (text, ...requirements) => ({
    text,
    requirements,
    effects: [],
    transition: { kind: "act1", legacyId: 0 },
  });
  const wait = act("Wait for a sound");
  const both = act("Count the exits", "VETERAN", "LOGIC");
  const one = act("Count the beats", "SCHOLAR");

  expect(openOptions([both, one], ["LOGIC"], wait)).toEqual([both]);
  // With no trait that fits, the choice with the fewest requirements opens.
  expect(openOptions([both, one], [], wait)).toEqual([
    { ...one, requirements: [] },
  ]);
  expect(openOptions([], [], wait)).toEqual([wait]);
});
