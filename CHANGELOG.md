# Changelog

## 1.2.0

- The inline disarmed layout adjusts text size and spacing to keep both arm buttons on the same row on narrow dashboards. This applies to both transparent and card surfaces.

Reload your dashboards after updating.

## 1.1.0

- Tap the alarm state to open history by default. Choose entity details or disable the action in the editor.
- Show the keypad before choosing an arm mode, ask for a code after selection, or arm with a button. Set separate arming and disarming preferences for each mode.
- Enable hold-to-arm per button with a progress bar, adjustable duration and optional HOLD label.
- See the panel’s reported defaults in the visual editor. Button-only arming still depends on the panel accepting a request without a code.

Existing v1.0.0 configurations keep their arming and disarming behavior. Reload your dashboards after updating.

## 1.0.0

First public release of Wall Alarm Card for HACS.

- Configure all card settings visually, including five arm modes and script overrides.
- Customize spacing, colors, key sizes, labels, timeouts and touch feedback.
- Prompt for arm codes, accept masked text or numeric input and confirm code-free disarm by default.
- Hide unsupported direct modes and disable actions for unknown states.
- Try the offline simulator in docs/demo.html.

Existing installations should remove the old resource before loading this version. Keep the same card type. Check direct arming requirements, script overrides and the new confirmation behavior before relying on the dashboard.
