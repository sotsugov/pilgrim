# Pilgrim

Pilgrim is a choose-your-own-adventure psychological thriller. Act I is hand-authored in `data/destinations.json`. Act II is generated at runtime from the prompt in `convex/providers/openai.ts`. Setup and architecture are in `README.md`.

## Writing prose in Pilgrim

These principles cover every word a player or reader sees: scene descriptions, options, titles, terminal and fallback scenes, interface labels, status and error messages, page metadata, the generation prompt, docs, comments and commit messages. Check every new or changed line against them before you finish. The procedure is in "Checking new copy" at the end.

### The voice

Someone wakes in a cell with the water rising and no memory of who they were. The prose reports what is in front of them and what they do about it. It gives the make of the lock and the height of the water. It says nothing about what either means. A reader should leave each scene with more facts than they had and less trust in them.

### Sources

Four writers shape the voice. Take what is listed and leave the rest.

- William Gibson, for the hardware. Technology here was manufactured, installed, serviced and left to wear out. Give the object, its material and its condition: a stencilled asset number, a gasket gone hard, a camera housing short of one screw. Never explain how a device works. The reader works out the system from what it leaves behind. Leave his slang, his brand names and his neon.
- Ursula K. Le Guin, for the sentence. Short common words in sentences that can be said aloud. Elemental nouns carry the weight: water, door, name, hand, light, cold. A scene may stand as a parable so long as nobody in it says so. Leave her consolation.
- Jean-Paul Sartre, for the stance. The pilgrim is what the pilgrim does. Objects are there, exact and indifferent. A choice has no justification outside itself and the text never supplies one. State the act and what it costs. Leave the lecture; nobody in Pilgrim explains existentialism.
- Ingmar Bergman, for the double. Every scene holds two people even when it holds one: the captive and the person who built the cell, the face and whoever is behind it. Stay close on faces, hands and silence. Write a dream as plainly as a corridor. Whoever is watching does not answer.

Le Guin and Sartre pull against each other. She lets a plain sentence ring; he strips it until nothing rings. Write towards her and edit towards him. When a line is beautiful and you cannot say what it reports, cut it.

Pilgrim then goes darker than any of the four. No reading is ever confirmed. The pilgrim may be the subject, the researcher or a recording of either, and the text keeps all of these open to the last line.

### Principles

#### Report the surface

Write what the senses deliver: the object, what it is made of, how cold it is, how far away, how many. `The water is at your knees` does more than any sentence about dread. The reader brings the dread.

#### Be exact about what is seen and silent about what it means

Uncertainty in Pilgrim is built from firm statements that cannot all be true. Hedging words (`seems`, `almost`, `somehow`, `perhaps`, `slightly`) only blur the picture. State two facts that contradict each other and move on. The narrator never asks the reader a question and never points at the ambiguity.

#### Use plain words

Choose the short word: start, try, use, end, dark, cold. Abstract nouns such as `consciousness`, `reality`, `existence`, `meaning`, `truth`, `identity` and `void` have been spent by the genre. A scene may use one if it has earned it. Most scenes use none.

#### Ration the figures of speech

One simile or metaphor per scene at most, and most scenes need none. Draw it from the pilgrim's world: pipework, wards, tools, weather. Never follow one image with a second, and never explain an image with an `as if` clause.

#### Put the feeling in the body

Leave the emotion unnamed. Give the hand that will not close or the breath being counted, then the next thing done.

#### Let the pilgrim choose and keep the narrator out of it

The text does not judge a choice or explain what it reveals. Traits are what acts leave behind: the player fired, and `VETERAN` is the residue. The same hand can be gentle in one scene and cruel in the next. No option is marked as the good one.

#### Keep the double in the evidence

Show the divided self through objects: your handwriting on a clipboard you have never seen, a lab coat that fits. Paired adjectives such as `both alien and familiar` only announce it.

#### The facility speaks flat

Intercoms, labels, printouts and staff use the language of procedure. `Containment breach in cell block B. All units respond.` The calm is the threat.

#### Stay in the scene

One place and one stretch of time, with events happening now. A paragraph that compresses a week of investigation into two sentences is a synopsis. Write the one room where the investigation turned.

#### End on a fact

The last sentence of a scene is an object or an act. Close without a moral or a reminder of the stakes.

#### Hold continuity

A light that was green stays green. If the pilgrim holds a gun, an earlier scene put it there. The pilgrim's doubt has to come from the world, so the world has to be consistent. Check a new scene against the scenes that lead into it.

### Mechanics for fiction

- Second person, present tense. The narrator knows only what the pilgrim perceives.
- The pilgrim has no name, age, gender or face in narration.
- Most sentences run under 20 words. A scene may carry one long sentence when it follows continuous movement.
- A scene description runs 40 to 110 words. A longer one needs a reason.
- Open sentences with the subject and the verb. Avoid participle openers such as `Seeking allies, you find`.
- Cut adverbs that repeat the verb: `cautiously`, `carefully`, `meticulously`, `swiftly`, `suddenly`.
- Dialogue is rare and short. People say less than they know and nobody explains the plot.
- Spell out numbers in narration. Use digits only for what the pilgrim reads off a surface, such as a display or a label.
- Metric units.

### Options

- An option is an act the pilgrim can take now. Start with an imperative verb. Three to twelve words, no full stop.
- State the act. Leave out its likely outcome and any argument for it.
- Each option should cost something different. If two options lead to the same scene for the same reason, cut one.
- A trait-gated option sounds like that trait's way of seeing. The veteran counts exits; the scholar counts intervals. Leave the trait's name out of the text. Players never see trait names.
- The opening dream is the exception. There an option is a memory to claim, written as a short scene of up to 40 words and held to the same rules as any other.
- Trait and item tokens are uppercase nouns or adjectives of one or two words: `VETERAN`, `PIPE`.

### Titles

Sentence case, four words at most, naming something in the scene.

### Interface copy

- The interface is the facility's instrument panel. It may speak as the facility does, flat and procedural. It never sells and never chats.
- Labels are one or two plain words in sentence case: `Begin`, `Reset`, `New session`.
- Status lines say what is happening, in the present tense, with no trailing dots: `Loading session`.
- An error says what failed and what the player can do next, in one sentence each.
- Developer diagnostics stay out of the player's view. Where they must appear, write them as plain technical English and keep them apart from the fiction.
- No slogans or taglines. The landing page describes the situation in the game's own voice.

### Generated scenes

The system prompt in `convex/providers/openai.ts` is copy, and so is every scene it produces. The prompt must carry a condensed form of this guide: the voice, the mechanics, the option format and the hard rules. When the guide changes, change the prompt to match. Fallback scenes in `convex/engineHelpers.ts` and injected options in `convex/story.ts` follow the same rules.

### Docs, comments and commits

Plain technical English under the same hard rules. Code identifiers and third-party names keep their original spelling (`normalizeGeneratedScene`, `text-center`).

### Hard rules

- British English: `-ise`, `-yse`, `-our`, `-re`, doubled consonants (`travelled`), `grey`, `towards`, `metre` for the unit.
- No en dashes and no em dashes, anywhere. Use a full stop, a comma, a semicolon or a colon. Write ranges with "to". Hyphens join compound words and do nothing else.
- No emoji and no decorative symbols.
- No exclamation marks.
- No ellipses, as a single character or as three dots. A sentence ends, or the next event cuts it off.
- Straight quotes. Single for speech, double for a quotation inside speech.
- Sentence case for titles, headings and buttons.
- No serial comma unless the sentence is ambiguous without it.
- No bold, italics or capitals for emphasis in copy.

### Words and patterns to cut

Spent words: `delve`, `tapestry`, `labyrinth`, `embark`, `beckon`, `journey`, `unravel`, `eerie`, `sinister`, `surreal`, `visceral`, `palpable`, `liminal`, `ethereal`, `myriad`, `testament`, `shards`, `veil`, `abyss`, and `whisper` or `echo` used as metaphor.

Patterns that mark text as machine-written or as stock thriller:

- Reversals: `not X but Y`, `less like X and more like Y`, `it is not just X`.
- Rhetorical threes: three adjectives, three parallel clauses, three-part slogans.
- Paired paradox: `both alien and familiar`, `foreign and intimate`.
- Similes in a chain, or any image followed by its explanation.
- Rhetorical questions from the narrator.
- Vague perception: `a sense of`, `a feeling of`, `seems to`, `you can't shake the feeling`.
- Emotion as the subject of the sentence: `Relief washes over you`, `Frustration mounts`, `Determination fuels your actions`.
- Stakes filler: `Every second counts`, `time is critical`, `the implications are staggering`, `weighs heavily on you`.
- A closing line that states the theme.
- Helper voice in the interface or docs: `Let's`, `Simply`, `Feel free`, greetings, sign-offs.

### Before and after

The "before" lines are adapted from the current Act I and landing page.

Scene opening:

```text
Your eyes are closed, yet visions penetrate the thin membrane of consciousness like needles through silk.
```

> Your eyes are closed. The pictures come anyway. There are four, each as sharp as a photograph. You know all four. You can only have lived one.

Dream option:

```text
A city square unfolds like a malevolent flower. The bodies are arranged in patterns that suggest meaning while denying it.
```

> A city square in rain. A man kneels on the cobbles in front of you and says your name. The pistol in your hand is service issue. You know its weight.

Turn in a scene:

```text
Relief washes over you, but it's short-lived as an ear-splitting alarm blares. Red lights flash, and the situation escalates.
```

> The pump stutters. The water stops at your collarbone. A siren starts somewhere above the ceiling and the light over the door turns red.

Synopsis turned back into a scene:

```text
Choosing to delve deeper despite the risks, you uncover a hidden agenda within the facility. The implications are staggering.
```

> The filing cabinet is unlocked. Each folder holds a consent form and a photograph of someone asleep. Your photograph is in the ninth folder. Your signature is on every form, on the line for the witness.

Option:

```text
Search meticulously for any hidden seams or panels that could grant access
```

> Run your fingers along the wall for a seam

Landing page:

```text
Delve Deep. Decipher the Unknown. Determine Your Fate.
```

> You wake in a cell with the water rising. Somebody is watching.

### Checking new copy

Any change that adds or edits copy goes through this before it is finished.

1. Run `bun run check:prose`. It scans the lines added since `main` for dashes, emoji, curly quotes, ellipses, American spellings, the most common spent words, and exclamation marks in story data. Fix every hit. `bun run check:prose --all` scans whole files.
2. Read each new line against the questions below. The script cannot judge these.
   - Could the pilgrim touch, see, hear or count every noun?
   - Is an emotion named where a body or an act would do?
   - Does any sentence say what the scene means?
   - Is there more than one figure of speech?
   - Does the last sentence land on an object or an act?
   - Do the facts agree with the scenes that lead here?
   - Does each option open with a verb and cost something different?
   - Does any pattern from the cut list survive?
3. Say in your summary which copy you checked and what you changed.

Copy written before this guide stays as it is until someone edits it. When you edit a scene, bring the whole scene into line.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

`node_modules/convex/docs/index.md` lists every page.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
