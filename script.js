/* ============================================================
   IOTGUARD — Next-Gen Interactive Logic & Motion Engine
   Top IT Company Experience · Web Audio · Canvas Radar
   Real-Time Telemetry · Dynamic SHAP Sandbox · CLI Terminal
   IOTGUARD ENTERPRISE v4.0 — Master Interactive Engine
   In-Kernel eBPF/XDP Defense · SHA-256 Cryptographic Audit Ledger
   Distributed Fleet Herd Immunity · MITRE ATT&CK Interoperability
   ============================================================ */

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
      if (audioEnabled) {
        playCyberTone(440, 880, 0.15, 'sine', 0.1);
        showToast('Cyber Sound Effects Enabled');
      } else {
        showToast('Audio FX Muted');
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

  const reducedMotion = window.siteMotion;
  const scenarioData = {
    synflood: {
      srcIp: '192.168.1.104:443',
      flowsSec: '4,821 /s',
      synRatio: '0.982',
      meanBytes: '64.0 B',
      mitreTag: 'T1498.001 Impact (DDoS)',
      barPercent: '96%',
      scoreVal: '0.998',
      verdictTag: 'CRITICAL',
      verdictClass: 'critical',
      verdictSummary: 'One device opens thousands of connections and never finishes them.',
      shap: [
        { name: 'flows', val: '+7.37', width: '92%', type: 'pos' },
        { name: 'syn_ratio', val: '+4.01', width: '62%', type: 'pos' },
        { name: 'bytes_total', val: '+2.57', width: '40%', type: 'pos' }
      ],
      rule: 'Add 192.168.1.104 to the kernel blocklist',
      execTime: 'XDP',
      actionTag: 'Source blocked',
      resolution: 'The score is above 0.95, so IoTGuard blocks the source at once.'
    },
    mirai: {
      srcIp: '192.168.1.72:23',
      flowsSec: '2,140 /s',
      synRatio: '0.450',
      meanBytes: '48.0 B',
      mitreTag: 'T1071.001 C2 / T1110 Brute',
      barPercent: '75%',
      scoreVal: '0.968',
      verdictTag: 'CRITICAL',
      verdictClass: 'critical',
      verdictSummary: 'An infected device tries many Telnet logins on ports 23 and 2323.',
      shap: [
        { name: 'flows', val: '+5.12', width: '78%', type: 'pos' },
        { name: 'mean_bytes_flow', val: '+3.84', width: '56%', type: 'pos' },
        { name: 'syn_ratio', val: '+1.92', width: '32%', type: 'pos' }
      ],
      rule: 'Add 192.168.1.72 to the kernel blocklist',
      execTime: 'XDP',
      actionTag: 'Source blocked',
      resolution: 'IoTGuard blocks the source. You can then share the block with your fleet.'
    },
    portscan: {
      srcIp: '192.168.1.189:80',
      flowsSec: '1,280 /s',
      synRatio: '0.890',
      meanBytes: '52.0 B',
      mitreTag: 'T1046 Network Scan (Recon)',
      barPercent: '60%',
      scoreVal: '0.865',
      verdictTag: 'WARNING',
      verdictClass: 'critical',
      verdictSummary: 'One device tries ports 1 to 1024, looking for open services.',
      shap: [
        { name: 'rst_ratio', val: '+4.21', width: '68%', type: 'pos' },
        { name: 'syn_ratio', val: '+3.10', width: '52%', type: 'pos' },
        { name: 'flows', val: '+2.05', width: '35%', type: 'pos' }
      ],
      rule: 'Add 192.168.1.189 to the nftables blocklist',
      execTime: 'nftables',
      actionTag: 'Source blocked',
      resolution: 'The score stays above 0.65 for three windows, so IoTGuard blocks the source.'
    },
    benign: {
      srcIp: '192.168.1.45:1883',
      flowsSec: '120 /s',
      synRatio: '0.020',
      meanBytes: '256.0 B',
      mitreTag: 'No attack technique',
      barPercent: '12%',
      scoreVal: '0.018',
      verdictTag: 'SAFE',
      verdictClass: 'success',
      verdictSummary: 'A thermostat sends its usual MQTT readings.',
      shap: [
        { name: 'http_ratio', val: '-0.95', width: '50%', type: 'neg' },
        { name: 'bytes_total', val: '-0.82', width: '42%', type: 'neg' },
        { name: 'flows', val: '-0.45', width: '25%', type: 'neg' }
      ],
      rule: 'No rule needed',
      execTime: 'None',
      actionTag: 'Allowed',
      resolution: 'The score is far below 0.65, so the traffic passes.'
    }
  };

  const scenarioTabs = document.querySelectorAll('.scenario-tab');
  const simSrcIp = document.getElementById('simSrcIp');
  const simFlowsSec = document.getElementById('simFlowsSec');
  const simSynRatio = document.getElementById('simSynRatio');
  const simMeanBytes = document.getElementById('simMeanBytes');
  const simMitreTag = document.getElementById('simMitreTag');
  const simPacketRateBar = document.getElementById('simPacketRateBar');
  const simScoreVal = document.getElementById('simScoreVal');
  const simScoreDialFill = document.getElementById('simScoreDialFill');
  const simScoreVerdict = document.getElementById('simScoreVerdict');
  const simVerdictSummary = document.getElementById('simVerdictSummary');
  const simShapList = document.getElementById('simShapList');
  const simRuleCode = document.getElementById('simRuleCode');
  const simExecutionTime = document.getElementById('simExecutionTime');
  const simFirewallActionTag = document.getElementById('simFirewallActionTag');
  const simResolutionText = document.getElementById('simResolutionText');

  scenarioTabs.forEach(tab => {
    tab.addEventListener('click', event => {
      scenarioTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const key = tab.dataset.scenario;
      const data = scenarioData[key];
      if (!data) return;

      if(event.isTrusted) playCyberTone(key === 'benign' ? 700 : 350, key === 'benign' ? 900 : 150, 0.12, 'triangle', 0.08);

      // Update Ingestion
      if (simSrcIp) simSrcIp.textContent = data.srcIp;
      if (simFlowsSec) simFlowsSec.textContent = data.flowsSec;
      if (simSynRatio) simSynRatio.textContent = data.synRatio;
      if (simMeanBytes) simMeanBytes.textContent = data.meanBytes;
      if (simMitreTag) simMitreTag.textContent = data.mitreTag;
      if (simPacketRateBar) simPacketRateBar.style.width = data.barPercent;

      // Update Score
      if (simScoreVal) simScoreVal.textContent = data.scoreVal;
      if (simScoreVerdict) {
        simScoreVerdict.textContent = data.verdictTag;
        simScoreVerdict.className = `sim-status-tag ${data.verdictClass}`;
      }
      if (simVerdictSummary) simVerdictSummary.textContent = data.verdictSummary;

      // Update Dial Gauge SVG
      if (simScoreDialFill) {
        const circumference = 314;
        const score = parseFloat(data.scoreVal);
        const offset = circumference - (circumference * score);
        simScoreDialFill.style.strokeDashoffset = offset;
        simScoreDialFill.style.stroke = score > 0.8 ? '#f43f5e' : (score > 0.4 ? '#f59e0b' : '#10b981');
      }

      // Update SHAP list
      if (simShapList) {
        simShapList.innerHTML = data.shap.map(item => `
          <div class="sim-shap-item">
            <div class="sim-shap-top">
              <span class="feat-name">${item.name}</span>
              <span class="feat-val ${item.type}">${item.val}</span>
            </div>
            <div class="sim-shap-track">
              <div class="sim-shap-fill ${item.type}" style="width: ${item.width};"></div>
            </div>
          </div>
        `).join('');
      }

      // Update Firewall Action
      if (simRuleCode) simRuleCode.textContent = data.rule;
      if (simExecutionTime) simExecutionTime.textContent = data.execTime;
      if (simFirewallActionTag) {
        simFirewallActionTag.textContent = data.actionTag;
        simFirewallActionTag.className = `sim-status-tag ${data.verdictClass === 'success' ? 'success' : 'critical'}`;
      }
      if (simResolutionText) simResolutionText.textContent = data.resolution;


    });
  });

  /* ============================================================
     10. ARCHITECTURE STAGE INSPECTOR DEEP DIVE (v4.0 UPDATED)
     ============================================================ */
  const stageData = {
    1: {
      badge: 'STAGE 01 INSPECTOR',
      title: 'Traffic reader',
      meta: 'Simplified code',
      code: `# Continue from the last position instead of reading the file again
class FastCSVStreamReader:
    def __init__(self, filepath, state_path):
        self.filepath = filepath
        self.state_path = state_path
        self.byte_offset = self._load_offset()

    def read_new_windows(self):
        with open(self.filepath, 'r') as f:
            f.seek(self.byte_offset)
            while line := f.readline():
                if not line.endswith('\\n'): break # mid-write boundary
                yield self._parse_13_features(line)
                self.byte_offset = f.tell()
        self._persist_offset(self.byte_offset)`
    },
    2: {
      badge: 'STAGE 02 INSPECTOR',
      title: 'Feature windows',
      meta: '13 features, every 10 seconds',
      code: `FEATURES = [
    "flows", "bytes_total", "pkts_total", "syn_ratio", "mean_bytes_flow",
    "ack_ratio", "fin_ratio", "rst_ratio",
    "http_ratio", "tcp_ratio", "protocol_diversity",
    "std_bytes", "iat_mean",
]`
    },
    3: {
      badge: 'STAGE 03 INSPECTOR',
      title: 'Detection',
      meta: 'Simplified code',
      code: `# Block at once on a very high score, or after repeated alerts
if score >= 0.95:
    block(source)
elif alerts_in_last(5) >= 3:   # an alert is a score of 0.65 or more
    block(source)`
    },
    4: {
      badge: 'STAGE 04 INSPECTOR',
      title: 'TreeSHAP and playbooks',
      meta: 'Simplified code',
      code: `# Explain the score, then attach the matching playbook
reasons = explainer.shap_values(window)
playbook = PLAYBOOKS[attack_class]
alert(reasons, playbook["technique_id"])`
    },
    5: {
      badge: 'STAGE 05 INSPECTOR',
      title: 'Response and audit log',
      meta: 'Simplified code',
      code: `int xdp_drop_ip(struct xdp_md *ctx) {
    __u32 src_ip = parse_ipv4(ctx);
    if (bpf_map_lookup_elem(&iotguard_blocked_ips, &src_ip))
        return XDP_DROP;
    return XDP_PASS;
}`
    }
  };

  const archCards = document.querySelectorAll('.arch-card');
  const inspectorBadge = document.getElementById('inspectorBadge');
  const inspectorTitle = document.getElementById('inspectorTitle');
  const inspectorMeta = document.getElementById('inspectorMeta');
  const inspectorCode = document.getElementById('inspectorCode');

  archCards.forEach(card => {
    card.addEventListener('click', () => {
      archCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');

      const stage = card.dataset.stage;
      const data = stageData[stage];
      if (!data) return;

      playCyberTone(500, 650, 0.08, 'sine', 0.05);

      if (inspectorBadge) inspectorBadge.textContent = data.badge;
      if (inspectorTitle) inspectorTitle.textContent = data.title;
      if (inspectorMeta) inspectorMeta.textContent = data.meta;
      if (inspectorCode) inspectorCode.querySelector('code').textContent = data.code;
    });
  });

  /* ============================================================
     11. CRYPTOGRAPHIC AUDIT VERIFIER INTERACTION
     ============================================================ */
  const verifyChainBtn = document.getElementById('verifyChainBtn');
  const auditVerificationResult = document.getElementById('auditVerificationResult');
  const auditChainStream = document.getElementById('auditChainStream');

  if (verifyChainBtn) {
    // Recomputes every hash: SHA-256 of the previous hash followed by the entry.
    verifyChainBtn.addEventListener('click', async () => {
      const blocks = [...auditChainStream.querySelectorAll('.audit-block')];
      let prev = '0'.repeat(64), valid = 0;
      for (const block of blocks) {
        const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(prev + block.dataset.entry));
        const hash = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
        const ok = block.dataset.prev === prev && block.dataset.hash === hash;
        block.classList.toggle('verified', ok);
        valid += ok;
        prev = hash;
      }
      auditVerificationResult.textContent = `${valid} of ${blocks.length} example entries are unchanged.`;
      playCyberTone(880, 1320, 0.15, 'sine', 0.1);
    });
  }

  /* ============================================================
     12. DISTRIBUTED FLEET HERD IMMUNITY BROADCAST SIMULATION
     ============================================================ */
  const fleetBroadcastBtn = document.getElementById('fleetBroadcastBtn');
  const fleetNodesGrid = document.getElementById('fleetNodesGrid');

  if (fleetBroadcastBtn) {
    fleetBroadcastBtn.addEventListener('click', () => {
      playCyberTone(440, 880, 0.2, 'square', 0.08);
      fleetBroadcastBtn.textContent = 'Broadcasting to Fleet...';

      if (fleetNodesGrid) {
        const nodes = fleetNodesGrid.querySelectorAll('.fleet-node-card');
        nodes.forEach((n, i) => {
          setTimeout(() => {
            const herdStatus = n.querySelector('.node-herd-status');
            if (herdStatus) {
              herdStatus.textContent = 'Blocked ✓';
              herdStatus.style.color = 'var(--accent)';
            }
          }, i * 150);
        });
      }

      setTimeout(() => {
        fleetBroadcastBtn.innerHTML = `
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          Broadcast again ↗
        `;
        showToast('Demo: all four gateways received the block rule.');
        playCyberTone(800, 1200, 0.12, 'sine', 0.08);
      }, 800);
    });
  }

  /* ============================================================
     13. SIEM PREVIEW TABS SWITCHER
     ============================================================ */
  const siemSnippets = {
    cef: `CEF:0|IoTGuard|Enterprise-IDS|4.0|T1498.001|DDoS SYN Flood|8|src=192.168.1.104 dst=10.0.0.1 proto=TCP act=XDP_DROP cat=DDoS-SYN cfp1=0.998 cs1=flows (+7.37) cs2=syn_ratio (+4.01) rt=1762354921000`,
    syslog: `<134>1 2026-11-05T18:45:34.012Z edge-gateway-01 iotguard 53457 ID4092 [iotguard@53457 src="192.168.1.104" dst="10.0.0.1" proto="TCP" score="0.998" mitre="T1498.001" action="XDP_DROP" driver="ebpf"] Source blocked`,
    stix: `{
  "type": "bundle",
  "id": "bundle--7a92b104-e3b0-4f53-8d96-cda18c2baa0c",
  "spec_version": "2.1",
  "objects": [
    {
      "type": "indicator",
      "id": "indicator--9b81-420a",
      "name": "Malicious SYN Flood Attacker",
      "pattern": "[ipv4-addr:value = '192.168.1.104']",
      "pattern_type": "stix",
      "confidence": 99,
      "labels": ["malicious-activity", "ddos-syn", "mitre-t1498.001"]
    }
  ]
}`,
    openapi: `openapi: 3.1.0
info:
  title: IoTGuard Enterprise REST API
  version: 4.0.0
paths:
  /api/v1/soc/kpis:
    get:
      summary: Detection and response times
      responses:
        '200':
          description: OK (mttd_ms, mttr_ms, mitre_matrix, fleet_immunity)
  /api/v1/audit/verify:
    get:
      summary: Verify the audit log hash chain`
  };

  const siemTabs = document.querySelectorAll('.siem-tab');
  const siemCodePreview = document.getElementById('siemCodePreview');

  siemTabs.forEach(tab => {
    tab.addEventListener('click', event => {
      siemTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const key = tab.dataset.siem;
      if (siemCodePreview && siemSnippets[key]) {
        siemCodePreview.textContent = siemSnippets[key];
        if(event.isTrusted) playCyberTone(600, 750, 0.06, 'sine', 0.04);
      }
    });
  });

  /* ============================================================
     14. INTERACTIVE SHAP SENSITIVITY SANDBOX
     ============================================================ */
  const sliderFlows = document.getElementById('sliderFlows');
  const sliderSyn = document.getElementById('sliderSyn');
  const sliderFlowsVal = document.getElementById('sliderFlowsVal');
  const sliderSynVal = document.getElementById('sliderSynVal');
  const dynamicScoreVal = document.getElementById('dynamicScoreVal');
  const dynamicScoreFill = document.getElementById('dynamicScoreFill');
  const dynamicVerdict = document.getElementById('dynamicVerdict');

  function updateSensitivity() {
    if (!sliderFlows || !sliderSyn) return;
    const flows = parseFloat(sliderFlows.value);
    const syn = parseFloat(sliderSyn.value);

    if (sliderFlowsVal) sliderFlowsVal.textContent = flows.toLocaleString();
    if (sliderSynVal) sliderSynVal.textContent = syn.toFixed(2);

    // Illustrative formula for the demo, not the trained model
    const flowContrib = (flows / 6000) * 0.55;
    const synContrib = (syn) * 0.40;
    const baseScore = 0.05;
    const totalScore = Math.min(Math.max(baseScore + flowContrib + synContrib, 0.012), 0.999);

    if (dynamicScoreVal) dynamicScoreVal.textContent = totalScore.toFixed(3);
    if (dynamicScoreFill) dynamicScoreFill.style.width = `${(totalScore * 100).toFixed(1)}%`;

    dynamicVerdict.textContent=totalScore>=.95?'Block source':totalScore>=.65?'Raise alert':'Allow traffic';
    document.querySelectorAll('#scale line').forEach((tick,i)=>tick.classList.toggle('lit',i<totalScore*80));
  }

  if (sliderFlows && sliderSyn) {
    updateSensitivity();
    sliderFlows.addEventListener('input', updateSensitivity);
    sliderSyn.addEventListener('input', updateSensitivity);
  }

  /* ============================================================
     15. SHAP WATERFALL BAR ANIMATION (IntersectionObserver)
     ============================================================ */
  const waterfall = document.querySelector('.waterfall');
  if (waterfall) {
    const wfObs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const rows = entry.target.querySelectorAll('.wf-row');
        rows.forEach((row, i) => {
          const val = parseFloat(row.dataset.val);
          const bar = row.querySelector('.wf-bar');
          if (bar) {
            setTimeout(() => {
              bar.style.width = `${Math.min(Math.abs(val) * 12, 100)}%`;
            }, 200 + i * 160);
          }
        });
        wfObs.unobserve(entry.target);
      });
    }, { threshold: 0.2 });
    wfObs.observe(waterfall);
  }

  /* ============================================================
     16. CLI TERMINAL WITH ENTERPRISE v4.0 COMMANDS
     ============================================================ */
  const cliOutput = document.getElementById('cliOutput');
  const cliInput = document.getElementById('cliInput');
  const cmdChips = document.querySelectorAll('.cmd-chip');
  const termTabs = document.querySelectorAll('.term-tab');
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
  Score       0.998
  Reasons     flows, syn_ratio, bytes_total
  Technique   T1498.001
  Action      dry run: would block for 3,600 seconds`,

    fleet: `Example output
  Smart Home Gateway         synced
  Factory Floor IIoT Edge    synced
  Substation Industrial Grid synced
  Hospital IoT Medical VLAN  synced`,

    audit: `Each entry stores SHA-256(previous hash + entry).
Open the audit log in the fleet demo and select Verify chain.`,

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

  function executeTerminalCommand(cmdRaw) {
    const cmd = cmdRaw.trim().toLowerCase();
    if (!cmd) return;

    commandHistory.push(cmdRaw);
    historyIndex = commandHistory.length;

    playCyberTone(800, 400, 0.06, 'square', 0.04);

    if (cmd === 'clear') {
      if (cliOutput) cliOutput.innerHTML = '';
      return;
    }

    const block = document.createElement('div');
    block.style.marginBottom = '12px';

    const line = document.createElement('div');
    line.className = 't-line';
    line.innerHTML = `<span class="t-prompt">$</span> <span class="t-cmd">iotguard </span>`;
    line.lastElementChild.append(cmd);

    const out = document.createElement('div');
    out.className = 't-output';

    if (cliCommands[cmd]) {
      out.textContent = cliCommands[cmd];
    } else {
      out.textContent = `Unknown command '${cmd}'. Type 'help' to see the commands.`;
      out.style.color = 'var(--red)';
    }

    block.appendChild(line);
    block.appendChild(out);

    if (cliOutput) {
      cliOutput.appendChild(block);
      if (termBodyContainer) {
        termBodyContainer.scrollTop = termBodyContainer.scrollHeight;
      }
    }
  }

  if (cliInput) {
    cliInput.addEventListener('keydown', e => {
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

  // Terminal Tabs Switcher
  termTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      termTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const tabType = tab.dataset.tab;

      if (tabType === 'logs') {
        executeTerminalCommand('status');
      } else if (tabType === 'rules') {
        executeTerminalCommand('rules');
      } else if (tabType === 'env') {
        executeTerminalCommand('benchmark');
      } else if (tabType === 'audit') {
        executeTerminalCommand('audit');
      } else if (tabType === 'fleet') {
        executeTerminalCommand('fleet');
      } else if (tabType === 'test') {
        executeTerminalCommand('test');
      }
    });
  });

  /* ============================================================
     18. ANIMATED STAT COUNTERS & SPARKLINE BARS
     ============================================================ */
  const counterElements = document.querySelectorAll('[data-target]');
  const counterObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = parseFloat(el.dataset.target);
      const suffix = el.dataset.suffix || '';
      const decimals = target.toString().includes('.') ? target.toString().split('.')[1].length : 0;
      if (reducedMotion.matches) {
        el.textContent = target + suffix;
        counterObs.unobserve(el);
        return;
      }
      const duration = 1200;
      const startTime = performance.now();

      function tick(now) {
        const t = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (target * eased).toFixed(decimals) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      counterObs.unobserve(el);
    });
  }, { threshold: 0.3 });
  counterElements.forEach(el => counterObs.observe(el));

  // Benchmark table bars
  const benchFills = document.querySelectorAll('.bench-bar-fill');
  const benchObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      benchFills.forEach(bar => {
        const width = bar.dataset.width || '95';
        bar.style.width = `${width}%`;
      });
      benchObs.unobserve(entry.target);
    });
  }, { threshold: 0.2 });

  const benchTable = document.querySelector('.bench-table');
  if (benchTable) benchObs.observe(benchTable);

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
  const copyDockerBtn = document.getElementById('copyDockerBtn');
  if (copyDockerBtn) {
    copyDockerBtn.addEventListener('click', () => {
      const code = 'git clone https://github.com/ahmadaymance/iotguard && cd iotguard && docker compose up -d';
      navigator.clipboard.writeText(code).then(() => {
        playCyberTone(600, 900, 0.1, 'triangle', 0.08);
        showToast('Copied Docker run command to clipboard!');
        const copyTxt = copyDockerBtn.querySelector('.copy-txt');
        if (copyTxt) {
          copyTxt.textContent = 'Copied!';
          setTimeout(() => { copyTxt.textContent = 'Copy'; }, 2000);
        }
      });
    });
  }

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
