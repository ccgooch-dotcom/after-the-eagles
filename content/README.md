# The writing

All the story text in the game lives in this folder, as plain text. You can read it here on GitHub, and change any of it. The game checks these files every time it is built, so a mistake in them cannot break the game: the change is refused with a message instead.

- `intro.md`: the introduction at Soissons, copied word for word from the approved script in `docs/STORY.md`. A line like `[Set out]` at the end of a page is that page's button; pages without one show "Next". Words between `*stars*` appear in italics.
- `stops/`: one file per stop. Each has the Latin name (Soissons only has its names, since the introduction tells it), the modern name, what the place was **Under Rome**, and what it is **Now**.
- `legs.md`: the one line of rumour shown for each leg of the road.
- `encounters/`: one file per person on the road. See below.
- `favours.md` and `letters.md`: the descriptions shown in the satchel.
- `messages.md`: short passages used in several places, such as arriving hungry, and the wording of automatic journal lines.

A file marked `Status: Draft` has not yet been approved. Approved text is copied word for word from `docs/STORY.md`. Everything not yet approved is gathered for reading in `docs/REVIEW.md`.

How the files are laid out:

- A line starting with `#` is the place's name. A line starting with `##` starts a section.
- Leave the section names (such as `## Under Rome`) exactly as they are, because the game looks for them.
- A blank line starts a new paragraph.

## How an encounter file is laid out

```
# The person's name, as offered at the stop
Status: Draft
Where: Châlons, Troyes            (the stops where they may be met)
Hint: The one line shown with their name.

## Scene
What happens when you call on them. 90 words or fewer.

## Choice: The button label
Cost: 2 bread, 1 day              (shown on the button before choosing; can also name a favour)
Gain: The Bishop's Seal           (or amounts like 2 coin, 1 bread; not shown before choosing)
Requires: The Old Warrant         (the choice only appears with this favour)
Journal: The line added to the journal.

What happens. 90 words or fewer.
```

Each encounter has two or three choices. Cost, Gain and Requires are optional; Journal is not. The game checks that favours are only won where the brief allows. A Guide, for example, can only be won at Reims, the Villa or Auxerre.
