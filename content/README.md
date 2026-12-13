# The writing

All the story text in the game lives in this folder, as plain text. You can read it here on GitHub, and change any of it. The game checks these files every time it is built, so a mistake in them cannot break the game: the change is refused with a message instead.

- `intro.md`: the introduction at Soissons, copied word for word from the approved script in `docs/STORY.md`. A line like `[Set out]` at the end of a page is that page's button; pages without one show "Next". Words between `*stars*` appear in italics.
- `stops/`: one file per stop. Each has the Latin name (Soissons only has its names, since the introduction tells it), the modern name, what the place was **Under Rome**, and what it is **Now**.
- `legs.md`: the one line of rumour shown for each leg of the road.
- `encounters/`: one file per person on the road. See below.
- `favours.md` and `letters.md`: the descriptions shown in the satchel.
- `memories/`: one file per memory, met on arriving at its stop, before the arrival pages. See below.
- `letters/`: one file per letter you carry for others: delivering it, and its line in the ending. See below.
- `ending.md`: your own letter at Autun, and the pieces the last pages are put together from. See below.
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
Requires bearing: grief           (the choice only appears when this is his bearing)
Sets knowledge: the old master left of his own accord   (he comes to know this by taking the choice)
Journal: The line added to the journal.

What happens. 90 words or fewer.
```

Each encounter has two to four choices. Cost, Gain and Requires are optional; Journal is not. The game checks that favours are only won where the brief allows. A Guide, for example, can only be won at Reims, the Villa or Auxerre.

## How a crossing file is laid out

```
# The crossing's name
Status: Draft

## Page 1
The scene, a page at a time. The ways through are listed under the last page.

## Way: The button label
Needs: A Guide, 4 coin            (what he must hold; each thing is shown, and spent)
Price: 1 day, 1 bread             (shown on the button; also "2 coin", "1 day saved", "a letter")
Group: A shared label             (optional: ways that are one way with different things that will do)
Deadly: unless The Bishop's Seal  (only for the deadly way)
Journal: The line added to the journal. {letter} names a letter he gave up.

What happens.
```

When a way has more paragraphs than things it needs, each thing needed gets its own paragraph, played one tap at a time, and the rest follow. Otherwise everything settles at once with the whole passage. At least one way must need nothing, so a man with nothing can always get through.

A crossing with a letter way may add `## If he gives up the Summons`, `## If he gives up the Mother's Letter` and `## If he gives up the Will`, shown after that way's passage. A crossing with a deadly way also has `## Before the deadly choice` (the question asked before it is taken), `## If not spared`, `## Epitaph` and `## If spared`.

## How a stop file is laid out

A stop is told either in arrival pages (`## Page 1`, `## Page 2`, one screen each) or in the two layers `## Under Rome` and `## Now`. A page can have an alternative for when a letter has gone: `## Page 2 (if the Will was lost at the bridge)`.

Every stop with actions has `## Asking about the road`. Its first line, `Reveals: ...`, names the way through the next crossing that it tells of. `## At the market` is shown on the market page (or, where there is no market, under the stop's actions).


## How a memory file is laid out

```
# The memory's title
Where: Troyes                     (the stop it is met at; one memory per stop)

## Page 1
## Page 2                         (the last page ends with "How do you carry this?")

## With pride
Journal: The line added to the journal.

The closing passage.

## With shame
## With grief
```

His **bearing** is the way he has carried most of his memories; a tie goes to the most recent. It colours his arrivals in the journal, opens some choices (`Requires bearing:`), and changes the ending.

## How a letter file is laid out

```
# I. The Commander's Summons      (the same title as in letters.md)
Where: Troyes                     (where it is delivered)
Addressee: Decentius, tribune of the garrison
Fates: sworn, dead                (two fates; each journey picks one in secret)

## Scene: sworn                   (what he finds, for each fate)

## Choice: sworn: The button label
Requires knowledge: saw who lives on the estate   (optional: only appears once he knows this)
Journal: The line added to the journal.
Ending: The letter's line on the ending's last pages.

What happens.

## Ending: given up at the Marne
## Ending: left at the frontier
## Ending: never delivered        (not for a letter delivered at Autun, which is always delivered there)
```

Each fate has two to five choices, and at least two of them are always open to him. Delivering a letter takes one of the stop's actions, except at Autun.

Things he can come to know: "saw who lives on the estate" (from visiting the Villa) and "the old master left of his own accord" (from Hildegund).

## How the ending is laid out

`ending.md` has `## Your own letter` and a `## Choice: ...` for each thing he can do with it. Then the pieces of the last pages: `## Opening: pride` (and shame, grief), `## Days: 17 or fewer` (18 to 22, 23 or more, with `{days}` filled in), `## Afterwards: <choice>, with <bearing>` for every pairing, and `## The last line`. The game is not built unless every pairing is there.
