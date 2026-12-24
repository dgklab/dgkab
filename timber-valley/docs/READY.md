# Ready to show

Written for 2.10. What testers have said and what became of it, and what remains before TestFlight.

## What testers have said

“Answered” means that it is built and checked in the running game. Whether the answer is right, only the testers can say: none of them has been asked again yet.

| What they said | What was done | In |
|---|---|---|
| Felling sounds like something being cut; the background is noise | New felling sounds, then a slow tune instead of the noise | 0.8, 0.9 |
| A background sound like waves | It was a soft brushing in the music. Taken away | 1.53 |
| Long loading before the game starts | The world is made ready while you choose a name; the library is smaller | 1.53, 2.09 |
| Cannot get back to the main screen | A menu button in the game, with Main menu | 1.53 |
| A story about the legendary forester in the family | The legend of Ember Stillwood, in eleven parts | 1.53 |
| Name your forester | On the way in, and under Settings | 1.53 |
| The tree card is too large | One slim row; the larger card only for the first three trees, and small then too | 1.63, 1.96, 2.07 |
| Felling is too aggressive | Softer swing, less shaking, trees take their time | 1.63 |
| “Something to do” is too dominant | A small tag; tap it for more | 1.63 |
| Build by Enter or a double click | Both work | 1.63 |
| The forester should work at the bench | They walk there and work; walk away and it is finished all the same | 1.63 |
| Could not find how to build a workbench, and a sawmill | A light and “Show me” lead there; Build shows what is missing and where it comes from | 0.4.1, 1.98 |
| After twenty minutes one recognizes the pattern | “Keep a question open” is a rule; new kinds of days, neighbours, a trade, choices of way | 1.64 → 2.08 |
| Accounts, so that a world follows you | **Open.** Worlds can be saved to a file and brought in on another phone. An account needs a service and a decision (backlog 69) | – |

## Before TestFlight

### Only you can do
1. **Play it on a real iPhone**, best an older one: ten minutes of play, then feel whether it is hot. Then Menu › How it went, and send that text. Nothing about speed, heat, sound or vibration has been tried on a real phone.
2. **Find out whether the name Kinwood is free**, in the App Store and as a trademark. It has not been checked by anybody who can say for certain.
3. **An Apple developer account** (it costs a yearly fee) and **a Mac with Xcode**.
4. **A privacy page** with an address of its own, and the answers to Apple’s questions about privacy. The game itself is easy to describe: it collects nothing, and worlds stay on the device.
5. **Let five people play for two days** with docs/playtest. That answers the question none of the checks can: do they come back?

### I can build, once there is a Mac to try it on
6. **The shell for iOS**: a small app around these same files. It has to
   - serve the files itself, since the game is made of modules, which a web view does not load from plain files;
   - answer `messageHandlers.haptic` (the game already calls it, with `light`, `medium`, `heavy` and `success`);
   - open the share sheet for postcards, copies of worlds and “How it went”: a page in a web view cannot download;
   - keep the worlds safe. Worlds begun on the web do not follow by themselves: “Save a copy” and “Import saved world” is the way over.
7. **Sizes of the icon and the launch picture.** The icon exists in 512 pixels; the App Store wants 1024.
8. **Pictures and a text for the App Store.**

### Good to know
- On the web, Safari can clear the worlds of a page that has not been opened for some time, unless the game is on the Home Screen. Ask testers to put it there (the game says how), or to save a copy.
- What Apple asks for changes. Check points 3, 4 and 7 with Apple before relying on them.
