# The Home button

**Goal:** pressing the remote's Home button opens Calm TV instead of Samsung's Smart Hub.

**Status:** a watcher is ready to try on the TV (see "The watcher"). Today, Calm TV is an ordinary app: Home opens Smart Hub, from which Calm TV is
one click away. This page records what is known and the plan, so anyone can follow or help.

## Why it is hard

The Home key never reaches web apps: Tizen keeps it for the system, and `tizen.tvinputdevice` cannot register it.
Which app is "home" is a system setting that Samsung does not expose to third-party apps.

## What other projects do

| Approach                         | How                                                                                                                          | Limits                                                                                                   |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Change the system's home app** | Projects such as Fresh Home point the system's home app setting (reported as the `db/appfw/home_appid` key) to their own app | Needs shell rights that recent firmware (2024 and later) no longer grants; may be reset by updates       |
| **Start at power-on**            | A similar setting (reported as `db/appfw/startup_appid`) opens an app when the TV turns on                                   | Doesn't cover the Home button                                                                            |
| **Watcher**                      | A background service notices when Smart Hub comes to the front and brings the launcher back                                  | Web apps can't run in the background; needs a native or .NET service app, and shows a flash of Smart Hub |

Calm TV will **not** use firmware exploits or "rooting": they void guarantees, can break the TV, and are not
something a public project should ask people to run.

## Plan

Each step only starts once the previous one is proven on a real TV.

1. **Know the TV.** Tizen version and firmware (shown in Calm TV's _About & diagnostics_), and what the developer
   shell (`sdb shell`) allows on that firmware: run `pnpm tv:probe`. It only reads, and writes a report to
   `apps/tv/release/` with a verdict. If it can read the Home setting, that report is also the backup of step 2.
2. **Back up.** Read and save the current value of any setting before touching it.
3. **Prove the way back.** Restore the saved value and check that Smart Hub behaves exactly as before.
4. **Redirect.** Only then, point Home to Calm TV, with a one-command undo documented here.

If any step is not possible without exploits on a given firmware, Calm TV stays an ordinary app on it, and the
fallbacks below apply.

## The watcher

The probe's first answer on a Q68C (2023) is that the developer shell is closed: the Home setting cannot be
changed there. The watcher is the clean way left. It uses only public Tizen APIs, in a package signed like any
other app:

- **A service in Calm TV's package** (`tizen:service`, started with the TV and restarted if it stops). About
  every second, it asks the TV's own local API (`127.0.0.1:8001`, on the TV itself) whether Calm TV is on
  screen; only once Calm TV is gone, it asks about the apps of the home row, the one launched first, and stops
  at the first one on screen. One question at a time, each given up after 1.5 s: the API is slow while the TV
  is busy, and questions piling up made it slower still.
- **Calm TV tells it before leaving on purpose**, through a message port: an app it launches, or a Samsung
  screen (settings, Samsung home). The watcher then leaves that app or screen alone.
- **When Calm TV leaves the screen without a word**, and no app the watcher follows is on screen for more than a
  second, Home was pressed: the watcher opens Calm TV again. Smart Hub shows for that second.

It never acts blind. It does nothing:

- before it has seen Calm TV on screen;
- when the local API does not answer, about Calm TV or about an app (that app may be the one on screen);
- for an app the local API cannot tell about;
- for an app launched from Calm TV that it never sees on screen within 15 s: it stands down until Calm TV shows
  again, rather than risk pulling the user out of it.

It acts once per press, and switches itself off if it brings Calm TV back three times within a minute. The
decisions live in `apps/tv/src/lib/home-watcher.ts`, with their tests; the service is
`apps/tv/src/platform/service/home-watcher.ts`.

### Trying it

1. **Trial**: `pnpm tv:report boot --home-watcher=trial` (it builds, installs and starts Calm TV, then plays
   the intro for about a minute). The watcher only logs what it would do; the terminal shows each line
   (`watcher: …`), once Calm TV is open again. The service starts with the TV: to try it without restarting
   the TV, start it by hand with `tizen run -p CalmTvHome.HomeWatcher -t <TV name>`. The first time, the TV
   asks to allow access to its local API: allow it. Then press Home on Calm TV, in an app launched from Calm
   TV, and in an app opened from Smart Hub; open Samsung home from Calm TV's settings. Each time, the log must
   say what was expected.
2. **On**: `pnpm tv:package --home-watcher`, then `pnpm tv:install`. Same presses, now for real.

### The way back

`pnpm tv:package`, then `pnpm tv:install`: the normal package has no service, and installing it over the
watcher's removes the watcher from the TV. Nothing else on the TV was changed, so nothing else needs undoing.

### First trial (Q68C, December 2026)

- The TV installs and runs the service of a non-partner app.
- Home pressed on Calm TV: seen (`left without a word`, then `would bring Calm TV back`); the log lines reach
  Calm TV when it opens again.
- Home in YouTube launched from Calm TV: the watcher never saw YouTube on screen, then got no answer at all.
  The local API answered in 1 to 7 s meanwhile, while the TV's access prompt was waiting. Since then: the
  questions no longer overlap and have a time limit, the apps are asked about only once Calm TV is gone, an
  app that does not answer means "do nothing", and an app never seen stands the watcher down (the version
  tried would have brought Calm TV back over YouTube). To try again.

## Meanwhile

- Put Calm TV first in Smart Hub's app row: Home, then OK, opens it.
- Calm TV's **Samsung home** entry (in Settings) opens Smart Hub when you need it.

Reports from other models and firmware versions are very welcome: please open an issue with your model, firmware
and Tizen version.
