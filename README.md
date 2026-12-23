# Pilgrim

You wake in a cell with the water rising. Somebody is watching.

Pilgrim is a choose-your-own-adventure psychological thriller. Act I follows the scenes in [data/destinations.json](data/destinations.json). In Act II, Convex asks the configured model for the next scene after each choice.

## Local setup

1. Run `bun install` to install the dependencies.
2. Run `bun run convex:dev` to set up a development deployment. It writes the deployment name and URL to `.env.local`. Keep the process running. To work without a Convex account, run `CONVEX_AGENT_MODE=anonymous bun run convex:dev`, which keeps the deployment on your machine.
3. In a second terminal, run `bun run seed:act1` to import the scenes and write the story settings.
4. Run `bun dev` and open [the game](http://localhost:3000).

## Where things are

- `data/destinations.json` holds the Act I scenes.
- `app/` holds the pages. The game is in `app/game`: `use-game-session.ts` starts and follows a session, `progress.tsx` draws the bar above the scene and `scene.tsx` draws the scene and its choices.
- `app/globals.css` holds the styles, the transitions and their timings.
- `convex/` holds the story engine. The [Convex notes](convex/README.md) list its files.
- `lib/prose.ts` holds the prose rules that the checks and the generator share.

## Checks

Run `bun run check` before you open a pull request. It checks types, the prose of new lines and the tests. GitHub runs the same checks and a build.

## Act II

Act II is disabled by default. Set `ACT_2_DISABLED=true` in the Convex deployment environment to keep it closed. Players see a notice at the end of Act I. The game saves their place and makes no generation requests.

To enable Act II, set `OPENAI_API_KEY` in Convex and set `ACT_2_DISABLED=false`. Keep the key out of `NEXT_PUBLIC_` variables, which reach the browser. Players can then resume from their last scene and choose again.

The model is `gpt-4.1-mini` until you choose another with `bunx convex run seed:act1 '{"model":"<name>"}'`.

## Sessions

Convex stores each session, the choices made and the facts carried forward. The browser keeps the session ID. A saved Act II scene stays the same when the player returns to it.

## Writing

Follow [Writing prose in Pilgrim](AGENTS.md). Read each scene against the choices that lead to it. Write each option as a command of three to twelve words. The four memories in the opening dream can each run to 40 words.

Run `bun run check:prose` to check new lines or `bun run check:prose --all` to check whole files. Run `bun test` to check scene lengths and options. The tests also find choices that lead nowhere, scenes that nobody can reach and traits that nobody can earn.

After editing Act I, run `bun run seed:act1` against the intended deployment. For production, deploy the functions with `bunx convex deploy`, then run `bunx convex run seed:act1 --prod`. The import updates the scenes by ID and keeps the story settings you have changed.

## Font

`app/fonts/inter-latin.woff2` is a Latin subset of [Inter 4.001](https://rsms.me/inter/), under the SIL Open Font License. To add characters, download `InterVariable.ttf` and run:

```sh
uvx --from fonttools --with brotli pyftsubset InterVariable.ttf \
  --unicodes='U+0020-017F,U+2010-2027,U+20AC,U+2212' \
  --layout-features='kern,liga,calt,ccmp,locl,mark,mkmk,tnum,case' \
  --name-IDs='*' --flavor=woff2 --output-file=app/fonts/inter-latin.woff2
```
