# Welcome to [Astro](https://astro.build)

## Memeageddon

The manual tournament is available at `/memes/memeageddon`, linked from the meme gallery.

- Add qualified images to `src/assets/memeageddon/<season>/`, for example `23-24/Sam__red-card.jpeg`. The prefix before `__` is the credited creator, not necessarily the person depicted.
- Supported formats: JPG, JPEG, PNG, GIF and WebP. Season folders use `YY-YY`; rebuild the static site after adding images or seasons.
- Select a season before generating the draw. At least two creators are required. The draw favors creator diversity, never assigns an owner more than half of an opening group, and leaves out surplus entries when necessary. Smaller groups and knockout byes handle uneven pools.
- Use Vote totals to enter votes, or Pick winner to click a meme and then confirm and end the match. Selection does not create vote totals; the selected meme and mode survive refresh. A separate zoom button enlarges images without selecting them.
- Tied vote leaders enter a separate revote; only those memes are eligible. Resolve the revote in the room, then select and confirm its winner. Original vote totals remain unchanged.
- A third-place playoff precedes the final where needed. Creator names appear with the bronze result, then the runner-up and champion podium reveals. Two-entry tournaments have no bronze position.
- Champion and podium reveals include fireworks and confetti. Effects are disabled when the browser requests reduced motion.
- Progress is saved in this browser, including draws, votes and revotes. Export/import JSON backups to transfer progress. No shared voting service or cross-device synchronization is provided.
- Creator anonymity is presentational only: filenames and bundled metadata can be inspected. Existing text within meme images is not redacted.

Run engine regressions with Node.js 22.6 or newer:

```sh
node --experimental-strip-types --test src/components/memeageddon/tournament.test.mjs
```

If installing dependencies reports the existing optional React peer conflicts, use `npm ci --legacy-peer-deps`.

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/withastro/astro/tree/latest/examples/basics)
[![Open with CodeSandbox](https://assets.codesandbox.io/github/button-edit-lime.svg)](https://codesandbox.io/s/github/withastro/astro/tree/latest/examples/basics)

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

![basics](https://user-images.githubusercontent.com/4677417/186188965-73453154-fdec-4d6b-9c34-cb35c248ae5b.png)

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```
/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   └── Card.astro
│   ├── layouts/
│   │   └── Layout.astro
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                | Action                                             |
| :--------------------- | :------------------------------------------------- |
| `npm install`          | Installs dependencies                              |
| `npm run dev`          | Starts local dev server at `localhost:3000`        |
| `npm run build`        | Build your production site to `./dist/`            |
| `npm run preview`      | Preview your build locally, before deploying       |
| `npm run astro ...`    | Run CLI commands like `astro add`, `astro preview` |
| `npm run astro --help` | Get help using the Astro CLI                       |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
