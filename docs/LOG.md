# Build log

A short, plain-language record of what was built and what was decided.

## Milestone 0: The road exists (December 2026)

**Built**

- The project itself: a small web game that can be added to an Android home screen.
- A title screen in the parchment style. The paper grain, the road picture with its watercolour washes, and the wobbly ink lines are all drawn in code, with no image files.
- The typeface is EB Garamond. It is free under the SIL Open Font Licence and is stored inside the game, so it works without a signal.
- An app icon: a terracotta wax seal marked Æ.
- The game installs to the home screen, opens full-screen in portrait, and keeps all its files on the phone so it works in airplane mode.
- Automatic checking and publishing. Every proposed change is built and tested by GitHub. When a change is merged into `main`, GitHub publishes it to https://ccgooch-dotcom.github.io/after-the-eagles/ with no manual steps.

**Decided**

- New Journey shows a short "the road is not yet open" page for now. The journey itself is Milestone 1.
- The title screen has no Continue button yet, because there is nothing to save until Milestone 1. Continue arrives with saving.
- Settings (text size, sound) is left off the title screen for now. The text-size setting is planned for Milestone 5, and there is no sound in the first version. The button can come back when there is something behind it.
- Some of the build tools report moderate security warnings. They only run while the game is being built, and none of their code ends up in the game on the phone.

### Change after review

- At the owner's request, New Journey is now a round terracotta wax seal with the words pressed into it, matching the app icon. It presses down slightly when tapped.

## Milestone 1: Walk the road (December 2026)

**Built**

- **The map:** the road from Soissons to Autun with its one fork at Reims, drawn in ink and watercolour washes in code. Rivers are marked with their Latin names. The two crossings are marked with red crosses; they come into play in Milestone 3.
- **Choosing a leg:** tap a glowing stop on the map, or one of the buttons under it. The leg's cost in bread and days and one line of rumour appear before you commit, with Set out and Back. If you don't have enough bread, a warning says what hunger will cost.
- **Walking:** the road line draws itself, then you arrive at the next stop.
- **Every stop:** an arrival page showing what the place was "Under Rome" and what it is "Now", with the Latin name and the modern name.
- **Hunger,** as in the brief. If a leg costs more bread than you have, you still go, eat what you have, lose 2 extra days, and have one action at that stop instead of two (the actions themselves arrive in Milestone 2).
- **Automatic saving** after every tap. Closing the game at any moment and reopening it returns to the same screen with the same numbers.
- **Continue** on the title page, which appears once a journey exists. The small Æ seal at the top right of the game screens returns to the title page.
- **New Journey** asks before replacing a journey in progress.
- **The writing** now lives in plain text files in `content/`, separate from the code. The game checks them every time it is built. A mistake there (a missing section, a mistyped heading, an over-long passage) stops the publish with a clear message instead of breaking the game.

**Decided**

- Reopening the game goes straight back to the screen you were on, as the brief says, rather than stopping at the title page first.
- When you arrive hungry, you eat whatever bread you had left, so bread goes to 0.
- Until markets arrive in Milestone 2, there is no way to get more bread, so every journey arrives hungry for the last two or three legs.
- Found while testing: the back way needs 9 bread in total, one more than he can carry, so it always needs one purchase on the way. This seems right (the back way is meant to cost more food) and will matter once markets exist.
- At Autun the hunger note is not shown, since the journey is over.
- The prologue (Milestone 4) will replace the Soissons page; for now Soissons has a short arrival page.

## The introduction (December 2026)

**Built**

- The owner's approved story script is saved as `docs/STORY.md`, the source for all approved writing.
- The six-page introduction at Soissons is in the game, copied word for word into `content/intro.md`. An automated check makes sure the game's copy and the script stay identical.
- New Journey now opens the introduction. Each page has Next (and Back from page 2), and the last page's [Set out] goes to the map. Your page is saved, like everything else.
- *Remembered speech* shows in italics.

**Decided**

- This is the prologue from Milestone 4, brought forward because the owner supplied the approved text. It replaces the placeholder Soissons page from Milestone 1, which has been removed.
- When pasted, the script lost its italics. "You carry letters for a dead man." on page 3 is set in italics, as the only remembered speech. Confirmed by the owner.
- Pages without a [button] in the script use "Next". Confirmed by the owner.
- From the map at Soissons, the button under the roads reads "Back to the introduction" and returns to its last page.

### Change after review

- At the owner's request, the main buttons (Next, Set out, Look at the map, Begin again, New Journey at the end) now have the wax-seal look: terracotta wax with grain, an uneven pressed edge, the ring left by a stamp, and stamped capitals. Quieter buttons (Back, Keep my journey, the road choices) stay parchment, so the main choice stands out.

## Milestone 2: People on the road (December 2026)

**Built**

- **Two actions at every stop.** After the arrival page, "Look around" shows what you can do: call on one of two people, or visit the market. Two red pips show the actions left: one if you arrived hungry. Once they are used, nothing more can be done there.
- **Eight encounters,** each with two or three choices. The cost of each choice (bread, coin or days) is shown on its button before you take it. A choice you can't afford is greyed out and says what it needs. One choice, showing your warrant to the veteran at Troyes, appears only while you hold the Old Warrant.
- **Who you meet** is drawn when you arrive. No one is offered twice in one journey, and the draw always leaves enough people for every stop still ahead, whichever road you take. Reims always offers the almoner (the Bishop's Seal) and the farmer (a Guide, or two coins), as the brief requires.
- **Markets** at Reims, Châlons and Troyes (1 coin a loaf) and Auxerre (2 coins). There is no market at the Villa. Buying is one action, as many loaves as you can pay for and carry.
- **Favours:** you start with the Old Warrant and can hold four. Winning a fifth asks which to let go (it can be the new one). The Old Warrant can't be let go.
- **The satchel,** opened with the bag button at the top of the map and stop screens. It shows day, bread, coin, favours with what each is, and the letters.
- **The journal,** opened from the satchel. Every choice adds a line: arriving, buying, each encounter choice, and letting a favour go. The newest is at the bottom.
- **`docs/REVIEW.md`** gathers all the writing not yet approved, for the owner to read in one place.

**Decided**

- All the new writing is a first draft, marked `Status: Draft`, until the owner approves it.
- The cost of a choice is shown before it is taken. What it gains is not, so it can be a small surprise.
- Calling on someone is committed once you open the scene. The action is used when you make a choice, and every encounter has a choice that costs nothing.
- Each favour can be held only once. A choice that would give a favour you already hold gives nothing extra.
- The market can be used once per stop.
- The brief allows a Guide only at Reims, the Villa or Auxerre. The Frankish household can be met near Châlons as well as at the Villa, so its draft choice of "his son teaches you the hill paths" became "spend a day teaching his children their letters".
- With eight people and eight places to meet them on each road, almost everyone appears on every journey for now. Variety in who you meet comes with the remaining encounters in Milestone 5.
- Saves from the previous version are carried over: the journey continues with the Old Warrant and an empty journal.

## Milestone 3: Crossings (December 2026)

**Built**

- **Asking about the road.** A new action at every stop. It tells you of one way past the next crossing and what that way needs: the Marne picket from Reims, the Burgundian march from every stop after it. You can ask once at each stop. At Reims, asking also gives a warning about showing your warrant at the bridge.
- **Both crossings, with every way through from the brief.** On leaving Reims (by either road) you come to the Marne picket. On leaving Auxerre you come to the Burgundian march. The crossing shows the scene, then the ways you know of, what each needs and what it costs. Ways you can't take are greyed out and say what is missing.
- **The resolution.** Choosing a way plays it out one piece at a time. Each thing it needs settles into a slot with its own short paragraph, then a last paragraph says what happens and what it cost. Then you walk on to the next stop.
- **The deadly choice.** "Demand passage in the name of Rome" at the Marne. It is warned about by asking at Reims, by the hanged courier in the crossing's own scene, and by a last question before you can take it. Without the Bishop's Seal, Paulinus is hanged. With it, the captain burns the warrant and lets him pass.
- **The epitaph,** and two buttons under it: **Return to the last milestone** (back to the moment you arrived at Reims, with everything you held then) and **Begin a new journey**.
- **Letters can be given up** at a crossing, to the search at the Marne or as a bond at the march. The satchel shows a letter that is gone, and where you gave it up.
- **The map** says when a road passes a crossing. The journal records what you asked and how you got through.

**Decided**

- At a crossing you see the ways you have heard of by asking, plus any way whose needs you already hold. The ways open to a man with nothing, and the deadly way, are always shown. Chosen by the owner.
- A way through needs what it says (a favour held, or coin in hand); a price is taken as far as it can be, never below nothing, and you still pass, as the brief says.
- Favours used at a crossing are spent. The Old Warrant is only shown, never spent, except at the Marne bridge, where the captain burns it.
- The brief's "or" choices became separate ways: "Submit to the search" and "Go the long way round" at the Marne, "Wait at the barrier" and "Leave a letter as bond" at the march.
- "A private traveller, vouched for" shows as one way. It uses whichever of the Token, a Debt Owed or a Soldier's Word you hold, and each has its own short text.
- Only the three letters you carry for others can be given up. Your own letter to Severus stays with you for the end of the road.
- Asking reveals the ways in the order they are written, skipping any you can already see. Once you have heard of every way, there is nothing more to ask, except at Reims, where the warning can always be heard.
- Holding the Bishop's Seal does not spend it when the captain spares you, because the brief says only that the warrant is burned.
- The crossing comes before the road. Choosing "Back to the map" at a crossing is allowed until you pick a way; after that you are committed.
- Saves from Milestone 2 carry over with all three letters, nothing asked yet, and the moment they were saved as their last milestone.
- The brief says asking also tells of "any hazard on the next leg". There are no hazards on the legs yet apart from the crossings, so for now asking is about the crossing alone.

### Script update: Reims, the Marne, Châlons and the Villa

The owner sent the next part of the story script. It is saved as `docs/STORY.md`. The parts for the milestones built so far are now in the game, copied word for word. An automated check makes sure every approved paragraph in the game appears in the script exactly. The memories wait for Milestone 4.

**Changed**

- **Arrival pages.** Reims, Châlons and the Villa are now told in the script's two arrival pages, one screen each, with Next and Back. At the Villa, the second page reads differently if the Will was given up at the bridge. Troyes, Auxerre and Autun keep their draft "Under Rome / Now" text until the script reaches them.
- **The people** of Reims (Castor, Cotta, Florentius), Châlons (Sabinus, Ursus) and the Villa (Hildegund, Vitalis) are the script's. The draft farmer at the milestone is gone. The draft deserter and the girl at the well now appear only at Troyes and Auxerre.
- **Asking about the road** now plays each stop's own scene and tells of that stop's way through: the bishop's seal at Reims, papers at Châlons, the hill path at the Villa. Troyes and Auxerre have draft scenes, telling of the vouched traveller and the imperial courier.
- **Markets** have their line from the script. At the Villa, "There is no market here" shows under the stop's actions.
- **The Marne picket** is the script's: two pages of scene, then the ways through under the script's names. Giving up a letter adds a passage for that letter. The deadly choice asks "Are you certain?" first, and the epitaph is the script's.

**Decided**

- If the Bishop's Seal saves him at the Marne, both the Seal and the warrant are lost, as the script's notes say. This replaces the earlier reading of the brief, where only the warrant was lost.
- Reims now offers all three of its people, still with two actions. With only two offered, Reims could not always offer the Bishop's Seal, a Guide and a way to earn coin, as the brief requires. Elsewhere two people are still offered.
- Encounters can have up to four choices, since Castor has four.
- The two choices that depend on Paulinus's bearing (asking Cotta about his ferry, taking charge of the culvert repair) stay hidden until bearing exists in Milestone 4.
- Hildegund's "Ask how they came by the house" will open an extra choice at Autun in Milestone 4. The journal already records that it was asked, so nothing more is needed now. The same goes for "saw who lives on the estate", which follows from having visited the Villa.
- Asking is now once per stop, and always tells of that stop's own way. If you already knew of it, you hear it again.
- The asking passage at Châlons is 93 words, a little over the 90-word page guideline. It is approved text, so the limit for these passages is now 100 words.
- The script gives no journal lines, and no labels for the two buttons under "Are you certain?". Drafts for these are in `docs/REVIEW.md`.
- Châlons is now called Durocatalaunum, as in the script (it was Catalaunum).

## Milestone 4: The satchel and the past

**New**

- **Memories.** At Reims, Châlons, the Villa, Troyes and Auxerre a memory comes first, before the arrival pages: two pages, then "How do you carry this?" with three answers (with pride, with shame, with grief), each with its own closing passage. Reims, Châlons and the Villa use the script's memories, word for word. Flavia at Troyes and the news from Italy at Auxerre are drafts.
- **Bearing.** The way he carries most of his memories is his bearing. It colours how arrivals are written in the journal, opens the two choices that waited for it (Cotta's ferry with grief, the culvert repair with pride), and changes the ending.
- **The letters have fates.** Each journey secretly picks one of two fates for each letter. At Troyes the tribune has either sworn to the Franks or died; at Auxerre the student is alive or dead; at Autun the nephew is a clerk at court or a monk. Delivering a letter is one of the stop's actions, with two to five choices: deliver it, keep it back, or burn it.
- **Knowledge.** Having visited the Villa, and having asked the family there how they came by the house, open extra choices when handing over the will.
- **Autun.** Autun is now told in two pages. Then the will (if he still has it), then his own letter to his son (send it north, keep it, or burn it), then three pages of ending put together from the journey: how he arrived (by bearing) and how long it took, what became of each letter, and afterwards.
- **The satchel** shows what became of each letter.

**Decided**

- A letter he keeps back at its addressee's door counts as settled: it stays in the satchel, but can no longer be given up at a crossing.
- The will is always taken to the nephew at Autun if he still has it, so it has no "never delivered" ending.
- Someone who reached Autun without carrying any memory one way or another would end in grief. In practice every journey meets at least one memory.
- The draft names: the student at Auxerre is Lucius; the nephew is Aurelius Probus (Brother Probus at the monastery).
- The memory at Châlons has a 97-word page, so memory pages may be up to 100 words, as with the asking passages.
- The old "The road so far" passage at Autun is gone; the ending replaces it.
- Saves from Milestone 3 carry over: the letters get their fates from the journey's seed, no memories are met yet, and a journey that has passed the Villa remembers seeing it. If a memory is waiting at the stop he was saved at, it plays when he returns.
- All of the new text that is not in the script is gathered in `docs/REVIEW.md`, Parts 1 to 4.

## The full script for Part One

The complete script in `docs/STORY.md` is now in the game, word for word. It replaces my drafts for the memories at Troyes and Auxerre, the letters, the Burgundian march, Autun, the last pages, the people at Troyes and Auxerre, and the rumours. Everything from Auxerre onward, and the four new people, is marked Draft until you have read it through.

**New**

- **Four new people:** Nonna at Châlons, Odo at the Villa, Sedatus at Troyes and Paterna at Auxerre. Every stop now has three people. Reims offers all three; elsewhere each journey offers two.
- **Cotta's parting.** If Cotta was hired but another way was used at the Marne, he turns back at the bridge, the Guide is lost, and his parting text is shown.
- **The Troyes memory (Flavia)** now comes after the arrival pages, when you look around, as in the script.
- **Letter scenes are in pages**, with Next and Back, and the choices under the last page.
- **The fourth letter.** At Autun he empties the satchel and finds a packet for the Senate at Rome. From then on it shows in the satchel.
- **The last pages** are four: the road, the letters, how he carries it, and the road to Rome (which changes if he still holds the Old Warrant).
- **Gaudentius's news.** Asking after Severus at Troyes lets him "Add a line, and send it" to his own letter at Autun.
- **The journal** now reads like a register: "Day 3. The Marne." in small capitals, then the line.

**Decided**

- Way passages may be up to 110 words, because the warrant-and-ring way at the march is 104 words.
- Asking someone to vouch for you at the march spends the first favour he holds, in this order: the Burgundian Token, a Debt Owed, a Soldier's Word.
- A letter he never delivered uses its "withheld" line on the last pages.
- What he does with his own letter no longer changes the last pages, as in the script.
- Arrival lines in the journal are still coloured by his bearing.
- Messages and rumour lines are marked Draft, because they come after Auxerre in the script.
- A save made before this update keeps working, but a stop may show fewer people if one of the old people (now replaced) was chosen for it.
- `docs/REVIEW.md` now holds only my own words: the journal lines, the satchel descriptions, short messages and button labels. It points to the parts of the script awaiting your read-through instead of repeating them.

## Milestone 5: A finished journey (first part)

**New**

- **Text size.** The title page has a Settings page with four text sizes: Smaller, Usual, Larger and Largest. The choice is kept on the phone, apart from the journey, so a new journey keeps it. The bar along the top and the wax buttons grow only a little past the usual size, so they always fit.
- **Two journeys in a row differ.** The game remembers the journey before. At least one letter always has a different fate, and at each stop where two of three people are offered, someone not offered last time comes first.
- **The map.** While he walks a leg, his marker now moves along the road as it is drawn.
- **Balance checks.** A simulated player now plays thousands of journeys by the real rules each time the game is built: a careful one (delivers every letter, buys bread before he needs it, never gives up a letter) and a careless one (every choice at random).

**What the balance checks found** (no numbers needed changing)

- A careful player arrives with all three letters delivered every time. The fastest journey is 13 days: the 14 days of road, less the day saved at the march with the warrant and the steward's ring.
- A careless player delivers all three letters about 1 time in 100, and loses at least one letter at a crossing 4 times in 5.
- Careful journeys mostly take 14 to 18 days. About a quarter of them still arrive hungry somewhere, so bread stays a real concern without being a constant one. Most end with little or no coin and bread left.
- Careless journeys take from 13 to 30 days, so all three day-bands of the ending are reached.
- A journey is about 4,000 words of reading and about 60 taps: roughly 25 to 30 minutes, inside the brief's 20 to 40.

**Decided**

- The Settings page has no sound setting yet, since sound is on the brief's "later" list.
- The careful and careless players are part of the automatic checks, so a later change to the numbers that broke these promises would be caught.
