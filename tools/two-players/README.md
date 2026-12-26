# Two players

Playing together on one machine, without All the Spaces' dev stack: `host.js` stands in for the app
around one player's game, and the windows open in the same browser share a room, as the app's
realtime room does.

    pnpm dev
    http://127.0.0.1:5189/tools/two-players/?name=Robin
    http://127.0.0.1:5189/tools/two-players/?name=Sam        (a second window, same browser)

- **The room** is a `BroadcastChannel` between the windows:
  - who's here, and who hosts: whoever came first, and the next when they leave;
  - the shared values, which a newcomer gets on arrival (when two windows set one at once, the later stands in both, as the app's room orders them);
  - the messages.
- **Joining** works as with the app: the game starts as if alone, and who's here and the room's values arrive a moment later.
- **Saves:**
  - Each player's own save is kept in memory, one per window. A window opened again starts with a fresh save, like a new player.
  - The group's save (the `shared` scope: the island's records, the week's order) is the browser's (IndexedDB), so every window sees the same and it lasts. A save made on a stale read is refused, as the app's server does, so `update` retries; each check and write is one transaction, so two windows saving at once can't both win. `?group=` names the group (`island` by default); a new name starts afresh.
- **Leaving:** closing a window leaves the room. From the console, `__host.leave()` leaves without closing the window.
- **Options:** `?id=`, `?name=`, `?color=`, `?tier=low|mid|high`, `?locale=en-GB`, `?group=`, and `?src=` for the game (`/` by default). To start someone in another boat: `&src=/%3Fboat%3Dconsole`.
- **What it doesn't stand in for:** voice, connectors, the app's menu and toasts (they go to the console), the app's limits on shared values, and its frame being on another origin.

Run through, headless: `node tools/two-players/away.mjs` (the away boats by the bay), `far.mjs` (far out) and `boats.mjs` (each in a different boat: her copy and stand-in, the dock's spare berths, riding along and at someone else's helm, a crew's jobs, specks past the fog), each two real games, some minutes on the CPU. `boats.mjs` takes `[dir] [port] [tier]`; from a worktree, set `ALL_THE_SPACES` to that checkout.

For the real thing, see All the Spaces' `docs/development.md`.

`hard.mjs [dir] [port] [boat] [owner's fps] [guest's fps]` (`HARD_FROM=gale`, `HARD_UNTIL=calm`, `HARD_ONLY=turning`, `HARD_DRY=1`, as a run's cut at 25 minutes), `heel-fps.mjs`, `seen.mjs [dir] [port] <part>`, `gap.mjs [dir] [port] [boat]`, `mem.mjs [dir] [port] [boat] [minutes] [every]` and `heel.mjs`: `docs/m16/together.md` says what each checks. `mem.mjs`'s `MEM_DRAW=0`, `MEM_VIEW`, `MEM_FPS` and `MEM_SNAP` (heap snapshots for `tools/heap/grow.mjs`) tell a climb by frames from one by the clock: `docs/long-session-memory.md`. `lib.mjs` is what they share. The fps asked for is only a ceiling: three runs at once here gets about 2.

`aboard.mjs [dir] [port] [boat] [owner's fps] [guest's fps] [guest's own boat]`: a guest on the owner's real boat, every area she has (`areas.mjs`), under way, walking, climbing, stepping ashore, what's fitted, her spread, her chair. A run's frames a second are printed: the fps asked for is only a ceiling on a CPU.

`resume.mjs [dir] [port] [boats] [scenarios]` (alone: berth, anchor, aboard, long, hurricane, hurberth, gale, takeout, buy, v1, natural, fresh), `resume-together.mjs [dir] [port] [boats] [scenarios]` (dock, far, away, guest, vanish, clocks, host), `resume-load.mjs [url] [rounds] [boats]`: picking up where you left off by real loads of the page, in each boat, its saved times faked between visits. `away.mjs` and `far.mjs` take a boat as their third argument (the lobster boat otherwise).

(M17) `together.mjs [dir] [port] <part>`: what M16 left for guests aboard, part by part: `seat` (a guest on a kayak's tank well looks about), `yard` (the yard's second cradle), `tray` (Marta's shell tray from the group's save), `hold` (a fish too big for a guest's hold in hers), `berths` (a kayak on the sand, the stem's spares and leaving round the head), `pearl` (her berth with someone else's boat in it), `specks` (a sportfisher with no tower past the fog), `horn` (from the boat it's sounded on), `ladder` (the console's ladder on her copy, and boarding by it from the water), `chair` (by the seat, not by nearness), `slow` (a slow game's boat kept with the water). `docs/m17/together.md` has what each found.

(M17, stream 7) `life.mjs [dir] [port]`: the life lists and the slams with two players: Robin's super grand slam, Sam's billfish grand slam riding along on her sportfisher (his, a yellowfin in her hold), the records board's line on both games from the group's records, each told of the other's slam, what's sent measured, and Ann joining later reading the same line. `docs/m17/life-list.md` has what it found.

(M17) `flats.mjs [out] [port] [part]`: the flats together, Robin and Sam wading the west's flats with their glasses on: `spook` (Robin's cast on a school's heads; on Sam's game it bolts and stays gone, every one of his frames, till its quiet's over), `hook` (Sam's cast, one of a school eats it, F; on Robin's game it bolts, Sam's seen on his line, the school one fewer), `spot` (Robin looks at a school a second; Sam, on its far side, hears it called by the clock from where he is and sees it better), `late` (Ann joins and has the flat as it stands), or `all`. `docs/m17/flats-together.md` has what it found.

(M19) `fly.mjs [out] [port] [part]`: the fly rod with two players (`loop`, a loop seen by the other player; `spook`, a school spooked by false casts bolting on both games): `docs/m19/fly.md`. `stalls.mjs [out] [port]`: the stalls with two players (the same challenges of Pearl's on both games, a catch doing one, her panel paying it, Joe's bait and ice by day and his night box by night, Marta's with none of it): `docs/m19/stalls.md`.

(M19) `records.mjs [out] [port]`: the line-class records with two players (fish landed through the game's own landing: each one's record on their own card and in their own log, the island's best for its class on both boards, one key for it, the Log tab): `docs/m19/records.md`.

(M20) `kit.mjs [out] [port] [tier]`: the blue-water gun's floats and the landing net on another player's copy (`docs/m20/kit.md`). `crew.mjs`' `mate` part: her mate backing her down on a guest's fish in her chair. `sweep.mjs [out] [port] [jobs: all | names or milestones] [at once: 2]`: the full sweep, every job M17, M19 and M20 added, one log each and `sweep.md` with each failure (`docs/m20/checks.md`).

(M21) `crew.mjs`' `mate` part also checks her mate drawn on both games, by her pose's `Mt`: in her cockpit once she's out, at her helm while he backs her down, in her cockpit again; and her owner at her helm on the guest's game, her hands reached to her wheel's rim (`docs/m21/deckhand.md`).

(M21) `gear.mjs [out] [port] [tier]`: the rod, reel and line in a player's hands drawn as themselves on the other's game (her surf rod with the conventional on top, its line moss green), her spread's rods in her holders as hers (stand-up rods and wide 80s, the lines smoke blue), and an older game's drawn as before: `docs/m21/gear.md`. In the sweep as `gear-low`, `gear-mid`, `gear-high`.

(M22) `crew.mjs`' `orders` part: her hired deckhand told to fetch in a buoy and then to take her offshore, a guest aboard: seen on his game at her rail with the hook and at her wheel, what he's been told on his HUD, O refused him, and his taking her helm ending it.

(M22) `legends.mjs [out] [port] [tier]`: one player lands a legend: the other's told of it by name and sees it on their line, and each one's hunt is their own (`docs/m22/legends.md`).
