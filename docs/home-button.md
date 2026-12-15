# The Home button

**Goal:** pressing the remote's Home button opens Calm TV instead of Samsung's Smart Hub.

**Status:** under investigation. Today, Calm TV is an ordinary app: Home opens Smart Hub, from which Calm TV is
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

## Meanwhile

- Put Calm TV first in Smart Hub's app row: Home, then OK, opens it.
- Calm TV's **Samsung home** entry (in Settings) opens Smart Hub when you need it.

Reports from other models and firmware versions are very welcome: please open an issue with your model, firmware
and Tizen version.
