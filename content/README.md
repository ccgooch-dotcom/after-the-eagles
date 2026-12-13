# The writing

All the story text in the game lives in this folder, as plain text. You can read it here on GitHub, and change any of it. The game checks these files every time it is built, so a mistake in them cannot break the game: the change is refused with a message instead.

- `intro.md`: the introduction at Soissons, copied word for word from the approved script in `docs/STORY.md`. A line like `[Set out]` at the end of a page is that page's button; pages without one show "Next". Words between `*stars*` appear in italics.
- `stops/`: one file per stop. Each has the Latin name (Soissons only has its names, since the introduction tells it), the modern name, what the place was **Under Rome**, and what it is **Now**.
- `legs.md`: the one line of rumour shown for each leg of the road.
- `messages.md`: short passages used in several places, such as arriving hungry.

How the files are laid out:

- A line starting with `#` is the place's name. A line starting with `##` starts a section.
- Leave the section names (such as `## Under Rome`) exactly as they are, because the game looks for them.
- A blank line starts a new paragraph.
