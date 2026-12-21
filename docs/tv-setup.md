# Installing Calm TV on a Samsung TV

This guide installs Calm TV on a Samsung TV from a Mac. Linux and Windows work the same way; only the paths of
Tizen Studio change. Count about 30 minutes the first time, and a few seconds for every update after that.

Samsung only lets you install your own apps on a TV in **developer mode**, signed with a **Samsung certificate**
tied to that TV. Both are free.

- [1. Install Tizen Studio](#1-install-tizen-studio)
- [2. Turn on developer mode on the TV](#2-turn-on-developer-mode-on-the-tv)
- [3. Create a Samsung certificate](#3-create-a-samsung-certificate)
- [4. Build, install and start Calm TV](#4-build-install-and-start-calm-tv)
- [5. Find the Samsung app IDs](#5-find-the-samsung-app-ids)
- [What works on the TV](#what-works-on-the-tv)
- [Troubleshooting](#troubleshooting)

## 1. Install Tizen Studio

1. Download **Tizen Studio** (the "with CLI" or the IDE installer) from
   [developer.tizen.org](https://developer.tizen.org/development/tizen-studio/download) and install it in the
   default folder, `~/tizen-studio`.
2. Open the **Package Manager** (`~/tizen-studio/package-manager/`), tab **Extension SDK**, and install:
   - **Samsung Certificate Extension**
   - **TV Extensions** (the latest version)
3. Check that the tools are there:

   ```sh
   ~/tizen-studio/tools/ide/bin/tizen version
   ~/tizen-studio/tools/sdb version
   ```

If you installed Tizen Studio elsewhere, set `TIZEN_STUDIO` in `apps/tv/.env.local` (step 4).

## 2. Turn on developer mode on the TV

1. Find your Mac's IP address: `ipconfig getifaddr en0` (or System Settings › Network).
2. On the TV, open **Apps**, then type **1 2 3 4 5** on the remote's number pad (or the on-screen one).
3. Turn **Developer mode** on, enter your Mac's IP address, and confirm.
4. Restart the TV: hold the power button until it turns off and back on.
5. Note the TV's IP address (**Settings › Connection › Network › Network status › IP settings**).

Check that your Mac can see the TV:

```sh
~/tizen-studio/tools/sdb connect <TV IP>
~/tizen-studio/tools/sdb devices
```

The TV should be listed, with its model name.

## 3. Create a Samsung certificate

With the TV connected (previous step), open **Tizen Studio › Tools › Certificate Manager**:

1. Click **+**, choose **Samsung**, then **TV**.
2. Name the profile, for example `calm-tv`.
3. **Author certificate**: create a new one; you will be asked to sign in with a Samsung account.
4. **Distributor certificate**: keep the default privilege level (**Public**) and make sure your TV's **DUID** is in
   the list. It is filled in automatically when the TV is connected with `sdb`.

The certificates and their passwords stay in `~/SamsungCertificate` and in Tizen Studio. Never commit them: the
repository's `.gitignore` already excludes `*.p12` files.

## 4. Build, install and start Calm TV

1. In the project folder, copy `apps/tv/.env.example` to `apps/tv/.env.local` and fill it in:

   ```sh
   TV_IP=192.168.1.20      # the TV's IP address
   TIZEN_PROFILE=calm-tv   # the certificate profile from step 3
   ```

2. Then:

   ```sh
   pnpm install
   pnpm tv:package   # build and sign apps/tv/release/calm-tv-<version>.wgt
   pnpm tv:install   # install it on the TV
   pnpm tv:run       # start it
   ```

Calm TV now appears among your apps. To update it, run the same three commands again.

## 5. Find the Samsung app IDs

Samsung does not document the IDs of its own screens (settings, store, Smart Hub), and they can differ between
models. Calm TV shows a hint instead of opening them until you add their IDs to
[`apps/tv/src/config.ts`](../apps/tv/src/config.ts).

To find them, open **Settings › Customise home screen › About & diagnostics** in Calm TV: it lists every app
installed on the TV, hidden system apps included, with its ID. Copy the right ones into `SAMSUNG_APPS`, then
package and install again.

Smart Hub is `com.samsung.tv.csfs` on a 2023 Q68C (Tizen 7), and Calm TV uses it by default. If you find the
IDs for your model, please share them in an issue so they can become defaults.

## 6. Probe the TV (optional)

```sh
pnpm tv:probe
```

It asks the TV what its developer shell allows and reads the Home and start-up app settings, without changing
anything, then writes `apps/tv/release/tv-probe-<date>.md` with a verdict. This is step 1 of
[home-button.md](home-button.md). The report may contain identifiers of your TV (serial number, DUID): remove them
before sharing it in an issue.

## 7. Report from the TV (optional)

```sh
pnpm tv:report
```

When the developer shell and the remote inspector are closed, Calm TV itself tells what the TV's public APIs answer.
This installs a report build (the normal one, plus network access to your computer and to the TV's local API) and
writes what it sends to `apps/tv/release/tv-report-<date>.json`: the installed and running apps, the local API's
answers without what identifies the TV, whether the icons load, then the measures every 20 seconds.

The first step, `render`, comes 7 seconds after Calm TV starts: the resolution the TV draws at, and what slowed its
intro down, from the very start of the script. Each long task (the main thread busy 50 ms or more) and each late
frame is set against the start-up mark before it, and the time lost is added up per step.

The last step, `perf`, presses keys by itself for about four minutes: it moves along the row, opens and closes
Applications, and opens each menu of the top bar, moves down in it and closes it (never OK inside a menu, never on an
app). It plays them as they are, then without the blurs, without the shadows, and without both. The terminal shows
the dropped frames of each: leave the remote alone until it appears. Then Calm TV reloads itself about ten times, to play its intro again with and without each of its animations,
and sends the dropped frames of each (`bootPerf`). `pnpm tv:report boot` plays only the intro's runs (about a
minute). Run `pnpm tv:package` and `pnpm tv:install` afterwards to go back to the normal build.

## What works on the TV

| Feature                                 | Tizen API                                            | Status                               |
| --------------------------------------- | ---------------------------------------------------- | ------------------------------------ |
| List and launch apps                    | `tizen.application`                                  | Implemented, to be verified          |
| Refresh when apps are installed/removed | `tizen.package.setPackageInfoEventListener`          | Implemented, to be verified          |
| Wi-Fi network, signal, IP address       | `webapis.network`                                    | Implemented, to be verified          |
| Model and firmware                      | `webapis.productinfo`                                | Implemented, to be verified          |
| HDMI inputs                             | `tizen.systeminfo` (`VIDEOSOURCE`), `tizen.tvwindow` | Experimental                         |
| Paired Bluetooth devices                | `tizen.bluetooth`                                    | Experimental                         |
| Open Samsung screens                    | `tizen.application.launch`                           | Needs the app IDs (step 5)           |
| Home button opens Calm TV               | —                                                    | See [home-button.md](home-button.md) |

Each integration lives in [`apps/tv/src/platform/tizen.ts`](../apps/tv/src/platform/tizen.ts) and fails gracefully: if an API is
missing on your TV, the corresponding information is simply not shown.

## Troubleshooting

**`sdb devices` doesn't list the TV.** Developer mode must point to your Mac's _current_ IP address, and the TV must
have been restarted afterwards. Both devices must be on the same network.

**Installation fails with a certificate or DUID error.** The distributor certificate must include this TV's DUID.
Create a new certificate profile with the TV connected.

**Calm TV opens but shows no apps.** Open the remote debugger to read the console:
`~/tizen-studio/tools/ide/bin/tizen run --pkgid CalmTvHome.CalmTV --target <device> --debug` (or
**Tizen Studio › Run As › Tizen Web Application** with debugging), and open an issue with what it says.

**Going back.** Uninstall Calm TV from the TV's app settings, or run
`~/tizen-studio/tools/ide/bin/tizen uninstall --pkgid CalmTvHome --target <device>`.
