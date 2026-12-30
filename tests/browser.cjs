const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve('docs/demo.html')).href);
    await page.evaluate(() => {
      const check = (value, desc) => {
        if (!value) throw Error(desc);
      };
      const root = card.shadowRoot;
      const find = (s) => root.querySelector(s);
      const press = (s) => {
        check(find(s), s);
        find(s).click();
      };
      const state = (s) => {
        pick.value = s;
        refresh();
      };
      const base = { entity, type: 'custom:wall-alarm-card' };
      check(
        card.constructor.getConfigElement().localName === editor.localName,
        'visual editor',
      );
      check(
        card.constructor.getStubConfig(card._hass).entity === entity,
        'picker',
      );
      check(find('[data-arm=home]'), 'default');
      press('[data-arm=home]');
      check(pick.value === 'armed_home', 'home');
      check(find('.disarm').disabled, 'no blank codes');
      press('[data-key="0"]');
      press('[data-key="2"]');
      check(find('.display').textContent === '●●', 'mask');
      press('[data-key="<"]');
      check(find('.display').textContent === '●', 'delete');
      press('.disarm');
      check(pick.value === 'disarmed', 'back');
      required.checked = true;
      refresh();
      press('[data-arm=away]');
      press('.cancel');
      check(find('[data-arm=away]'), 'cancel');
      press('[data-arm=away]');
      press('[data-key="3"]');
      press('.disarm');
      check(pick.value === 'armed_away', 'arm challenge');
      format.value = 'text';
      refresh();
      const entry = find('input');
      check(entry.type === 'password', 'text mask');
      entry.value = 'test';
      entry.dispatchEvent(new Event('input'));
      press('.disarm');
      check(pick.value === 'disarmed', 'text submit');
      format.value = '';
      state('pending');
      press('.disarm');
      check(find('.cancel') && pick.value === 'pending', 'confirmation');
      press('.disarm');
      check(pick.value === 'disarmed', 'confirmed');
      for (const s of ['unknown', 'unavailable', 'disarming']) {
        state(s);
        check(!find('button:not(.header)'), 'disabled ' + s);
      }
      card.setConfig({ entity: 'alarm_control_panel.missing' });
      check(
        !find('button') && root.textContent.includes('Entity not found'),
        'missing entity',
      );
      state('disarmed');
      apply({ ...base, grid_options: { columns: 12 } });
      let events = 0;
      editor.addEventListener('config-changed', (e) => {
        events++;
        check(
          e.detail.config.grid_options.columns === 12,
          'retain dashboard keys',
        );
      });
      for (const [k, el] of Object.entries(editor.inputs)) {
        if (el.type === 'checkbox') el.checked = !el.checked;
        else if (el.type === 'number') el.value = el.min;
        else if (el.tagName === 'SELECT')
          el.selectedIndex = el.options.length - 1;
        else if (el.type === 'color') el.value = '#446688';
        else el.value = k.endsWith('_icon') ? 'mdi:bell' : '<i>Test</i>';
        el.dispatchEvent(new Event('change'));
        check(editor.config[k] !== undefined, 'edit ' + k);
        if (k !== 'entity')
          el.closest('section').querySelector('button').click();
        if (k !== 'entity') check(!(k in editor.config), 'reset ' + k);
      }
      check(
        events === Object.keys(editor.inputs).length * 2 - 1,
        'all editor events',
      );
      check(Object.keys(editor.inputs).length === 66, 'all 66 options present');
      apply({ ...base, arm_home_script: 'script.demo' });
      press('[data-arm=home]');
      check(notice.textContent.includes('script.turn_on'), 'script');
      required.checked = false;
      format.value = 'number';
      state('disarmed');
      apply({ ...base, arm_code: 'keypad_first', arm_home_code: 'omit' });
      check(find('.display') && !find('.history'), 'keypad visible without history icon');
      check(find('[data-arm=away]').disabled && !find('[data-arm=home]').disabled, 'mixed modes');
      let sent;
      card._hass.callService = (...args) => { sent = args; };
      required.checked = true;
      refresh();
      card._hass.callService = (...args) => { sent = args; };
      for (const key of ['arm_code', 'arm_home_code'])
        check(!editor.inputs[key].querySelector('[value=omit]').disabled, 'allow override ' + key);
      check(find('[data-arm=home] small').textContent === 'No code', 'identify button-only mode');
      press('[data-arm=home]');
      check(sent[1] === 'alarm_arm_home' && !('code' in sent[2]), 'explicit override wins');
      card.setConfig({ ...base, arm_code: 'omit' });
      press('[data-arm=away]');
      check(sent[1] === 'alarm_arm_away' && !('code' in sent[2]), 'global override wins');
      card.setConfig({ ...base, arm_code: 'keypad_first' });
      press('[data-key="0"]');
      press('[data-key="2"]');
      press('[data-arm=home]');
      check(sent[2].code === '02', 'required panel receives shared keypad digits');
      required.checked = false;
      refresh();
      card.setConfig({ ...base, arm_code: 'keypad_first', arm_home_code: 'omit' });
      card._hass.callService = (...args) => { sent = args; };
      press('[data-key="0"]');
      press('[data-arm=home]');
      check(sent[1] === 'alarm_arm_home' && !('code' in sent[2]), 'omit ignores typed code');
      card.setConfig({ ...base, arm_code: 'keypad_first' });
      press('[data-key="0"]');
      press('[data-arm=away]');
      check(sent[1] === 'alarm_arm_away' && sent[2].code === '0', 'keypad first');
      format.value = '';
      apply({ ...base, disarm_code: 'prompt' });
      state('armed_home');
      check(find('.display'), 'force disarm keypad');
      format.value = 'number';
      state('disarmed');
      apply({ ...base, arm_home_code: 'prompt', arm_away_code: 'omit',
        disarm_away_code: 'omit', arm_code: 'prompt' });
      press('[data-arm=home]');
      press('[data-key="1"]');
      let history;
      card.addEventListener('hass-more-info', e => history = e.detail, { once: true });
      press('.state');
      check(history.entityId === entity && history.tab === 'history' && !card._code, 'history');
      press('[data-arm=away]');
      check(pick.value === 'armed_away' && !find('.display'), 'code-free away');
      press('.disarm');
      check(find('.cancel'), 'confirm code-free disarm');
      apply({ ...base, state_tap_action: 'none' });
      let details;
      card.addEventListener('hass-more-info', e => details = e.detail, { once: true });
      press('[data-key="2"]');
      press('.state');
      check(!details && !find('button.header') && card._code === '2', 'inert state');
      apply({ ...base, state_tap_action: 'entity' });
      press('[data-key="3"]');
      press('.state');
      check(details.entityId === entity && !('tab' in details) && !card._code, 'entity details');
      state('disarmed');
      apply({
        ...base,
        show_night: true,
        show_vacation: true,
        show_custom_bypass: true,
      });
      for (const mode of ['night', 'vacation', 'custom_bypass']) {
        press('[data-arm=' + mode + ']');
        check(pick.value === 'armed_' + mode, mode);
        state('disarmed');
      }
      const panel = card.panel;
      card.hass = {
        states: {
          [entity]: {
            ...panel,
            attributes: { ...panel.attributes, supported_features: 1 },
          },
        },
      };
      check(!find('[data-arm=away]'), 'unsupported');
      apply(base);
      state('triggered');
      press('[data-key="1"]');
      card.remove();
      document.querySelector('aside').append(card);
      check(
        !card._code && find('.display').textContent === 'Enter code',
        'reconnect',
      );
      let invalid = false;
      try {
        card.setConfig({ ...base, keypad_height: 10 });
      } catch {
        invalid = true;
      }
      check(invalid, 'range validation');
    });
    await page.evaluate(async () => {
      card._hass.callService = async () => {
        throw Error('Simulated rejection');
      };
      const root = card.shadowRoot;
      root.querySelector('[data-key="4"]').click();
      root.querySelector('.disarm').click();
      await Promise.resolve();
      if (
        card._code ||
        root.querySelector('.feedback').textContent !== 'Disarm not confirmed'
      )
        throw Error('rejection handling');
      let reject;
      card._hass.callService = () =>
        new Promise((_, fail) => {
          reject = fail;
        });
      root.querySelector('[data-key="7"]').click();
      root.querySelector('.disarm').click();
      pick.value = 'disarmed';
      refresh();
      reject(Error('Late error'));
      await Promise.resolve();
      if (!root.querySelector('.feedback').hidden)
        throw Error('stale rejection');
      pick.value = 'triggered';
      refresh();
    });
    await page.clock.install();
    await page.evaluate(() => {
      pick.value = 'disarmed';
      refresh();
      card.setConfig({ entity, arm_home_hold: true });
    });
    const home = page.locator('[data-arm=home]');
    assert.equal(await home.locator('small').innerText(), 'HOLD');
    await page.evaluate(() =>
      card.setConfig({ entity, arm_home_hold: true, show_hold_text: false }),
    );
    assert.equal(await home.locator('small').count(), 0);
    assert.equal(await home.getAttribute('aria-description'), 'Press and hold to activate');
    await home.click();
    await page.clock.fastForward(1000);
    assert.equal(await page.evaluate(() => pick.value), 'disarmed');
    await home.hover();
    await page.mouse.down();
    await page.mouse.move(0, 0);
    await page.clock.fastForward(1000);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => pick.value), 'disarmed');
    await home.hover();
    await page.mouse.down();
    await page.clock.fastForward(1000);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => pick.value), 'armed_home');
    await page.evaluate(() => {
      window.calls = [];
      card.setConfig({ entity, idle_seconds: 5, wait_seconds: 3 });
      card._hass.callService = (...args) => {
        calls.push(args);
        return new Promise(() => {});
      };
      window.hit = (d) =>
        card.shadowRoot.querySelector('[data-key="' + d + '"]').click();
      hit(0);
    });
    await page.clock.fastForward(5100);
    assert.equal(await page.evaluate(() => card._code), '');
    await page.evaluate(() => {
      hit(0);
      hit(2);
      const submit = card.shadowRoot.querySelector('.disarm');
      submit.click();
      submit.click();
    });
    assert.deepEqual(await page.evaluate(() => calls), [
      [
        'alarm_control_panel',
        'alarm_disarm',
        { entity_id: 'alarm_control_panel.example', code: '02' },
      ],
    ]);
    await page.clock.fastForward(3100);
    assert.equal(
      await page.evaluate(
        () => card.shadowRoot.querySelector('.feedback').textContent,
      ),
      'Disarm not confirmed',
    );
    for (const width of [240, 320, 420, 560, 800]) {
      for (const mode of ['disarmed', 'armed_home', 'triggered']) {
        const overflow = await page.evaluate(
          ([width, mode]) => {
            card.style.width = width + 'px';
            pick.value = mode;
            refresh();
            const el = card.shadowRoot.querySelector('ha-card');
            return el.scrollWidth > el.clientWidth + 1;
          },
          [width, mode],
        );
        assert.ok(!overflow, mode + ' at ' + width);
      }
    }
    for (const surface of ['transparent', 'card']) {
      for (const width of [320, 344, 360, 400, 420]) {
        await page.evaluate(([width, surface]) => {
          card.style.width = width + 'px';
          pick.value = 'disarmed';
          refresh();
          card.setConfig({ entity, disarmed_layout: 'inline', disarmed_surface: surface });
          const row = card.shadowRoot.querySelector('.disarmed-row');
          const state = row.querySelector('.state');
          const buttons = row.querySelectorAll('.arm');
          if (state.getClientRects().length !== 1 || buttons.length !== 2 ||
              [...buttons].some(b => b.offsetTop !== row.querySelector('.header').offsetTop) ||
              row.scrollWidth > row.clientWidth)
            throw Error('Inline layout at ' + width + 'px: ' + state.textContent);
        }, [width, surface]);
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS · editor round trips, actions, masking, idle, timeout, states and widths',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
