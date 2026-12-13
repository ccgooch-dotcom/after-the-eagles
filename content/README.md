# The writing

All the story text in the game lives in this folder, as plain text. You can read it here on GitHub, and change any of it. The game checks these files every time it is built, so a mistake in them cannot break the game: the change is refused with a message instead.

- `intro.md`: the introduction at Soissons, copied word for word from the approved script in `docs/STORY.md`. A line like `[Set out]` at the end of a page is that page's button; pages without one show "Next". Words between `*stars*` appear in italics.
- `stops/`: one file per stop. Each has the Latin name (Soissons only has its names, since the introduction tells it), the modern name, what the place was **Under Rome**, and what it is **Now**.
- `legs.md`: the one line of rumour shown for each leg of the road.
- `encounters/`: one file per person on the road. See below.
- `favours.md` and `letters.md`: the descriptions shown in the satchel.
- `memories/`: one file per memory, met on arriving at its stop, before the arrival pages (or after them, at Troyes). See below.
- `letters/`: one file per letter you carry for others: delivering it, and its line in the ending. See below.
- `ending.md`: the emptied satchel and your own letter at Autun, and the pieces the last pages are put together from. See below.
- `messages.md`: short passages used in several places, such as arriving hungry, and the wording of automatic journal lines.

A file marked `Status: Draft` has not yet been approved. Approved text is copied word for word from `docs/STORY.md`. A draft with the line `Source: docs/STORY.md` is also copied word for word from the script, and only waits for your read-through. My own drafts (journal lines, satchel descriptions, button labels) are gathered for reading in `docs/REVIEW.md`.

Each stop has three people. Reims offers all three; elsewhere each journey offers two of the three.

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


## Lines shown only sometimes

A paragraph that starts with a condition in square brackets is shown only when it holds:

```
[if his bearing is grief] This paragraph is shown only when his bearing is grief.
[if he knows: has news of his son] Shown only once he knows this.
[if he does not know: saw who lives on the estate] Shown only when he does not.
[if he holds the Old Warrant] Shown only when he holds that favour ("does not hold" also works).
[if the guide is Maro] Shown only when Maro is his guide (or Cotta, or Silvanus).
```

## How a memory file is laid out

```
# The memory's title
Where: Troyes                     (the stop it is met at; one memory per stop)
When: after the arrival pages     (optional; otherwise it comes before them)

## Page 1
## Page 2                         (the last page ends with "How do you carry this?")

## With pride
Journal: The line added to the journal.

The closing passage.

## With shame
## With grief
```

His **bearing** is the way he has carried most of his memories; a tie goes to the most recent. With no memory carried yet, he counts as grieving. It colours his arrivals in the journal, opens some choices (`Requires bearing:`), and changes the last pages.

## How a letter file is laid out

```
# I. The Commander's Summons      (the same title as in letters.md)
Where: Troyes                     (where it is delivered)
Addressee: the tribune Decentius
Fates: changed his banner, dead   (two fates; each journey picks one in secret)

## changed his banner: Page 1     (what he finds, a page at a time, for each fate)
## changed his banner: Page 2

## Choice: changed his banner: The button label
Letter: delivered                 (or withheld, or destroyed: picks its line on the last pages)
Requires knowledge: saw who lives on the estate   (optional: only appears once he knows this)
Gain: 2 coin                      (optional)
Journal: The line added to the journal.

What happens.
```

The will also has `## If the Will was lost or left in bond`, shown when the satchel is emptied at Autun without it. Delivering a letter takes one of the stop's actions, except at Autun.

Things he can come to know: "saw who lives on the estate" (from visiting the Villa), "the old master left of his own accord" (from Hildegund) and "has news of his son" (from Gaudentius at Troyes).

## How the ending is laid out

`ending.md` has `## The emptied satchel: Page 1` (and 2, 3), where he finds the fourth letter, for the Senate at Rome. Then `## His own letter` and a `## Choice: ...` for each thing he can do with it. Then the pieces of the last pages, one page each, in this order:

1. `## The road: 17 days or fewer` (and `18 to 22 days`, `23 days or more`)
2. One line per letter: `## The summons: delivered`, and so on for `withheld`, `destroyed`, `lost at the Marne` and `left in bond`. A letter never delivered uses its `withheld` line.
3. `## How he carries it: pride` (and shame, grief)
4. `## The road to Rome`

The game is not built unless every line it could need is there.
