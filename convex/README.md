# Story functions

- [engine.ts](engine.ts) holds the functions the browser calls and the transaction that ends a turn.
- [story.ts](story.ts) reads scenes, memory and settings, and decides which choices are open.
- [generation.ts](generation.ts) asks a provider for an Act II scene and falls back when it fails.
- [act1.ts](act1.ts) turns the authored file into database rows and [seed.ts](seed.ts) saves them.

## Act I

`bun run seed:act1` pushes the functions and imports the authored scenes. The functions in [seed.ts](seed.ts) are internal, so only someone with access to the deployment can run them. Each scene keeps its numeric ID. A choice that points to another scene in the file stays in Act I. Destinations from 67 to 100 lead into Act II. Any other destination stops the import.

The engine shows a choice when the player meets any of its requirements. A choice with no requirements is open to everyone. The engine records the choice and applies its effects when the turn ends.

## Act II

The active entry in `storyConfigs` sets the provider, model and choice limits. The engine sends the current scene and the selected option to [the provider](providers/openai.ts) with the session history. It prepares scenes for the first two choices while the player reads and deletes them when the turn ends.

The provider checks the draft against [the prose rules](../lib/prose.ts). If the prose fails, the provider requests one more draft with the faults listed. A rate limit or an outage gets one more request. A refused key gets none. If the request for a chosen scene fails or the second draft fails the check, the engine uses [an authored fallback](engineHelpers.ts).

Convex saves the chosen scene in `generatedNodes`. Check `generationEvents` for the model, elapsed time and any error recorded for that turn.

### Planned

Act I grants `CYNICAL`, `CURIOUS`, `DREAMEATER` and `DREAMWEAVER`, but none of them opens a choice there. They should open choices in Act II. The provider already receives them with the player's other traits. Nothing yet makes it use them.
