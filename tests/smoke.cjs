// Browser smoke test. Needs Playwright on NODE_PATH and Google Chrome installed.
// Run: node tests/smoke.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const root = path.join(__dirname, '..');
const types = {html:'text/html', css:'text/css', js:'text/javascript', svg:'image/svg+xml', woff2:'font/woff2'};

async function open(browser, options = {}) {
  const context = await browser.newContext({viewport:{width:1440,height:900}, ...options});
  await context.grantPermissions(['clipboard-read','clipboard-write'], {origin:'http://localhost'});
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', e => page.problems.push(e.message));
  page.on('console', m => m.type() === 'error' && page.problems.push(m.text()));
  // Serve the files from disk, so the test needs no web server.
  await page.route('http://localhost/**', route => {
    const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    const file = path.join(root, name);
    if (!fs.existsSync(file)) return route.fulfill({status:404});
    return route.fulfill({contentType:types[name.split('.').pop()], body:fs.readFileSync(file)});
  });
  await page.goto('http://localhost/');
  await page.addStyleTag({content:'html{scroll-behavior:auto!important}'});
  return page;
}
const text = (page, selector) => page.locator(selector).innerText();
const waitText = (page, selector, pattern) => page.waitForFunction(
  ([s, p]) => new RegExp(p).test(document.querySelector(s).textContent), [selector, pattern], {timeout:12000});

const tests = {
  async 'flood is detected, explained, then blocked'(browser) {
    const page = await open(browser);
    await page.evaluate(() => {
      window.order = [];
      document.querySelectorAll('.sequence li').forEach(li => new MutationObserver(() => {
        const name = li.querySelector('b').textContent;
        if (li.dataset.on === 'true' && !order.includes(name)) order.push(name);
      }).observe(li, {attributes:true}));
    });
    await page.click('#launch');
    assert.equal(await page.isDisabled('#launch'), true);
    await waitText(page, '#blocked', '[1-9]');
    assert.deepEqual(await page.evaluate(() => order), ['Detect','Explain','Block']);
    await waitText(page, '#launch', 'again');
    assert.equal(await page.isDisabled('#launch'), false);
    return page;
  },
  async 'reduced motion shows the outcome at once'(browser) {
    const page = await open(browser, {reducedMotion:'reduce'});
    assert.equal(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length), 0);
    await page.click('#launch');
    assert.equal(await text(page, '#blocked'), '26');
    assert.equal(await text(page, '#heroScore'), '0.969');
    await page.click('#siteMotion');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('motion-off')), false);
    return page;
  },
  async 'simulator, traffic, sliders and block demo'(browser) {
    const page = await open(browser);
    await page.click('[data-speed="2"]');
    await page.click('[data-scenario=synflood]');
    await waitText(page, '#decisionTitle', 'Source blocked');
    assert.equal(await text(page, '#simScoreVal'), '0.969');
    assert.match(await page.textContent('#simLog'), /Driver.*Audit log/s);
    await page.click('#simPlay');
    const paused = await text(page, '#simClock');
    await page.waitForTimeout(1200);
    assert.equal(await text(page, '#simClock'), paused);
    await page.click('#simReset');
    assert.equal(await text(page, '#simClock'), 'Window 1 of 8');
    const results = new Set();
    for (const button of await page.locator('.patterns button').all()) {
      await button.click();
      results.add(await text(page, '#trafficResult'));
    }
    assert.equal(results.size, 3);
    for (const kind of ['allowed','alerted','blocked']) {
      await page.click(`[data-filter=${kind}]`);
      const rows = page.locator('#packetLog li');
      assert.ok(await rows.count());
      assert.equal(await page.locator(`#packetLog li:not(.${kind})`).count(), 0);
      await rows.first().locator('button').press('Enter');
      assert.match(await page.textContent('#packetDetail'), new RegExp(kind, 'i'));
    }
    const seen = [];
    for (const [flows, syn] of [['min','min'],['max','max']]) {
      await page.evaluate(([f, s]) => {
        for (const [id, end] of [['sliderFlows',f],['sliderSyn',s]]) {
          const input = document.getElementById(id);
          input.value = input[end];
          input.dispatchEvent(new Event('input', {bubbles:true}));
        }
      }, [flows, syn]);
      seen.push(await page.getAttribute('#dynamicVerdict', 'class'));
    }
    assert.deepEqual(seen, ['safe','threat']);
    await page.click('.modes [data-mode=block]');
    assert.match(await text(page, '#blockNote'), /drops the attack/);
    await page.click('.modes [data-mode=safe]');
    assert.match(await text(page, '#blockNote'), /still passes/);
    return page;
  },
  async 'fleet, audit log, exports, questions and copy'(browser) {
    const page = await open(browser);
    await page.click('#fleetBroadcastBtn');
    await waitText(page, '#fleetBroadcastBtn', 'again');
    await page.click('#verifyChainBtn');
    await waitText(page, '#auditVerificationResult', 'All 3 .* unchanged');
    await page.click('#tamperBtn');
    await page.click('#verifyChainBtn');
    await waitText(page, '#auditVerificationResult', 'breaks at entry 2');
    assert.equal(await page.locator('.site[data-state=blocked]').count(), 4);
    for (const cell of await page.locator('.technique-cell').all()) {
      await cell.click();
      assert.ok((await text(page, '#techniqueNote')).includes(await cell.locator('b').innerText()));
    }
    await page.click('.technique-cell[data-run=mirai]');
    await page.click('#techniqueNote a');
    assert.equal(await page.getAttribute('[data-scenario=mirai]', 'aria-pressed'), 'true');
    const samples = {cef:/EdgeIPS/, syslog:/^<130>1/, stix:/"indicator"/, openapi:/^openapi/};
    for (const [id, pattern] of Object.entries(samples)) {
      await page.click(`[data-siem=${id}]`);
      assert.match(await text(page, '#siemCodePreview'), pattern);
      await page.click('[data-copy="#siemCodePreview"]');
      assert.match(await page.evaluate(() => navigator.clipboard.readText()), pattern);
      for (const field of await page.locator('#siemFields button').all()) {
        await field.click();
        assert.equal(await page.locator('#siemCodePreview mark.on').count(), 1);
      }
    }
    for (const question of await page.locator('.faq-question').all()) {
      await question.click();
      assert.equal(await question.getAttribute('aria-expanded'), 'true');
    }
    await page.click('#copyDockerBtn');
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /docker compose up -d/);
    return page;
  },
  async 'each scenario ends in the right decision'(browser) {
    const page = await open(browser, {reducedMotion:'reduce'});
    const expected = {normal:'Traffic looks normal', portscan:'Source blocked', synflood:'Source blocked', udpflood:'Source blocked', mirai:'Source blocked', slow:'Alert raised'};
    const stories = new Set();
    for (const [id, title] of Object.entries(expected)) {
      await page.click(`[data-scenario=${id}]`);
      assert.equal(await text(page, '#decisionTitle'), title, id);
      stories.add(await text(page, '#simAfter'));
    }
    assert.equal(stories.size, 6);
    // First window that blocks: at once above 0.95, or on the third alert. The learned check never blocks.
    assert.deepEqual(await page.evaluate(() => Object.fromEntries(Object.entries(iotguardSimulator.scenarios)
      .map(([id, run]) => [id, iotguardSimulator.judge(run, 8).at ?? null]))),
      {normal:null, portscan:4, synflood:2, udpflood:2, mirai:2, slow:null});
    return page;
  },
  async 'pipeline follows the scroll and its buttons'(browser) {
    const page = await open(browser, {viewport:{width:1440,height:900}});
    for (const i of [3,5,1]) {
      if (i === 3) await page.evaluate(() => document.querySelector('.theatre').scrollIntoView({behavior:'instant'}));
      await page.click(`.rail [data-stage="${i}"]`);
      await page.waitForFunction(i => document.querySelector('.stage.current').id === 'stage' + i, i);
      assert.equal(await page.locator('.stage:visible').count() >= 1, true);
    }
    return page;
  },
  async 'terminal answers every command'(browser) {
    const page = await open(browser);
    for (const name of ['help','status','simulate','fleet','audit','test','results','mitre','ebpf']) {
      await page.fill('#cliInput', 'clear');
      await page.press('#cliInput', 'Enter');
      await page.fill('#cliInput', name);
      await page.press('#cliInput', 'Enter');
      await waitText(page, '#cliOutput', '\\S{3}[\\s\\S]{20}');
      assert.doesNotMatch(await text(page, '#cliOutput'), /not found|unknown/i, name);
    }
    return page;
  },
  async 'phone layout, menu and keyboard'(browser) {
    const page = await open(browser, {viewport:{width:360,height:740}});
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'skip');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
    await page.click('#hamburgerBtn');
    await page.locator('#mobileDrawer a[href="#benchmarks"]').click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#benchmarks').getBoundingClientRect().top) < 140);
    assert.equal(await page.evaluate(() => document.querySelector('#mobileDrawer').classList.contains('open')), false);
    return page;
  },
  async 'every page link has a target'(browser) {
    const page = await open(browser);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')]
      .map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.querySelector(h))), []);
    return page;
  }
};

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  const results = await Promise.all(Object.entries(tests).map(async ([name, run]) => {
    try {
      const page = await run(browser);
      assert.deepEqual(page.problems, []);
      console.log('ok   ' + name);
      return true;
    } catch (error) {
      console.log('FAIL ' + name + '\n     ' + error.message.split('\n').slice(0, 8).join('\n     '));
      return false;
    }
  }));
  await browser.close();
  process.exitCode = results.every(Boolean) ? 0 : 1;
})();
