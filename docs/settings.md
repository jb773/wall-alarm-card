# Visual editor and YAML reference

Select the card and open its editor. Each setting below has a control. The dashboard manages `type: custom:wall-alarm-card`, visibility and grid placement. The editor preserves unrelated dashboard keys. Colors use six-digit hex. Numbers are whole numbers.

## Alarm

| Setting | Default | Effect |
| --- | --- | --- |
| `entity` | First alarm found | Select an `alarm_control_panel` entity. Required. |
| `name` | Home Alarm | Subtitle below the state |
| `show_name` | true | Show the subtitle |
| `state_tap_action` | `history` | Tap the status at the top to open history (`history`) or the panel’s More Info dialog (`entity`). Choose `none` to disable the action. |
| `arm_code` | auto | `keypad_first` shows code entry while disarmed. `prompt` asks after mode selection. `omit` sends no code. `auto` follows `code_arm_required`, falling back to whether a code format is present. |
| `disarm_code` | auto | `auto` follows the panel’s code format. `prompt` shows code entry. `omit` shows a disarm button. |
| `arm_hold_ms` | 900 | Hold duration for modes with hold enabled, 400–3000 ms. |
| `show_hold_text` | true | Under **Keypad and feedback**, turn this off to hide “HOLD” on all hold buttons. The progress bar and hold duration stay the same. |
| `confirm_disarm` | true | Add a second tap when disarming without a code |

If any available mode uses `keypad_first`, all modes requiring a code share the visible keypad. Enter a code to enable those buttons. Button-only modes and scripts stay available and ignore any digits entered.

A numeric format uses the keypad. Other nonempty formats use a password field. If arming needs a code without a reported format the prompt is numeric. There is no stored PIN option. A script replaces the entire arm action and receives only its own entity ID.

## Layout

| Setting | Default | Choices or range |
| --- | --- | --- |
| `density` | normal | normal, compact |
| `disarmed_layout` | auto | auto, inline, stacked. More than two modes always stack. |
| `inline_min_width` | 420 | 300–1000 px of card width |
| `disarmed_surface` | transparent | transparent, card |
| `keypad_height` | 52 / 46 compact | 44–100 px minimum |
| `arm_height` | 78 / 60 compact | 48–144 px minimum |
| `radius` | 16 | 0–32 px, inner controls cap at 14 |

## Appearance

| Setting | Default | Effect |
| --- | --- | --- |
| `red_when_armed` | true | Use a tinted surface with white foreground |
| `armed_background` | `#361923` | Pick a dark surface for readability |
| `armed_color` | `#ff687b` | Armed badge and tinted border |
| `ready_color` | `#28ae86` | Disarmed badge |
| `accent_color` | `#388be5` | Arm icons |
| `pulse` | true | Pulse while triggered, subject to reduced-motion preference |

Existing theme variables `--wall-alarm-armed-background` and `--wall-alarm-armed-border` override the card's tinted colors. State names use Home Assistant's formatter where available, with English fallback. Editor and system feedback are in English.

## Keypad and feedback

Opening history or entity details clears any partial code. With `state_tap_action: none`, tapping the state leaves code entry untouched.

| Setting | Default | Effect |
| --- | --- | --- |
| `disarm_label` | Disarm | Submit label |
| `prompt` | Enter code | Empty entry prompt |
| `cancel_label` | Cancel | Return from arming or confirmation |
| `haptics` | true | Send app feedback events |
| `max_length` | 10 | 1–64 characters. Match or exceed the actual code length. |
| `idle_seconds` | 30 | 5–120 seconds to reset entry |
| `wait_seconds` | 15 | 3–120 seconds to wait for a change |
| `hold_ms` | 600 | 300–1800 ms to clear the keypad |
| `error_ms` | 2500 | 1000–10000 ms of error feedback |

## Arm modes

Each mode has its own editor section. Enabled direct modes follow the panel's feature flags when provided. Icons accept a prefixed ID such as `mdi:shield-home`. A blank script uses the corresponding `alarm_control_panel.alarm_arm_*` action. Script selectors list `script` entities.

Replace `home` in these keys with `away`, `night`, `vacation` or `custom_bypass` for other modes.

| Option | Default | Behavior |
| --- | --- | --- |
| `arm_home_code` | `inherit` | Uses `arm_code` unless set to `auto`, `keypad_first`, `prompt` or `omit`. Scripts skip code entry. |
| `arm_home_hold` | `false` | Hold the button, Space or Enter until the bar fills to arm, run the script or open code entry. Release early or move off the button to cancel. |
| `disarm_home_code` | `inherit` | Uses `disarm_code` from Armed Home unless set to `auto`, `prompt` or `omit`. Pending, triggered and arming states use `disarm_code`. |

Only `auto` follows the panel’s reported arming requirement. Choose `omit` to request button-only arming even if the panel reports that a code is required. If Home Assistant rejects the request with “Arming requires a code”, the card opens code entry for that mode. Scripts handle their own authorization.

| Mode | Enable | Label | Icon | Override |
| --- | --- | --- | --- | --- |
| Home (on) | `show_home` | `arm_home_label` | `arm_home_icon` | `arm_home_script` |
| Away (on) | `show_away` | `arm_away_label` | `arm_away_icon` | `arm_away_script` |
| Night (off) | `show_night` | `arm_night_label` | `arm_night_icon` | `arm_night_script` |
| Vacation (off) | `show_vacation` | `arm_vacation_label` | `arm_vacation_icon` | `arm_vacation_script` |
| Custom bypass (off) | `show_custom_bypass` | `arm_custom_bypass_label` | `arm_custom_bypass_icon` | `arm_custom_bypass_script` |

Default button labels are Arm Home, Arm Away, Arm Night, Vacation and Custom bypass. Default MDI icons are shield-home, shield-lock, shield-moon, shield-airplane and security, respectively. Use short labels for small displays.
