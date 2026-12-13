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

## How a crossing file is laid out

```
# The crossing's name
Status: Draft
Warning: Heard when asking about the road at the stop just before it (optional).

## Scene
What he sees as he comes to it. 90 words or fewer.

## Way: The button label
Needs: A Guide, 4 coin            (what he must hold; each thing is shown and spent in turn)
Price: 1 day, 1 bread             (shown on the button; also "2 coin", "1 day saved", "a letter")
Learn: What asking about the road tells him about this way.
Group: A shared label             (optional: ways that are one way with different things that will do)
Deadly: unless The Bishop's Seal  (only for the deadly way)
Journal: The line added to the journal. {letter} names a letter he gave up.

One paragraph for each thing in Needs, in the same order, played one tap at a time.

Then what happens.
```

A way that needs nothing has no Learn line: it is always shown. At least one way must need nothing, so a man with nothing can always get through. A crossing with a deadly way also has `## Before the deadly choice` (the question asked before it is taken), `## If spared` (what happens instead when he holds the favour that saves him) and `## Epitaph`.
