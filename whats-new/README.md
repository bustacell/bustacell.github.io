# What's new: how to add an update

`/whats-new/` and its RSS feed are generated. Never edit the list in `index.html` or `feed.xml` by hand.

| Comes from | What | Who keeps it fresh |
|---|---|---|
| `data/releases.json` | toolkit releases | the release workflow, by itself |
| `whats-new/updates.json` | maps and mods, Map Atlas updates, films, discoveries | you |

## Add one

1. Put a new object into `updates` in `updates.json` (any position, the script sorts):

   ```json
   {
     "id": "film-short-name",
     "date": "2027-01-02T18:00:00Z",
     "types": ["film", "discovery"],
     "games": ["ut99"],
     "title": "The title people will see",
     "summary": "One or two plain sentences.",
     "links": [{ "label": "Watch on YouTube", "url": "https://www.youtube.com/watch?v=..." }],
     "image": "https://i.ytimg.com/vi/.../mqdefault.jpg",
     "source": "YouTube ..., public, publish date"
   }
   ```

2. Run `node scripts/build-news.mjs`, then `node scripts/test-news.mjs --online` (needs Chrome and a connection).
3. Commit `updates.json`, `index.html` and `feed.xml` together.

## Rules

- `id`: never change it after publishing. It is the address of the update (`#id`) and its identity in feed readers.
- `date`: when it became public, with time and zone. Use YouTube's publish date or the GitHub Pages deployment time.
  Not sure of the date? Leave the update out.
- `types`: `download`, `atlas`, `film`, `discovery`. The first one is the main kind.
- `games`: `unreal`, `ut99`, `ut2003`, `ut2004`, `ut3`, `ut4`.
- `links`: the first link is where the title and the feed lead. Relative addresses start from `/whats-new/`.
- `image`: optional, 16:9. Shown small; leave it out if there is no fitting one.
- `source`: required, where the date comes from. Not shown on the page, but this file is public.
- Public things only. `youtube/data/stats.json` also contains **unlisted** videos, so a film being in there proves
  nothing. `test-news.mjs --online` asks YouTube whether each film is public and whether the date is right.

The feed holds the newest 50 updates. Filters can be linked: `/whats-new/?type=film&game=ut99`
(`type` may also be `release`).

## In the release workflow

`update-releases.yml` runs `build-news.mjs` after fetching the releases and commits the page and the feed with the
cache. If an entry in `updates.json` is broken, nothing of the page changes, the release cache is still saved, and the
run is marked as failed at the end.
