import type { Infer } from "convex/values";
import destinations from "../data/destinations.json";
import type { act1OptionValidator } from "./validators";

type Act1Option = Infer<typeof act1OptionValidator>;

export type AuthoredScene = {
  id: number;
  title?: string;
  description: string;
  requirements?: string[];
  effects?: string[];
  options: {
    text: string;
    destination: number;
    requirements?: string[];
    effects?: string[];
  }[];
};

export const authoredScenes: AuthoredScene[] = destinations;

// Act II writes these scenes when the player reaches them.
const FIRST_HOOK = 67;
const LAST_HOOK = 100;

export function toAct1Nodes(scenes: AuthoredScene[]) {
  const ids = new Set(scenes.map((scene) => scene.id));

  function transition(from: number, destination: number): Act1Option["next"] {
    if (ids.has(destination)) {
      return { kind: "act1", legacyId: destination };
    }
    if (destination >= FIRST_HOOK && destination <= LAST_HOOK) {
      return { kind: "act2Hook", hookKey: `legacy_${destination}` };
    }
    if (destination < 0) {
      return { kind: "gameOver", code: `legacy_${destination}` };
    }
    throw new Error(
      `Scene ${from} leads to ${destination}, which does not exist`,
    );
  }

  return scenes.map((scene) => ({
    legacyId: scene.id,
    title: scene.title,
    description: scene.description,
    requirements: scene.requirements ?? [],
    effects: scene.effects ?? [],
    options: scene.options.map((option) => ({
      text: option.text,
      requirements: option.requirements ?? [],
      effects: option.effects ?? [],
      next: transition(scene.id, option.destination),
    })),
  }));
}
