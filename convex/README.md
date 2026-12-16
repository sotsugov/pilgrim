# Story functions

## Act I

[The import script](../scripts/migrate-destinations.mjs) reads the authored scenes and calls the mutations in [seed.ts](seed.ts). Each scene keeps its numeric ID. A choice that points to another scene in the file stays in Act I. The remaining destinations from 67 to 100 lead into Act II.

[The engine](engine.ts) shows a choice when the player meets any of its requirements. A choice with no requirements is open to everyone. The engine records the choice and applies its effects when the turn ends.

## Act II

The active entry in `storyConfigs` sets the provider, model and choice limits. The engine sends the current scene and the selected option to [the provider](providers/openai.ts) with the session history. It can prepare scenes for likely choices while the player reads.

The provider checks the draft against [the prose rules](../lib/prose.ts). If the prose fails, the provider requests one more draft with the faults listed. If the request for a chosen scene fails or the second draft fails the check, the engine uses [an authored fallback](engineHelpers.ts).

Convex saves the chosen scene in `generatedNodes`. Check `generationEvents` for the model, elapsed time and any error recorded for that turn.
