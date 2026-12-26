// Demo data and controls for the IoTGuard page.
document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     1. WEB AUDIO API SYNTHESIZER (Cyber Sound FX)
     ============================================================ */
  let audioCtx = null;
  let audioEnabled = false;

  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  const reducedMotion = window.siteMotion;
  window.siteTone = playCyberTone;
  function playCyberTone(freqStart, freqEnd, duration, type = 'sine', gainVal = 0.08) {
    if (!audioEnabled || !audioCtx) return;
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), audioCtx.currentTime + duration);

      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      // Audio fallback silent
    }
  }

  const audioToggle = document.getElementById('audioToggle');
  if (audioToggle) {
    audioToggle.addEventListener('click', () => {
      initAudio();
      audioEnabled = !audioEnabled;
      audioToggle.classList.toggle('active', audioEnabled);
      audioToggle.setAttribute('aria-pressed', String(audioEnabled));
      if (audioEnabled) {
        playCyberTone(440, 880, 0.15, 'sine', 0.1);
        showToast('Sound on');
      } else {
        showToast('Sound off');
      }
    });
  }

  /* ============================================================
     2. TOAST NOTIFICATION SYSTEM
     ============================================================ */
  const toastContainer = document.getElementById('toastContainer');

  function showToast(message, duration = 3000) {
    if (!toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <polyline points="9 12 11 14 15 10"/>
      </svg>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('hiding');
      setTimeout(() => toast.remove(), 250);
    }, duration);
  }

  /* ============================================================
     4. NAVBAR SCROLL EFFECT & ACTIVE LINK TRACKING
     ============================================================ */
  const navbar = document.getElementById('navbar');
  const navLinks = document.querySelectorAll('.nav-links .nav-link');
  // The simulator link stands for the whole demo area.
  const navTargets = [...navLinks].map(link => {
    const target = document.querySelector(link.hash);
    return target.closest('.lab') || target;
  });

  function handleScroll() {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 40);
    }

    const current = navTargets.findLastIndex(target => target.getBoundingClientRect().top <= 140);
    navLinks.forEach((link, i) => link.classList.toggle('active', i === current));
  }
  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });

  /* ============================================================
     5. MOBILE MENU
     ============================================================ */
  const hamburgerBtn = document.getElementById('hamburgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (hamburgerBtn && mobileDrawer) {
    hamburgerBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      hamburgerBtn.classList.toggle('active', open);
      hamburgerBtn.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && mobileDrawer.classList.contains('open')) hamburgerBtn.click();
    });
    matchMedia('(min-width:1121px)').addEventListener('change', event => {
      if (event.matches && mobileDrawer.classList.contains('open')) hamburgerBtn.click();
    });
    mobileDrawer.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileDrawer.classList.remove('open');
        hamburgerBtn.classList.remove('active');
        hamburgerBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      });
    });
  }

  /* Live UTC Clock in SOC Header */
  const liveUtcClock = document.getElementById('liveUtcClock');
  if (liveUtcClock) {
    function updateClock() {
      const now = new Date();
      const h = String(now.getUTCHours()).padStart(2, '0');
      const m = String(now.getUTCMinutes()).padStart(2, '0');
      const s = String(now.getUTCSeconds()).padStart(2, '0');
      liveUtcClock.textContent = `${h}:${m}:${s} UTC`;
    }
    updateClock();
    setInterval(updateClock, 1000);
  }

  /* Risk lab. A teaching formula, not the trained model. */
  const sliderFlows = document.getElementById('sliderFlows');
  const sliderSyn = document.getElementById('sliderSyn');
  function updateSensitivity() {
    const flows = Number(sliderFlows.value), syn = Number(sliderSyn.value);
    const score = 0.02 + (flows / 300) * 0.5 + syn * 0.45;
    const level = score >= 0.95 ? 'threat' : score >= 0.65 ? 'warn' : 'safe';
    const share = Math.round(syn * 100) + '%';
    document.getElementById('sliderFlowsVal').textContent = flows;
    document.getElementById('sliderSynVal').textContent = share;
    document.getElementById('dynamicScoreVal').textContent = score.toFixed(3);
    const verdict = document.getElementById('dynamicVerdict');
    verdict.className = level;
    verdict.textContent = {threat:'Block source', warn:'Raise alert', safe:'Allow traffic'}[level];
    document.getElementById('riskMeaning').textContent = `${flows} connections, ${share} unfinished. ` + {
      threat:'This is above 0.95. With blocking on, IoTGuard blocks the source at once.',
      warn:'This is above 0.65, so IoTGuard raises an alert. Three alerts in five windows also lead to a block.',
      safe:'This is below 0.65, so the traffic passes and no alert is raised.'
    }[level];
    document.querySelectorAll('#scale line').forEach((tick, i) => tick.classList.toggle('lit', i <= score * 100));
    document.getElementById('needle').style.transform = `rotate(${score * 180 - 90}deg)`;
  }
  sliderFlows.addEventListener('input', updateSensitivity);
  sliderSyn.addEventListener('input', updateSensitivity);
  // product.js has already drawn the dial: this file waits for DOMContentLoaded.
  updateSensitivity();

  /* ============================================================
     16. CLI TERMINAL
     ============================================================ */
  const cliOutput = document.getElementById('cliOutput');
  const cliInput = document.getElementById('cliInput');
  const cmdChips = document.querySelectorAll('.cmd-chip');
  const termBodyContainer = document.getElementById('termBodyContainer');

  const cliCommands = {
    help: `Example commands:
  status      Current settings
  simulate    A SYN flood, step by step
  fleet       Connected gateways
  audit       Audit log check
  test        Automated tests
  results     Recorded attack results
  mitre       MITRE ATT&CK techniques
  ebpf        Kernel packet filter
  clear       Clear the terminal`,

    status: `Example output
  Alert threshold   0.65
  Block at once     0.95
  Block after       3 alerts in 5 windows
  Block length      3,600 seconds
  Dry run           on (nothing is blocked)`,

    simulate: `Example output
  Source      192.168.1.104
  Pattern     TCP SYN flood
  Score       0.969
  Reasons     http_ratio, rst_ratio, fin_ratio
  Technique   T1498.001
  Action      dry run: would block for 3,600 seconds`,

    fleet: `Example output
  Smart Home Gateway         synced
  Factory Floor IIoT Edge    synced
  Substation Industrial Grid synced
  Hospital IoT Medical VLAN  synced`,

    audit: `Each entry stores SHA-256(previous hash + entry).
Open the audit log demo and select Verify chain.`,

    test: `694 passed
Measured on Windows, 23 December 2026`,

    results: `Recorded flood attacks (UNSW, 2018)
  Recording        Attacks  Caught
  2 June              43      40
  6 June              18      18
  23 October          27      27
  24 October          10       8
  25 October           3       3
  Total              101      96
  False alerts: 6 in 2.86 days of normal traffic`,

    mitre: `Techniques IoTGuard labels
  T1046       Network Service Discovery
  T1190       Exploit Public-Facing Application
  T1059       Command and Scripting Interpreter
  T1110       Brute Force
  T1071.001   Application Layer Protocol: Web Protocols
  T1498.001   Network Denial of Service: Direct Network Flood
  T1499.002   Endpoint Denial of Service: Service Exhaustion Flood`,

    ebpf: `Kernel packet filter
  Hook        XDP, in the network driver
  Blocklist   iotguard_blocked_ips
  Fallback    nftables, iptables, Windows firewall`
  };

  const commandHistory = [];
  let historyIndex = -1;
  let finishPrinting = () => {};

  function executeTerminalCommand(cmdRaw) {
    const cmd = cmdRaw.trim().toLowerCase();
    if (!cmd) return;

    commandHistory.push(cmdRaw);
    historyIndex = commandHistory.length;

    playCyberTone(800, 400, 0.06, 'square', 0.04);

    if (cmd === 'clear') {
      finishPrinting();
      cliOutput.innerHTML = '';
      return;
    }

    finishPrinting();
    const line = document.createElement('div');
    line.className = 't-line';
    line.innerHTML = `<span class="t-prompt">$</span> <span class="t-cmd">iotguard </span>`;
    line.lastElementChild.append(cmd);
    const out = document.createElement('div');
    out.className = 't-output';
    cliOutput.append(line, out);

    const known = Object.hasOwn(cliCommands, cmd);
    if (!known) out.classList.add('t-error');
    const lines = (known ? cliCommands[cmd] : `× Unknown command '${cmd}'. Type help to see the commands.`).split('\n');
    const printLine = text => {
      const row = document.createElement('div');
      // A label, two or more spaces, then its value.
      const [, label, value] = text.match(/^( {2}\S.*? {2,})(.+)$/) || [];
      if (label) {
        row.append(label);
        row.append(Object.assign(document.createElement('b'), {textContent: value}));
      } else row.append(text);
      out.append(row);
      termBodyContainer.scrollTop = termBodyContainer.scrollHeight;
    };
    if (reducedMotion.matches) return lines.forEach(printLine);
    finishPrinting = () => { clearInterval(printer); lines.splice(0).forEach(printLine); };
    const printer = setInterval(() => {
      if (lines.length) printLine(lines.shift()); else clearInterval(printer);
    }, 35);
  }

  if (cliInput) {
    cliInput.addEventListener('keydown', e => {
      finishPrinting();
      if (e.key === 'Enter') {
        executeTerminalCommand(cliInput.value);
        cliInput.value = '';
      } else if (e.key === 'ArrowUp') {
        if (historyIndex > 0) {
          historyIndex--;
          cliInput.value = commandHistory[historyIndex] || '';
        }
      } else if (e.key === 'ArrowDown') {
        if (historyIndex < commandHistory.length - 1) {
          historyIndex++;
          cliInput.value = commandHistory[historyIndex] || '';
        } else {
          historyIndex = commandHistory.length;
          cliInput.value = '';
        }
      }
    });
  }

  cmdChips.forEach(chip => {
    chip.addEventListener('click', () => {
      const cmd = chip.dataset.cmd;
      if (cmd) executeTerminalCommand(cmd);
    });
  });

  /* ============================================================
     19. FAQ ACCORDION LOGIC
     ============================================================ */
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');

    if (question && answer) {
      question.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');

        // Close all
        faqItems.forEach(i => {
          i.classList.remove('open');
          i.querySelector('.faq-question').setAttribute('aria-expanded','false');
          const a = i.querySelector('.faq-answer');
          if (a) a.style.maxHeight = '0';
        });

        // Toggle selected
        if (!isOpen) {
          item.classList.add('open');
          question.setAttribute('aria-expanded','true');
          answer.style.maxHeight = `${answer.scrollHeight + 30}px`;
          playCyberTone(400, 600, 0.08, 'sine', 0.04);
        }
      });
    }
  });

  /* ============================================================
     20. DOCKER COMMAND ONE-CLICK COPY
     ============================================================ */
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(document.querySelector(button.dataset.copy).textContent);
        playCyberTone(600, 900, 0.1, 'triangle', 0.08);
        button.textContent = 'Copied';
        showToast('Copied');
        setTimeout(() => { button.textContent = 'Copy'; }, 2000);
      } catch {
        showToast('Your browser blocked copying. Select the text instead.');
      }
    });
  });

  /* ============================================================
     22. SCROLL REVEAL ANIMATIONS
     ============================================================ */
  const revealElements = document.querySelectorAll('.reveal, .sec-header');
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05 });
  revealElements.forEach(el => revealObs.observe(el));

});
