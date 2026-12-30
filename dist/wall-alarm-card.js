// Wall Alarm Card | MIT | single-file Home Assistant dashboard module
(() => {
  'use strict';
  const CARD_VERSION = '1.2.0';
  const STATES = {
    disarmed: {
      icon: 'mdi:shield-off-outline',
      color: '#4caf50',
      label: 'Disarmed',
    },
    armed_home: {
      icon: 'mdi:shield-home',
      color: '#ff5252',
      label: 'Armed home',
    },
    armed_away: {
      icon: 'mdi:shield-lock',
      color: '#ff5252',
      label: 'Armed away',
    },
    armed_night: {
      icon: 'mdi:shield-moon',
      color: '#ff5252',
      label: 'Armed night',
    },
    armed_vacation: {
      icon: 'mdi:shield-airplane',
      color: '#ff5252',
      label: 'Armed vacation',
    },
    armed_custom_bypass: {
      icon: 'mdi:security',
      color: '#ff5252',
      label: 'Armed custom bypass',
    },
    arming: { icon: 'mdi:shield-sync', color: '#ff9800', label: 'Arming' },
    pending: { icon: 'mdi:shield-alert', color: '#ff9800', label: 'Pending' },
    disarming: {
      icon: 'mdi:shield-sync',
      color: '#ff9800',
      label: 'Disarming',
    },
    triggered: { icon: 'mdi:bell-ring', color: '#ff1744', label: 'Triggered' },
  };
  const UNKNOWN_STATE = {
    icon: 'mdi:shield-remove-outline',
    color: '#9e9e9e',
    label: 'Unavailable',
  };

  const MODES = {
    home: [1, 'Arm Home', 'mdi:shield-home'],
    away: [2, 'Arm Away', 'mdi:shield-lock'],
    night: [4, 'Arm Night', 'mdi:shield-moon'],
    vacation: [32, 'Vacation', 'mdi:shield-airplane'],
    custom_bypass: [16, 'Custom bypass', 'mdi:security'],
  };

  const stateActions = {
    history: 'Show alarm history',
    entity: 'Open alarm panel details',
    none: 'Do nothing',
  };

  // Each field defines the live editor, validation rules and runtime default.
  const groups = {
    Alarm: {
      entity: ['Alarm panel', 'alarm_control_panel'],
      name: ['Display name', 'text', 'Home Alarm'],
      show_name: ['Show name', 'checkbox', true],
      state_tap_action: ['When you tap the alarm state', Object.keys(stateActions), 'history'],
    },
    'Arming and disarming': {
      arm_code: ['When disarmed · how to arm', ['auto', 'keypad_first', 'prompt', 'omit'], 'auto'],
      disarm_code: ['When armed · how to disarm', ['auto', 'prompt', 'omit'], 'auto'],
      confirm_disarm: [
        'Ask for confirmation when disarming without a code',
        'checkbox',
        true,
      ],
    },
    Layout: {
      density: ['Spacing', ['normal', 'compact'], 'normal'],
      disarmed_layout: [
        'Button placement',
        ['auto', 'stacked', 'inline'],
        'auto',
      ],
      inline_min_width: ['Auto inline width (px)', 'number', 420, 300, 1000],
      disarmed_surface: [
        'Disarmed background',
        ['transparent', 'card'],
        'transparent',
      ],
      keypad_height: ['Key height (px)', 'number', undefined, 44, 100],
      arm_height: [
        'Minimum arm button height (px)',
        'number',
        undefined,
        48,
        144,
      ],
      radius: ['Corner radius (px)', 'number', 16, 0, 32],
    },
    Appearance: {
      red_when_armed: ['Use a tinted armed background', 'checkbox', true],
      armed_background: [
        'Armed background (use a dark color)',
        'color',
        '#361923',
      ],
      armed_color: ['Armed icon and border', 'color', '#ff687b'],
      ready_color: ['Disarmed icon', 'color', '#28ae86'],
      accent_color: ['Arm button icons', 'color', '#388be5'],
      pulse: ['Pulse border when triggered', 'checkbox', true],
    },
    'Keypad and feedback': {
      arm_hold_ms: ['Hold to arm (ms)', 'number', 900, 400, 3000],
      show_hold_text: ['Show “HOLD” on buttons that require a hold', 'checkbox', true],
      disarm_label: ['Disarm button', 'text', 'Disarm'],
      prompt: ['Code prompt', 'text', 'Enter code'],
      cancel_label: ['Cancel button', 'text', 'Cancel'],
      haptics: ['Send haptic feedback', 'checkbox', true],
      max_length: ['Maximum code length', 'number', 10, 1, 64],
      idle_seconds: ['Clear idle entry (seconds)', 'number', 30, 5, 120],
      wait_seconds: [
        'State confirmation timeout (seconds)',
        'number',
        15,
        3,
        120,
      ],
      hold_ms: ['Hold delete to clear (ms)', 'number', 600, 300, 1800],
      error_ms: ['Error duration (ms)', 'number', 2500, 1000, 10000],
    },
  };
  for (const [id, [, title, icon]] of Object.entries(MODES)) {
    groups[title] = {
      ['show_' + id]: [
        'Show this mode',
        'checkbox',
        ['home', 'away'].includes(id),
      ],
      ['arm_' + id + '_code']: ['How to arm', ['inherit', 'auto', 'keypad_first', 'prompt', 'omit'], 'inherit'],
      ['arm_' + id + '_hold']: ['Hold instead of tapping to arm', 'checkbox', false],
      ['disarm_' + id + '_code']: ['How to disarm from this mode', ['inherit', 'auto', 'prompt', 'omit'], 'inherit'],
      ['arm_' + id + '_label']: ['Button label', 'text', title],
      ['arm_' + id + '_icon']: ['Icon (mdi:...)', 'icon', icon],
      ['arm_' + id + '_script']: ['Optional script override', 'script'],
    };
  }
  const fields = Object.assign({}, ...Object.values(groups));

  function validate(key, value) {
    const [label, type, , min, max] = fields[key];
    if (value === undefined && key !== 'entity') return;
    if (Array.isArray(type) && type.includes(value)) return;
    if (
      type === 'number' &&
      Number.isInteger(value) &&
      value >= min &&
      value <= max
    )
      return;
    if (type === 'checkbox' && typeof value === 'boolean') return;
    if (typeof value === 'string') {
      if (type === 'text' && value.trim()) return;
      if (type === 'icon' && /^[a-z0-9_-]+:[a-z0-9_-]+$/i.test(value)) return;
      if (type === 'color' && /^#[a-f0-9]{6}$/i.test(value)) return;
      if (
        ['alarm_control_panel', 'script'].includes(type) &&
        value.startsWith(type + '.') &&
        /^[a-z_]+\.[a-z0-9_]+$/.test(value)
      )
        return;
    }
    throw new Error(
      'Check ' +
        label +
        ' (' +
        key +
        ')' +
        (min !== undefined ? ' — ' + min + ' to ' + max : ''),
    );
  }

  function settings(config) {
    const result = {};
    for (const [key, spec] of Object.entries(fields)) {
      result[key] = config?.[key] ?? spec[2];
      validate(key, result[key]);
    }
    return result;
  }

  const STYLE = /* CSS */ `
  :host { display: block; min-width: 0; container-type: inline-size; }
  *, *::before, *::after { box-sizing: border-box; }
  ha-card {
    --wall-padding: 16px;
    --wall-gap: 10px;
    --wall-badge-size: 42px;
    --wall-state-font: 22px;
    --wall-arm-height: 78px;
    --wall-key-height: 52px;
    --wall-display-height: 56px;
    padding: var(--wall-padding);
    min-width: 0;
    border-radius: var(--ha-card-border-radius, 12px);
    transition: background-color 0.3s ease, border-color 0.3s ease;
  }
  ha-card.compact {
    --wall-padding: 8px;
    --wall-gap: 6px;
    --wall-badge-size: 36px;
    --wall-state-font: 19px;
    --wall-arm-height: 60px;
    --wall-key-height: 46px;
    --wall-display-height: 46px;
  }
  button {
    font: inherit;
    color: inherit;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    user-select: none;
    -webkit-user-select: none;
  }

  button:focus-visible { outline: 2px solid var(--primary-color, #72b7ff); outline-offset: -3px; }
  button:disabled { cursor: default; opacity: 0.55; }
  /* ----- Header (status) ----- */
  .header { display: flex; align-items: center; gap: var(--wall-gap); min-width: 0; }
  .badge {
    flex: none;
    width: var(--wall-badge-size); height: var(--wall-badge-size); border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    color: var(--state-color);
    background: color-mix(in srgb, var(--state-color) 20%, transparent);
    --mdc-icon-size: 24px;
  }
  .titles { min-width: 0; }
  button.header { background: transparent; border: 0; padding: 0; text-align: start; border-radius: 12px; min-height: 44px; }
  button.header:hover .state { text-decoration: underline; text-underline-offset: 3px; }
  div.header { min-height: 44px; }
  .arm.hold { position: relative; overflow: hidden; -webkit-touch-callout: none; }
  .hold small { font-size: 10px; letter-spacing: .12em; text-transform: uppercase; opacity: .8; }
  .hold::after { content: ''; position: absolute; inset: auto 0 0; height: 4px; background: var(--primary-color, #2196f3); transform: scaleX(0); }
  .hold.holding { border-color: var(--primary-color, #2196f3); }
  .hold.holding::after { transform: scaleX(1); transition: transform var(--duration) linear; }
  .state { font-size: var(--wall-state-font); font-weight: 600; line-height: 1.2; overflow-wrap: anywhere; }
  .name { font-size: 13px; opacity: 0.75; line-height: 1.3; overflow-wrap: anywhere; }

  /* ----- Disarmed: status + two arm buttons ----- */
  ha-card.disarmed.transparent { background: transparent; border: none; box-shadow: none; padding: 0; }
  .disarmed-row {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--wall-gap); align-items: stretch;
  }
  .disarmed-row .header { grid-column: 1 / -1; padding: 6px 4px; }
  .disarmed-row.inline .header { grid-column: auto; }
  .disarmed-row.inline .titles { flex: 1; container-type: inline-size; }
  .disarmed-row.inline .state { font-size: clamp(15px, 19cqi, var(--wall-state-font)); }
  @container (max-width: 400px) {
    .disarmed-row.inline { --wall-gap: 6px; --wall-badge-size: 34px; }
    .disarmed-row.inline .header { padding-inline: 0; }
    .disarmed-row.inline .arm { font-size: 13px; padding-inline: 2px; }
  }
  .disarmed.card-surface .arm { background: color-mix(in srgb, var(--primary-text-color) 5%, transparent); }
  .arm {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    min-height: var(--wall-arm-height); min-width: 0; padding: 6px 4px;
    background: var(--ha-card-background, var(--card-background-color));
    border: 1px solid var(--divider-color, #555555); border-radius: 12px;
    font-size: 13px; font-weight: 500; text-align: center; overflow-wrap: anywhere;
    transition: transform 0.12s ease, border-color 0.3s ease;
  }
  .arm .badge { --state-color: #2196f3; width: 34px; height: 34px; }
  .compact .arm .badge { width: 28px; height: 28px; --mdc-icon-size: 20px; }
  .feedback { font-size: 13px; color: var(--error-color, #ff6868); text-align: center; }
  .feedback[hidden] { display: none; }
  .arm:active { transform: scale(0.96); }

  /* ----- Armed: status + keypad ----- */
  ha-card.armed { display: flex; flex-direction: column; gap: var(--wall-gap); }

  ha-card.armed.triggered { animation: pulse 1.2s ease-in-out infinite; }
  @keyframes pulse { 50% { border-color: #ff8a80; box-shadow: 0 0 14px rgba(255, 23, 68, 0.6); } }

  .display {
    height: var(--wall-display-height); min-width: 0; border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    background: var(--secondary-background-color, rgba(0,0,0,0.2));
    border: 1px solid var(--divider-color, rgba(255,255,255,0.2));
    font-size: 18px; letter-spacing: 0.04em;
  }


  .keypad { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--wall-gap); }
  .key {
    height: var(--wall-key-height); min-width: 0; padding: 0 2px; border-radius: 12px;
    display: flex; align-items: center; justify-content: center;
    font-size: 26px; font-weight: 400;
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--primary-text-color) 15%, transparent);
    transition: transform 0.1s ease, background-color 0.15s ease;
    --mdc-icon-size: 26px;
  }
  .red .key { color:white; border-color:#ffffff28; }
  .key:active { transform: scale(0.95); background-color: rgba(255,255,255,0.12); }
  .key.disarm {
    font-size: 16px; font-weight: 600; letter-spacing: 0; overflow-wrap: anywhere; color: white;

  }
  .key.wide { grid-column: 1 / -1; }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation: none !important; transition: none !important; }
  }

  ha-card { display:block; background:var(--ha-card-background,var(--card-background-color)); border:1px solid var(--divider-color,#9995); border-radius:var(--radius); }
  .header { padding: 3px 1px 7px; gap:12px; }
  .name { margin-top:3px; font-weight:500 }
  .state { letter-spacing:-.025em }
  .arm, .key, .display, .entry { border-radius:min(14px,var(--radius)); }
  .arm { font-weight:600; font-size:14px; }
  .arm .badge { --state-color:var(--accent); }
  .disarmed-row.inline { grid-template-columns:minmax(0,1fr) repeat(var(--count),minmax(0,25%)); }
  .disarmed-row { grid-template-columns:repeat(var(--columns),minmax(0,1fr)); }
  ha-card.armed.red {
    color:white; background:var(--wall-alarm-armed-background,var(--tint));
    border-color:var(--wall-alarm-armed-border,var(--armed));
  }
  .red .key { background:#ffffff0e; box-shadow:none; }
  .key.disarm, .red .key.disarm { background:#b62445; border-color:transparent; }
  .key { height:auto; min-height:var(--wall-key-height); touch-action:manipulation; }
  .display { min-height:var(--wall-display-height); height:auto; padding:6px; overflow-wrap:anywhere; text-align:center; }
  .red .display { background:rgba(0,0,0,.23); border-color:#ffffff30; }
  .display.empty { opacity:.85 }
  .display.code { font-size:18px; letter-spacing:3px; overflow-wrap:anywhere; word-break:break-all; }
  .feedback { margin-top:6px; color:inherit; overflow-wrap:anywhere; }
  .entry, .cancel { width:100%; background:transparent; color:inherit; font:inherit; min-height:44px; border:1px solid currentColor; padding:8px; }
  .cancel { border:none; text-decoration:underline; overflow-wrap:anywhere; }
  .entry { text-align:center; }
  .entry::placeholder { color:inherit; opacity:.8 }
  .actions { display:grid; grid-template-columns:1fr 2fr; gap:var(--wall-gap); }
  @media (hover:hover) { button:enabled:hover { border-color:currentColor } }
`;

  class WallAlarmCard extends HTMLElement {
    static getConfigElement() {
      return document.createElement('wall-alarm-card-editor');
    }
    static getStubConfig(hass) {
      return {
        entity:
          Object.keys(hass?.states || {}).find((id) =>
            id.startsWith('alarm_control_panel.'),
          ) || 'alarm_control_panel.home',
      };
    }
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._generation = 0;
      this._timers = {};
      this._hide = () => {
        if (document.hidden && !this._busy && (this._pad || this._target || this._timers.arm))
          this._resetView();
      };
    }
    connectedCallback() {
      document.addEventListener('visibilitychange', this._hide);
      this._update();
    }
    disconnectedCallback() {
      document.removeEventListener('visibilitychange', this._hide);
      this._clear();
      this._view = null;
      this.shadowRoot.replaceChildren();
    }
    setConfig(config) {
      this.c = settings(config);
      this._resetView();
    }
    set hass(hass) {
      const old = this._hass;
      this._hass = hass;
      if (
        this.c &&
        (!this._view ||
          old?.states[this.c.entity] !== this.panel ||
          old?.language !== hass.language)
      )
        this._update();
    }
    get panel() {
      return this._hass?.states[this.c.entity];
    }
    getCardSize() {
      return this._pad ? 8 : 3;
    }
    getGridOptions() {
      return { columns: 12, min_columns: 6, rows: 'auto' };
    }

    _clear() {
      this._generation++;
      Object.values(this._timers).forEach(clearTimeout);
      this._timers = {};
      this._code = '';
      const entry = this.shadowRoot.querySelector('.entry');
      if (entry) entry.value = '';
      this._busy = false;
      this._target = null;
      this._pad = false;
    }
    _resetView(target = null) {
      this._clear();
      this._target = target;
      this._view = null;
      this._update();
    }
    _modes() {
      const flags = this.panel.attributes.supported_features;
      return Object.keys(MODES).filter(
        (id) =>
          this.c['show_' + id] &&
          (this.c['arm_' + id + '_script'] ||
            flags == null ||
            flags & MODES[id][0]),
      );
    }
    _update() {
      if (!this.c || !this._hass || !this.isConnected) return;
      const panel = this.panel;
      const state = panel?.state;
      const a = panel?.attributes || {};
      const view = JSON.stringify([
        state,
        a.code_format,
        a.code_arm_required,
        a.supported_features,
      ]);
      if (this._view !== view) {
        if (this._view !== null && this._view !== undefined) this._clear();
        this._view = view;
        this._build(state, a);
      }
      if (!panel) return;
      const info = STATES[state] || UNKNOWN_STATE;
      const root = this.shadowRoot;
      root.querySelector('.state-icon').setAttribute('icon', info.icon);
      root
        .querySelector('.header .badge')
        .style.setProperty(
          '--state-color',
          state === 'disarmed'
            ? this.c.ready_color
            : state.startsWith('armed_')
              ? this.c.armed_color
              : info.color,
        );
      let label = info.label;
      try {
        label = this._hass.formatEntityState?.(panel) || label;
      } catch {
        /* fallback */
      }
      root.querySelector('.state').textContent = label;
    }

    _build(state, a) {
      const root = this.shadowRoot;
      const c = this.c;
      const ready = state === 'disarmed';
      const active =
        !ready && Object.hasOwn(STATES, state) && state !== 'disarming';
      const modes = ready ? this._modes() : [];
      const count = modes.length;
      const inline = count > 0 && count <= 2;
      const interactive = c.state_tap_action !== 'none';
      const headerTag = interactive ? 'button' : 'div';
      root.innerHTML = `<style>${STYLE}
      @container (min-width: ${c.inline_min_width}px) {
        .disarmed-row.auto { grid-template-columns:minmax(0,1fr) repeat(var(--count),96px); }
        .disarmed-row.auto .header { grid-column:auto; }
      }
    </style><ha-card><${headerTag} class="header">
      <span class="badge"><ha-icon class="state-icon"></ha-icon></span>
      <span class="titles" aria-live="polite"><span class="state"></span><br><span class="name"></span></span>
    </${headerTag}><div class="feedback" role="status" hidden></div></ha-card>`;
      const card = root.querySelector('ha-card');
      if (!state) {
        card.textContent = 'Entity not found: ' + c.entity;
        return;
      }
      const header = card.querySelector('.header');
      if (interactive) {
        header.type = 'button';
        header.title = stateActions[c.state_tap_action];
        header.onclick = () => {
          if (this._code || this._target) this._resetView();
          const detail = { entityId: c.entity };
          if (c.state_tap_action === 'history') detail.tab = 'history';
          this.dispatchEvent(new CustomEvent('hass-more-info', {
            bubbles: true, composed: true, detail,
          }));
        };
      }
      if (c.show_name) header.querySelector('.name').textContent = c.name;
      else header.querySelector('.name').hidden = true;
      const feedback = card.querySelector('.feedback');
      const add = (cls) => {
        const el = document.createElement('div');
        el.className = cls;
        card.insertBefore(el, feedback);
        return el;
      };
      const button = (parent, cls, label, click) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = cls;
        el.textContent = label;
        el.onclick = click;
        parent.append(el);
        return el;
      };
      const props = {
        radius: c.radius + 'px',
        accent: c.accent_color,
        tint: c.armed_background,
        armed: c.armed_color,
        count,
        columns: count === 1 ? 1 : 2,
      };
      if (c.keypad_height) props['wall-key-height'] = c.keypad_height + 'px';
      if (c.arm_height) props['wall-arm-height'] = c.arm_height + 'px';
      for (const [k, v] of Object.entries(props))
        card.style.setProperty('--' + k, v);
      if (c.density === 'compact') card.classList.add('compact');

      const policyFor = (id) => {
        if (c['arm_' + id + '_script']) return 'omit';
        const override = c['arm_' + id + '_code'];
        const policy = override === 'inherit' ? c.arm_code : override;
        if (policy !== 'auto') return policy;
        return (a.code_arm_required ?? Boolean(a.code_format)) ? 'prompt' : 'omit';
      };
      let armRow;
      if (ready && !this._target) {
        const first = modes.some(id => policyFor(id) === 'keypad_first');
        if (!first) card.classList.add(
          'disarmed',
          c.disarmed_surface === 'card' ? 'card-surface' : 'transparent',
        );
        const row = add(
          'disarmed-row ' + (inline && !first ? c.disarmed_layout : 'stacked'),
        );
        if (first) armRow = row;
        else row.append(header);
        for (const id of modes) {
          const prefix = 'arm_' + id;
          const policy = policyFor(id);
          const activate = () => {
            if (policy === 'prompt' && !first) this._resetView(id);
            else this._send(id, policy !== 'omit');
          };
          const b = button(row, 'arm', '', activate);
          b.dataset.arm = id;
          if (first && policy !== 'omit') b.dataset.needsCode = '';
          b.innerHTML = '<span class="badge"><ha-icon></ha-icon></span>';
          b.querySelector('ha-icon').setAttribute('icon', c[prefix + '_icon']);
          b.append(c[prefix + '_label']);
          if (first && policy === 'omit') {
            const hint = document.createElement('small');
            hint.textContent = c[prefix + '_script'] ? 'Run script' : 'No code';
            b.append(hint);
          }
          if (c[prefix + '_hold']) this._holdArm(b, activate);
        }
        if (!count) this._message('No enabled arm modes are available.');
        if (!first) return;
      }
      if (!active && !ready) return;
      card.classList.add('armed');
      if (!ready && c.red_when_armed) card.classList.add('red');
      if (state === 'triggered' && c.pulse) card.classList.add('triggered');
      const target = this._target || 'disarm';
      const label = ready ? c['arm_' + target + '_label'] : c.disarm_label;
      const override = c['disarm_' + state.replace(/^armed_/, '') + '_code'];
      const disarmCode = !override || override === 'inherit' ? c.disarm_code : override;
      if (!ready && (disarmCode === 'omit' || (disarmCode === 'auto' && !a.code_format))) {
        const row = add(this._target ? 'actions' : 'keypad');
        if (this._target) {
          button(row, 'cancel', c.cancel_label, () => this._resetView());
          this._message('Confirm disarm');
          this._idle();
        }
        button(
          row,
          'key disarm' + (this._target ? '' : ' wide'),
          this._target ? 'Confirm' : label,
          () => {
            if (c.confirm_disarm && !this._target) this._resetView('disarm');
            else this._send('disarm');
          },
        );
        return;
      }

      this._pad = true;
      if (ready && !armRow) add('intent').textContent = label;
      if (a.code_format && a.code_format !== 'number') {
        const entry = document.createElement('input');
        entry.type = 'password';
        entry.className = 'entry';
        entry.autocomplete = 'off';
        entry.maxLength = c.max_length;
        entry.placeholder = c.prompt;
        entry.setAttribute('aria-label', c.prompt);
        card.insertBefore(entry, feedback);
        entry.oninput = () => {
          this._code = entry.value;
          this._changed();
        };
        entry.onkeydown = (e) => {
          if (!armRow && e.key === 'Enter' && !e.isComposing && !e.repeat) {
            e.preventDefault();
            this._send(target);
          }
        };
        if (!armRow) button(add('keypad'), 'key disarm wide', label, () =>
          this._send(target),
        );
      } else {
        add('display');
        const grid = add('keypad');
        for (const d of '123456789<0') {
          const b = button(grid, 'key', d, () => {
            if (d === '<') this._code = this._code.slice(0, -1);
            else if (this._code.length < c.max_length) this._code += d;
            this._changed();
          });
          b.dataset.key = d;
          if (d === '<') {
            b.innerHTML = '<ha-icon icon="mdi:backspace-outline"></ha-icon>';
            b.setAttribute('aria-label', 'Delete digit. Hold to clear.');
            b.onpointerdown = () => {
              clearTimeout(this._timers.hold);
              this._timers.hold = setTimeout(() => {
                this._code = '';
                this._changed();
              }, c.hold_ms);
            };
            b.onpointerup =
              b.onpointercancel =
              b.onpointerleave =
                () => clearTimeout(this._timers.hold);
          }
        }
        if (armRow) button(grid, 'key', 'C', () => {
          this._code = '';
          this._changed();
        }).setAttribute('aria-label', 'Clear code');
        else button(grid, 'key disarm', label, () => this._send(target));
      }
      if (armRow) card.insertBefore(armRow, feedback);
      else if (ready) {
        button(card, 'cancel', c.cancel_label, () => this._resetView());
        this._idle();
      }
      this._display();
    }
    _holdArm(b, activate) {
      const duration = this.c.arm_hold_ms;
      b.classList.add('hold');
      b.style.setProperty('--duration', duration + 'ms');
      if (this.c.show_hold_text) {
        const hint = document.createElement('small');
        hint.textContent = 'Hold';
        b.append(hint);
      } else {
        b.setAttribute('aria-description', 'Press and hold to activate');
      }
      b.onclick = null;
      b.oncontextmenu = (e) => e.preventDefault();
      const cancel = () => {
        if (!b.classList.contains('holding')) return;
        clearTimeout(this._timers.arm);
        delete this._timers.arm;
        b.classList.remove('holding');
      };
      const start = () => {
        if (this._timers.arm || this._busy) return;
        b.classList.add('holding');
        this._timers.arm = setTimeout(() => {
          cancel();
          if (b.isConnected && document.hasFocus()) activate();
        }, duration);
      };
      b.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
        start();
      };
      b.onpointerup = b.onpointerleave = b.onpointercancel = b.onblur = cancel;
      b.onkeydown = (e) => {
        if (e.key !== ' ' && e.key !== 'Enter') return;
        e.preventDefault();
        if (!e.repeat) start();
      };
      b.onkeyup = cancel;
    }
    _idle() {
      clearTimeout(this._timers.idle);
      this._timers.idle = setTimeout(
        () => this._resetView(),
        this.c.idle_seconds * 1000,
      );
    }
    _changed() {
      this._message('');
      this._haptic('light');
      this._idle();
      this._display();
    }
    _display() {
      const display = this.shadowRoot.querySelector('.display');
      if (display) {
        display.textContent = this._code
          ? '●'.repeat(this._code.length)
          : this.c.prompt;
        display.className = 'display ' + (this._code ? 'code' : 'empty');
      }
      const submit = this.shadowRoot.querySelector('.disarm');
      for (const b of this.shadowRoot.querySelectorAll('[data-needs-code]'))
        b.disabled = this._busy || !this._code;
      if (submit) submit.disabled = this._busy || (this._pad && !this._code);
    }
    _message(text) {
      const feedback = this.shadowRoot.querySelector('.feedback');
      feedback.hidden = !text;
      feedback.textContent = text;
    }
    _haptic(detail) {
      if (this.c.haptics)
        this.dispatchEvent(
          new CustomEvent('haptic', { detail, bubbles: true, composed: true }),
        );
    }
    _send(target, useCode = this._pad) {
      if (this._busy || !this.isConnected || (useCode && !this._code)) return;
      const disarm = target === 'disarm';
      const script = !disarm && this.c['arm_' + target + '_script'];
      const data = { entity_id: script || this.c.entity };
      if (useCode && !script && this._code) data.code = this._code;
      const pending = disarm ? null : this._target;
      this._clear();
      this._busy = true;
      const generation = this._generation;
      this._display();
      this.shadowRoot
        .querySelectorAll('input,button')
        .forEach((el) => (el.disabled = true));
      this._message(disarm ? 'Disarming…' : 'Arming…');
      this._haptic('medium');
      const fail = (error) => {
        if (generation !== this._generation) return;
        const missingCode = !disarm && !script && !data.code &&
          /arming requires a code/i.test(error?.message || String(error));
        if (missingCode) {
          this._resetView(target);
          this._message('This panel requires a code to arm.');
          return;
        }
        this._resetView(pending);
        this._message(disarm ? 'Disarm not confirmed' : 'Arm not confirmed');
        this._haptic('failure');
        this._timers.error = setTimeout(
          () => this._message(''),
          this.c.error_ms,
        );
      };
      // A resolved call does not prove the panel accepted the code.
      this._timers.wait = setTimeout(fail, this.c.wait_seconds * 1000);
      try {
        const request = script
          ? this._hass.callService('script', 'turn_on', data)
          : this._hass.callService(
              'alarm_control_panel',
              disarm ? 'alarm_disarm' : 'alarm_arm_' + target,
              data,
            );
        Promise.resolve(request).catch(fail);
      } catch (error) {
        fail(error);
      }
    }
  }

  const hints = {
    Alarm:
      'The alarm state is the status at the top of the card, such as Disarmed or Armed Home.',
    'Arming and disarming':
      'To keep the keypad visible while disarmed, choose “Show keypad first”. These defaults apply to all modes unless you change a mode below. Text codes use a password field.',
    Layout:
      'Auto uses the card width. Three or more modes always stack. Blank heights follow spacing.',
    Appearance:
      'Choose a dark background for white keypad text. Theme overrides may take precedence.',
    'Keypad and feedback':
      'Codes stay out of the dashboard configuration. Haptics depend on the device.',
  };
  class AlarmEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.inputs = {};
    }
    set hass(value) {
      const previous = this._hass;
      this._hass = value;
      if (
        !previous ||
        previous.entities !== value.entities ||
        previous.states !== value.states
      ) {
        const ids = Object.keys(value.states).filter((id) =>
          /^(alarm_control_panel|script)\./.test(id),
        );
        const signature = JSON.stringify(
          ids.map((id) => [id, value.states[id].attributes.friendly_name]),
        );
        if (signature !== this._signature) this._options();
        this._signature = signature;
        this._explainDefaults();
      }
    }
    setConfig(config) {
      this.config = { ...config };
      if (!this.inputs.entity) this._build();
      for (const key of Object.keys(fields)) this._sync(key);
      this._explainDefaults();
    }
    _explainDefaults() {
      if (!this.inputs.entity) return;
      const a = this._hass?.states[this.config.entity]?.attributes;
      const entry = a?.code_format && a.code_format !== 'number' ? 'password field' : 'keypad';
      for (const action of ['arm', 'disarm']) {
        const field = this.inputs[action + '_code'];
        const arm = action === 'arm';
        const needsCode = arm ? (a?.code_arm_required ?? !!a?.code_format) : !!a?.code_format;
        const behavior = needsCode ? (arm ? entry + ' after mode selection' : entry) : 'button only';
        const auto = field.querySelector('[value="auto"]');
        const caption = a ? 'Panel default · ' + behavior : 'Follow the alarm panel';
        if (auto.text !== caption) auto.text = caption;
        for (const id of Object.keys(MODES)) {
          const mode = this.inputs[action + '_' + id + '_code'];
          const script = arm && this.config['arm_' + id + '_script'];
          mode.disabled = !!script;
          const inherited = 'Default · ' + (field.value === 'auto' ? behavior : field.selectedOptions[0].text);
          if (mode.options[0].text !== inherited) mode.options[0].text = inherited;
          mode.title = script ? 'This script runs without a code' : '';
        }
      }
    }
    _options() {
      if (!this._hass) return;
      for (const domain of ['alarm_control_panel', 'script']) {
        const options = Object.keys(this._hass.states)
          .filter((k) => k.startsWith(domain + '.'))
          .sort();
        for (const [key, el] of Object.entries(this.inputs)) {
          if (fields[key][1] !== domain) continue;
          el.replaceChildren(
            new Option(
              domain === 'script' ? 'Use panel action' : 'Choose a panel',
              '',
            ),
          );
          for (const id of options) {
            const name = this._hass.states[id].attributes.friendly_name;
            el.add(new Option(name ? name + ' · ' + id : id, id));
          }
          this._sync(key);
        }
      }
    }
    _sync(key) {
      const el = this.inputs[key];
      const value = this.config[key] ?? fields[key][2] ?? '';
      if (el.type === 'checkbox') el.checked = value;
      else {
        if (
          el.tagName === 'SELECT' &&
          value &&
          ![...el.options].some((o) => o.value === value)
        )
          el.add(new Option('Unavailable · ' + value, value));
        if (el.value !== String(value)) el.value = value;
      }
    }
    _commit(key, reset) {
      const el = this.inputs[key];
      const value =
        el.type === 'checkbox'
          ? el.checked
          : el.type === 'number'
            ? el.valueAsNumber
            : el.value.trim();
      const remove = reset || (el.value === '' && el.type !== 'checkbox');
      if (remove && key === 'entity') {
        this._sync(key);
        return;
      }
      el.setCustomValidity('');
      try {
        if (!remove) validate(key, value);
      } catch (e) {
        el.setCustomValidity(e.message);
        el.reportValidity();
        return;
      }
      const config = { ...this.config };
      if (remove) delete config[key];
      else config[key] = value;
      this.config = config;
      this._sync(key);
      this._explainDefaults();
      this.dispatchEvent(
        new CustomEvent('config-changed', {
          detail: { config },
          bubbles: true,
          composed: true,
        }),
      );
    }
    _build() {
      this.shadowRoot.innerHTML = `<style>
      :host {display:block;color:var(--primary-text-color);font-size:14px}
      details {border:1px solid var(--divider-color,#9996);border-radius:14px;margin:10px 0;padding:0 14px}
      summary {font-weight:600;cursor:pointer;font-size:16px;padding:16px 0}
      p {margin:0 0 14px;color:var(--secondary-text-color);line-height:1.45}
      section {display:flex;align-items:center;margin-bottom:14px;gap:6px}
      label {flex:1;min-width:0;display:grid;gap:5px}
      label.small {display:flex;justify-content:space-between;align-items:center;cursor:pointer}
      input,select,button {box-sizing:border-box;color:inherit;font:inherit;accent-color:var(--primary-color);
        background:var(--card-background-color,Canvas);border:1px solid var(--divider-color,#9998);
        border-radius:8px;min-height:42px;width:100%;min-width:0;padding:8px}
      input[type=checkbox] {width:22px;cursor:pointer}
      input[type=color] {width:70px;padding:3px;cursor:pointer}
      button {width:40px;cursor:pointer;align-self:end;font-size:20px;border:none;background:transparent}
      button:hover {background:var(--secondary-background-color,#9992)}
      :focus-visible {outline:2px solid var(--primary-color,#2884cf)}
    </style>`;
      for (const [title, specs] of Object.entries(groups)) {
        const group = document.createElement('details');
        group.open = title === 'Alarm' || title === 'Arming and disarming';
        group.innerHTML = '<summary></summary><p></p>';
        group.querySelector('summary').textContent = title;
        group.querySelector('p').textContent =
          hints[title] ||
          'Use the defaults above or change this mode only. A script replaces the arm action and skips code entry.';
        this.shadowRoot.append(group);
        for (const [key, [label, type, , min, max]] of Object.entries(specs)) {
          const row = document.createElement('section');
          const wrap = document.createElement('label');
          wrap.textContent = label;
          if (['color', 'checkbox'].includes(type)) wrap.className = 'small';
          const select =
            Array.isArray(type) ||
            ['alarm_control_panel', 'script'].includes(type);
          const el = document.createElement(select ? 'select' : 'input');
          if (Array.isArray(type)) {
            const arming = key.startsWith('arm_');
            const names = key === 'state_tap_action' ? stateActions : key.endsWith('_code') ? {
              inherit: 'Use card default',
              auto: 'Follow the alarm panel',
              keypad_first: 'Show keypad first, then choose a mode',
              prompt: arming ? 'Choose a mode, then enter a code' : 'Show keypad to disarm',
              omit: arming ? 'Arm with a button, no code' : 'Disarm with a button, no code',
            } : {};
            for (const item of type)
              el.add(new Option(names[item] || item[0].toUpperCase() + item.slice(1), item));
          } else if (!select) el.type = type === 'icon' ? 'text' : type;
          if (type === 'number') {
            el.min = min;
            el.max = max;
            el.placeholder = min + '–' + max;
          }
          el.name = key;
          el.oninput = () => el.setCustomValidity('');
          el.onchange = () => this._commit(key, false);
          this.inputs[key] = el;
          wrap.append(el);
          row.append(wrap);
          if (key !== 'entity') {
            const reset = document.createElement('button');
            reset.type = 'button';
            reset.title = 'Reset ' + label;
            reset.setAttribute('aria-label', reset.title);
            reset.textContent = '↺';
            reset.onclick = () => this._commit(key, true);
            row.append(reset);
          }
          group.append(row);
        }
      }
      this._options();
    }
  }

  for (const [tag, cls] of [
    ['wall-alarm-card-editor', AlarmEditor],
    ['wall-alarm-card', WallAlarmCard],
  ]) {
    if (!customElements.get(tag)) customElements.define(tag, cls);
  }
  window.customCards = window.customCards || [];
  if (!window.customCards.some((item) => item.type === 'wall-alarm-card')) {
    window.customCards.push({
      type: 'wall-alarm-card',
      name: 'Wall Alarm Card',
      description:
        'Responsive alarm controls with a masked keypad for wall displays and phones.',
      preview: true,
    });
  }
  console.info('Wall Alarm Card v' + CARD_VERSION);
})();
