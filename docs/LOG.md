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
