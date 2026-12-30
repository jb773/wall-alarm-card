# Wall Alarm Card

[![Validate](https://github.com/jb773/wall-alarm-card/actions/workflows/validate.yml/badge.svg)](https://github.com/jb773/wall-alarm-card/actions)
[![Release](https://img.shields.io/github/v/release/jb773/wall-alarm-card)](https://github.com/jb773/wall-alarm-card/releases/latest)
[![Open in Home Assistant Marketplace](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=jb773&repository=wall-alarm-card&category=plugin)

A Home Assistant dashboard card for a wall tablet, phone or desktop. Choose how to arm and disarm, with separate options for each mode.

[All settings](docs/settings.md) · [Changes](CHANGELOG.md) · [Maintainer guide](RELEASE.md)

- Configure everything in the dashboard editor. No YAML, helpers or extra cards required.
- Choose Home, Away, Night, Vacation or Custom bypass. Give each button its own icon, label or script.
- Choose whether tapping the alarm state opens history, opens the panel’s entity details or does nothing.
- Choose code entry, a tap or a timed hold for each arm mode. Configure disarm prompts separately.
- Fit the controls to the available card width, including narrow columns on wide displays.
- Adjust key height, spacing, colors, corners and feedback. The triggered border respects reduced motion.
- Keep codes out of saved settings. Hold delete to clear a numeric entry.

Offline demo with simplified icons, shown in light and dark themes.

![Disarmed with Home and Away buttons](docs/disarmed.png)

![Armed Home with an empty numeric keypad](docs/armed_home.png)

**Try it offline.** Download and extract the [source ZIP](https://github.com/jb773/wall-alarm-card/archive/refs/heads/main.zip), then open `docs/demo.html` in your browser. Try a narrow window, switch the theme and change alarm states. The demo uses simplified icons and dummy actions. Use fake codes only.

## Install from Home Assistant Marketplace

1. In Home Assistant 2026.11 or later, go to **Settings → Marketplace** and search for **Wall Alarm Card**, or [open the card in Marketplace](https://my.home-assistant.io/redirect/marketplace_repository/?owner=jb773&repository=wall-alarm-card&category=plugin).
2. Open the result, select **Install** and confirm. Reload your browser after installation.
3. Edit the dashboard, choose **Add card**, search for **Wall Alarm Card** and select your alarm panel. Expand the settings you want to change and save.

Marketplace registers the dashboard resource automatically when resources are managed in the UI. If the card is missing, check **Settings → Dashboards → ⋮ → Resources** in advanced mode. For YAML-managed resources, add `/local/community/wall-alarm-card/wall-alarm-card.js` under `lovelace.resources` with `type: module`. Reload every tablet after updates.

On Home Assistant versions before 2026.11, search for **Wall Alarm Card** in HACS and select **Download**. If you manage resources in YAML on those versions, use `/hacsfiles/wall-alarm-card/wall-alarm-card.js`. Marketplace migrates existing HACS installations automatically when Home Assistant upgrades.

## Install manually

Download [wall-alarm-card.js](https://github.com/jb773/wall-alarm-card/releases/latest/download/wall-alarm-card.js), copy it to `/config/www/wall-alarm-card.js` and register `/local/wall-alarm-card.js?v=1.2.0` as a JavaScript module. Change the version query on each manual update. Use only one resource for this card.

### Upgrading from the standalone card

Keep `custom:wall-alarm-card` and the existing entity and script IDs. Remove the old manual resource before installing from Marketplace or HACS. Reload fully so the old custom element is no longer registered. Check arm code behavior and the new confirmation for code-free panels. If your integration reports zero supported modes, configure script overrides where appropriate.

## Set up your dashboard

Start with **Alarm** and select the panel. Under **Layout**, set spacing to Compact for a short wall display. Leave row height automatic in Sections so the keypad has room to open. Expand each arm mode to change its button or replace its action with a script. Use ↺ to restore a field. Text and number edits apply when you leave the field.

The card follows the panel state. A service call can succeed while the panel stays unchanged. If you see “not confirmed”, check the panel before retrying. Script overrides must eventually change the selected alarm entity for feedback to work.

### Optional YAML

```yaml
type: custom:wall-alarm-card
entity: alarm_control_panel.home
```

To see the keypad while disarmed, open **Arming and disarming** and choose **Show keypad first, then choose a mode** under **When disarmed** (`arm_code: keypad_first`). Enter a code to enable the arm buttons. To show the keypad when armed, select **Show keypad to disarm** (`disarm_code: prompt`). Modes with their own settings override the defaults.

To hold Home for one second without a code and tap Away to enter a code, use the following settings. Disarming still follows the panel’s code format.

```yaml
type: custom:wall-alarm-card
entity: alarm_control_panel.home
arm_home_code: omit
arm_home_hold: true
arm_hold_ms: 1000
arm_away_code: prompt
```

For a compact hallway tablet with a custom Away routine and a larger keypad, replace the example IDs below.

```yaml
type: custom:wall-alarm-card
entity: alarm_control_panel.home
name: Hallway
density: compact
disarmed_layout: auto
inline_min_width: 400
arm_away_script: script.leave_house
show_night: true
keypad_height: 60
disarmed_surface: card
```

## Access and privacy

Use an account with appropriate permissions. Anyone with access to the dashboard can use its controls. Hiding a mode or showing a confirmation does not restrict access to the underlying action. A panel that accepts code-free disarm remains code-free.

The card keeps a partial entry in browser memory, masks it and clears it on idle, hide, disconnect, submission or a change of view. It sends codes through Home Assistant's alarm actions. It does not write codes to configuration, browser storage or console logs. Browser extensions, password managers, other frontend code and backend logging are outside the card's control. Scripts receive no code. Never include real codes in bug reports.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Custom element missing or old editor | Verify the resource URL, remove duplicate resources and hard refresh. Check the browser console for the card version. |
| Missing mode | Enable the mode and check the panel's supported features. A script override works independently of the feature flag. |
| Unexpected code prompt | Check `code_arm_required` and `code_format` in Developer Tools. Choose Prompt or Omit if the integration reports the wrong arming requirement. |
| No controls | Check entity availability, the current state, and whether any supported modes are enabled. Disarming temporarily shows status only. |
| Keypad clipped | Remove fixed row heights and wrapper height rules. Try compact spacing. |
| No vibration | The receiving app or device must support haptic events. |

[Report a reproducible issue](https://github.com/jb773/wall-alarm-card/issues/new/choose) with sanitized details. Released under the [MIT license](LICENSE).
