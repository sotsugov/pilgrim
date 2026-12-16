# Pilgrim

You wake in a cell with the water rising. Somebody is watching.

Pilgrim is a choose-your-own-adventure psychological thriller. Act I follows the scenes in [data/destinations.json](data/destinations.json). In Act II, Convex asks the configured model for the next scene after each choice.

## Local setup

1. Run `bun install` to install the dependencies.
2. Run `bun run convex:dev` to set up the development deployment and generate the Convex client code. Keep the process running.
3. Check that `.env.local` contains `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` for that deployment. Keep the OpenAI key out of the browser.
4. In a second terminal, run `bun run seed:act1` to import the scenes and write the story settings. The script reads `STORY_SLUG` and `OPENAI_MODEL` from the local environment. Their defaults are `pilgrim` and `gpt-4.1-mini`.
5. Run `bun dev` and open [the game](http://localhost:3000).

## Act II

Act II is disabled by default. Set `ACT_2_DISABLED=true` in the Convex deployment environment to keep it closed. Players see a notice at the end of Act I. The game saves their place and makes no generation requests.

To enable Act II, set `OPENAI_API_KEY` in Convex and set `ACT_2_DISABLED=false`. Players can then resume from their last scene and choose again.

## Sessions

Convex stores each session, the choices made and the facts carried forward. The browser keeps the session ID. A saved Act II scene stays the same when the player returns to it.

The [Convex notes](convex/README.md) cover the import and how the game prepares the next scene.

## Writing

Follow [Writing prose in Pilgrim](AGENTS.md). Read each scene against the choices that lead to it. Write each option as a command of three to twelve words. The four memories in the opening dream can each run to 40 words.

Run `bun run check:prose` to check new lines or `bun run check:prose --all` to check whole files. Run `bun test` to check scene lengths and options. The tests also cover how Act II handles a draft that fails the prose check.

After editing Act I, run `bun run seed:act1` against the intended deployment. This updates the scenes by ID and writes the story settings again. If the description of scene 1 changes, update [its recording](public/tts/destinations/1.mp3) as well.
