---
title: "Why unplugging my ThinkPad dropped it to 600 MHz, and how I fixed it in Rust"
description: "My laptop stuttered on battery because of the default power-saver profile. I wrote a few small Rust daemons to fix that, and the suspend and resume problems I found along the way."
pubDatetime: 2026-11-26T03:00:00Z
modDatetime: 2026-12-08T12:00:00Z
draft: false
featured: true
tags:
  - rust
  - linux
  - systems
  - thinkpad
repoUrl: "https://github.com/Cpleasance/laptop-tools"
readingTime: "6 min read"
---

> [!NOTE] Key finding
>
> On battery, Fedora's power-saver profile held my CPU at around 600 MHz, too slow for a 1440p desktop. A small Rust daemon now switches the profile when I unplug and puts it back afterwards.

My laptop is a 2017 ThinkPad X1 Carbon (5th gen) running Fedora and GNOME. When I unplugged it, the desktop turned into a slideshow. Windows stuttered when I moved them, typing lagged and scrolling was choppy. Plugging it back in fixed it straight away.

This post covers what was going on and the small Rust tools I wrote to fix it. The code is [on GitHub](https://github.com/Cpleasance/laptop-tools).

## The setup

The machine is mostly stock, with two upgrades:

| Part   | Stock                           | Mine                  |
| :----- | :------------------------------ | :-------------------- |
| Screen | 14" 1920×1080                   | 14" 2560×1440         |
| Wi-Fi  | Intel 8265 (Wi-Fi 5)            | Intel AX200 (Wi-Fi 6) |
| CPU    | i7-7600U, 2 cores, Intel HD 620 | same                  |
| Memory | 16 GB LPDDR3, shared with GPU   | same                  |

The screen upgrade means 78% more pixels for the integrated GPU to draw, and that GPU shares memory and a power budget with two CPU cores. My guess is that the stock screen would have hidden the problem. At 1440p there's no slack.

On Fedora, `power-profiles-daemon` switches the system to the `power-saver` profile as soon as UPower reports the laptop is on battery.

## Why it stuttered

On battery, I checked the clock speed and energy preference (EPP) on both cores:

```text
CPU0: 599 MHz (governor: powersave, EPP: power)
CPU1: 599 MHz (governor: powersave, EPP: power)
```

The `power` EPP tells the CPU to save energy above everything else. It sat around 600 MHz and didn't ramp up when GNOME Shell needed to draw a frame. Two cores at 600 MHz can't keep up with a browser, background services and a 1440p compositor at once, so frames got dropped.

Switching to the `balanced` profile by hand fixed it. The CPU boosts when there's work and drops back when there isn't. So the problem wasn't the hardware. It was the policy.

NetworkManager also turned on Wi-Fi power saving, which made the connection noticeably laggier on battery.

I didn't want to flip those settings by hand every time I unplugged, so I wrote a daemon.

## powerwatch

`powerwatch` is a small Rust program using `tokio` and `zbus`. It runs as a normal user service under `systemctl --user` and listens for UPower's `OnBattery` signal. When the laptop goes on battery it:

1. Sets the `balanced` profile instead of `power-saver`.
2. Turns Wi-Fi power saving off on the active connection.
3. Stops a list of containers I don't need on battery, and starts them again on AC, but only if it was the one that stopped them.

When the charger goes back in, it puts back whatever it changed.

There's also an optional power budget. If the battery draw goes over a set number of watts, it stops a second list of heavy containers. It's off by default because I rarely need it.

The tricky part was plugging and unplugging. A loose cable or a USB-C power bank can flip `OnBattery` several times in a few seconds. So `powerwatch` waits 5 seconds before acting, and warns me if the power source flips 4 times in 5 minutes. It also polls once a minute in case it misses a D-Bus signal. From the [real code](https://github.com/Cpleasance/laptop-tools/blob/main/powerwatch/src/main.rs):

```rust
tokio::select! {
    ch = stream.next() => {
        if let Some(c) = ch
            && let Ok(v) = c.get().await
            && v != cur
        {
            cur = v;
            info!("OnBattery changed -> {v}; debouncing {}s", DEBOUNCE.as_secs());
            deadline = Some(tokio::time::Instant::now() + DEBOUNCE);
            if flap_detector.observe(Instant::now()) {
                warn!("power source is flapping; throttling notifications");
                ctx.notify("Unstable charging connection", &notes).await;
            }
        }
    }
    _ = poll.tick() => {
        // Fallback poll in case of missed D-Bus signals
        if let Ok(v) = poll_proxy.on_battery().await && v != cur {
            cur = v;
            deadline = Some(tokio::time::Instant::now() + DEBOUNCE);
        }
    }
}
```

## resumecheck

Once battery mode was sorted, the next annoyance was waking from suspend. After resume, things on this laptop break in small ways:

- The network says it's up before DNS works.
- The fingerprint reader (`open-fprintd` with `python3-validity`) sometimes doesn't come back, and login stalls waiting for it.
- Bluetooth sometimes comes back soft-blocked.

`resumecheck` checks all of this after every resume and sends a desktop notification if something's wrong. It checks DNS (retrying for up to a minute), the fingerprint reader, recent kernel errors, failed systemd units and Bluetooth. If `open-fprintd-resume.service` has failed, it clears the failed state automatically.

To know exactly when the laptop goes to sleep and wakes up, it takes a systemd-logind delay lock:

```rust
let reply = proxy.call_method(
    "Inhibit",
    &(
        "sleep",
        "resumecheck",
        "Pre-suspend and post-resume state sync",
        "delay",
    ),
).await;
```

logind waits for the lock to be released before suspending. `resumecheck` releases it, the laptop sleeps, and when it wakes it runs the checks and takes a new lock for next time.

## Smaller tools

A few more things went into the same repo:

- **thresholdctl** sets the ThinkPad charge thresholds. `desk` charges from 75% up to 80%, which is easier on the battery when I'm plugged in all day. `travel` charges from 95% up to 100% before a long day out.
- **audiopop-fix** deals with a click in wired headphones. The `snd_hda_intel` driver puts the audio chip to sleep after 1 second of silence by default, and it pops when it wakes. The tool checks that setting and can turn it off.
- **thermalwatch** and **dockwatch** report temperatures and fan state, and run hooks when I plug into a dock.

Everything runs as my user, not root, and has a `--json` mode for status bars.

## What I haven't checked

I never measured whether `balanced` costs much more battery than `power-saver` in daily use. The desktop is usable now, which was the point, but I can't tell you what it costs in hours. That's the next thing to measure.

## What I took away

The slowdown wasn't the hardware getting old. It was one default setting that didn't suit a dual-core laptop driving a high-res screen, and the fix was to change it at the right moment and put it back afterwards. Most of the work was in the edge cases: a cable that flaps, a signal that gets missed, a device that doesn't wake up.

## Sources

- [systemd inhibitor locks](https://systemd.io/INHIBITOR_LOCKS/), how the delay lock in `resumecheck` works.
- [thinkpad-acpi driver docs](https://docs.kernel.org/admin-guide/laptops/thinkpad-acpi.html), Linux kernel, for the charge threshold files.
- [HD-Audio driver notes](https://docs.kernel.org/sound/hd-audio/notes.html), Linux kernel, for the `power_save` option.
- [Intel P-state driver docs](https://docs.kernel.org/admin-guide/pm/intel_pstate.html), Linux kernel, for EPP.
- [My code](https://github.com/Cpleasance/laptop-tools) on GitHub.
