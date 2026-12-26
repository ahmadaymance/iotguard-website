// The interactive demos: pipeline, simulator, packet stream, fleet, audit log, techniques and exports.
(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const motion = window.siteMotion;
  const css = getComputedStyle(document.documentElement);
  const color = name => css.getPropertyValue('--'+name).trim();
  const [VOID,RAISED,BONE,MUTED,TEAL,ORANGE,RED,AMBER] =
    ['void','raised','bone','muted','signal','action','threat','warn'].map(color);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const smooth = t => t*t*(3-2*t);
  const press = (buttons,on) => buttons.forEach(b => b.setAttribute('aria-pressed',String(b===on)));

  /* Pipeline: one window travels the rail and changes form at each stage. */
  (() => {
    const theatre = $('.theatre'), hold = $('.hold'), stages = all('.stage'), ports = all('.rail button');
    const carrier = $('.carrier'), cargo = carrier.querySelector('code');
    const forms = ['{ "proto": "TCP" … }','[114, 23256, 342 …]','0.969','T1498.001','× XDP_DROP'];
    let current = -1;
    // Colour only comments, strings, numbers and keywords. The source is escaped first.
    all('.code-panel code').forEach(el => {
      const c = el.closest('#stage5') ? '(?!)' : '#.*$';
      el.innerHTML = el.innerHTML.replace(new RegExp('('+c+')|("[^"\\n]*"|\'[^\'\\n]*\')|\\b(class|def|with|as|while|if|not|break|yield|elif|return|int|struct)\\b|\\b(\\d+(?:\\.\\d+)?|XDP_DROP|XDP_PASS)\\b','gm'),
        (m,comment,text,word) => '<span class="'+(comment?'c':text?'s':word?'k':'n')+'">'+m+'</span>');
    });
    const pinned = () => getComputedStyle(hold).position==='sticky';
    function show(next) {
      if(next===current) return;
      current = next;
      stages.forEach((el,i) => { el.classList.toggle('current',i===next); el.classList.toggle('done',i<next); });
      ports.forEach((b,i) => { b.setAttribute('aria-current',i===next?'step':'false'); b.classList.toggle('done',i<next); });
      cargo.textContent = forms[next];
      carrier.dataset.level = next<2 ? 'plain' : 'threat';
    }
    function move() {
      const box = theatre.getBoundingClientRect();
      if(box.bottom<0 || box.top>innerHeight) return;
      if(pinned()) {
        const at = clamp((64-box.top)/(theatre.offsetHeight-hold.offsetHeight),0,1)*4.6-.3;
        const i = Math.floor(clamp(at,0,3.999));
        const place = i+smooth(clamp((at-i-.3)/.4,0,1));
        theatre.style.setProperty('--p',place/4);
        show(Math.round(place));
      } else {
        const middle = innerHeight*.45;
        theatre.style.setProperty('--p',clamp((middle-box.top)/box.height,0,1));
        show(stages.findLastIndex((el,i) => i===0 || el.getBoundingClientRect().top<middle));
      }
    }
    ports.forEach((b,i) => b.onclick = () => {
      const travel = theatre.offsetHeight-hold.offsetHeight;
      const top = pinned() ? theatre.getBoundingClientRect().top-64+(i+.3)/4.6*travel : stages[i].getBoundingClientRect().top-90;
      scrollTo({top:scrollY+top,behavior:motion.matches?'auto':'smooth'});
    });
    addEventListener('scroll',move,{passive:true});
    addEventListener('resize',move);
    motion.addEventListener('change',move);
    show(0);
    move();
  })();

  /* Simulator. Scores and reasons were produced by IoTGuard's trained model from example windows. */
  const words = {
    http_ratio:'Web traffic', rst_ratio:'Reset connections', fin_ratio:'Closed connections', iat_mean:'Gap between connections',
    syn_ratio:'Unfinished connections', std_bytes:'Variation in size', protocol_diversity:'Different protocols', flows:'Connections',
    pkts_total:'Packets', ack_ratio:'Answered connections', mean_bytes_flow:'Bytes per connection'
  };
  const T = {flood:'T1498.001 Direct Network Flood', scan:'T1046 Network Service Discovery', c2:'T1071.001 Web Protocols'};
  const scenarios = {
    normal: {
      ip:'192.168.1.45', device:0, from:9, tag:'No attack technique', scores:[.037,.035,.034,.034,.035,.033,.035,.034],
      why:[['http_ratio','18%',-2.46],['fin_ratio','5%',-.47],['rst_ratio','0.5%',-.27],['iat_mean','64 ms',-.27],['std_bytes','22',-.13]],
      source:'Windows: synthetic training data.',
      after:'Nothing, and that is the point. Every window scored far below 0.65, so all traffic passed and no alert was raised.'
    },
    portscan: {
      ip:'192.168.1.189', device:1, from:2, tag:T.scan, scores:[.035,.034,.948,.863,.930,.035,.034,.034],
      why:[['rst_ratio','0%',3.76],['protocol_diversity','4',-.89],['fin_ratio','52%',-.51],['http_ratio','21%',-.23],['std_bytes','17,368',-.19]],
      source:'Attack windows: a recorded port scan. Normal windows: synthetic training data.',
      after:'A device knocked on many ports to see which were open. No window reached 0.95, so there was no instant block. Three windows in a row passed 0.65, and three alerts in five windows are enough to block the source.'
    },
    synflood: {
      ip:'192.168.1.104', device:1, from:2, tag:T.flood, scores:[.035,.034,.969,.034,.035,.033,.035,.034],
      why:[['http_ratio','0%',1.46],['rst_ratio','0%',1.06],['fin_ratio','0%',.33],['iat_mean','0.4 ms',.15],['syn_ratio','86%',.12]],
      source:'Windows: synthetic training data.',
      after:'A device opened connections and never finished them, to wear out its target. The first window got through while IoTGuard was still counting. It scored 0.969, so the source was blocked at once, for one hour.'
    },
    udpflood: {
      ip:'192.168.1.104', device:1, from:2, tag:T.flood, scores:[.035,.034,.968,.034,.035,.033,.035,.034],
      why:[['http_ratio','0%',.92],['rst_ratio','0%',.90],['syn_ratio','0%',.75],['fin_ratio','0%',.52],['iat_mean','under 1 ms',.15]],
      source:'Windows: synthetic training data.',
      after:'A device sent 3,885 packets in 10 seconds to fill the connection. UDP has no handshake, so nothing looks unfinished. The lack of any normal connection gave it away, and the source was blocked at once.'
    },
    mirai: {
      ip:'192.168.1.72', device:2, from:2, tag:T.c2, scores:[.035,.034,.966,.034,.035,.033,.035,.034],
      why:[['http_ratio','0%',1.66],['flows','1',.77],['fin_ratio','0%',.66],['pkts_total','2',-.46],['std_bytes','0',.44]],
      source:'Attack window: recorded backdoor traffic, which IoTGuard files under its Mirai playbook. Normal windows: synthetic training data.',
      after:'An infected device quietly called its controller: one connection and two packets. There was no flood to see, but the shape of the connection scored 0.966. Blocking the device cuts it off from its controller.'
    },
    slow: {
      ip:'192.168.1.133', device:3, from:2, tag:'No technique assigned', watch:true, scores:[.035,.034,.101,.064,.065,.077,.080,.102],
      why:[['protocol_diversity','2',-2.20],['http_ratio','0%',.57],['ack_ratio','100%',-.23],['rst_ratio','92%',.22],['mean_bytes_flow','2,576',.19]],
      source:'Attack windows: a slow SYN attack recorded by the University of New South Wales. Normal windows: synthetic training data.',
      after:'The attack was too slow for the trained model, which never went above 0.102. The second check compares traffic with your network’s own normal and found it strange three times in five windows. It raised an alert for a person to check. It never blocks by itself.'
    }
  };
  const TOTAL = 8, WINDOW = 1.7;

  // What IoTGuard has decided after n finished windows. Follows its rule: 0.95 blocks, or three alerts in five.
  function judge(run,n) {
    const recent = [], result = {state:'normal',score:null,events:[],blocked:false};
    for(let i=0;i<n;i++) {
      const score = run.scores[i], name = 'Window '+(i+1);
      const strange = run.watch && i>=run.from;
      const hit = strange || score>=.65;
      recent.push(hit);
      const hits = recent.slice(-5).filter(Boolean).length;
      result.score = score;
      if(result.blocked) { result.events.push([name,'Source still blocked. Other devices score '+score.toFixed(3)+'.','ok']); continue; }
      if(!hit) { result.events.push([name,'Scores '+score.toFixed(3)+'. Traffic passes.','ok']); continue; }
      result.shown = true;
      if(run.watch) {
        result.state = hits>=3 ? 'alert' : 'strange';
        result.events.push([name,'Scores '+score.toFixed(3)+', but it is unusual for this network'+(hits>=3?'. Alert raised.':' ('+hits+' of 3).'),hits>=3?'warn':'ok']);
      } else if(score>=.95 || hits>=3) {
        result.blocked = true; result.state = 'blocked'; result.at = i;
        result.events.push([name,'Scores '+score.toFixed(3)+(score>=.95?', above 0.95.':'. Third alert in five windows.'),'bad']);
        result.events.push(['Driver','Drops every packet from '+run.ip+' for one hour.','bad']);
        result.events.push(['Audit log','Signed snapshot added and linked to the last entry.','ok']);
      } else {
        result.state = 'alert';
        result.events.push([name,'Scores '+score.toFixed(3)+'. Alert '+hits+' of 3.','warn']);
      }
    }
    return result;
  }
  function reasons(list) {
    const up = Math.max(0,...list.map(r=>r[2])), down = Math.max(0,...list.map(r=>-r[2])), range = up+down;
    const el = $('#simShapList');
    el.style.setProperty('--zero',down/range*100+'%');
    el.innerHTML = list.map(([name,value,v]) => '<li class="'+(v>0?'up':'down')+'" style="--v:'+Math.abs(v)/range+'"><span>'+words[name]+'<code>'+name+
      '</code></span><small>'+value+'</small><i></i><b>'+(v>0?'+':'−')+Math.abs(v).toFixed(2)+'</b></li>').join('');
  }

  const simulator = (() => {
    const bench = $('.bench'), canvas = $('#simStage'), ctx = canvas.getContext('2d'), play = $('#simPlay');
    const tabs = all('.scenario-tab'), speeds = all('.speeds button');
    let run, time = 0, done = -1, playing = false, speed = 1, visible = false, frame, last = 0;
    let verdict, packets = [], bits = [], due = [], burst = 0, heat = 0, W = 0, H = 0, small = false, count = 0, order = 0;
    const titles = {normal:'Traffic looks normal',strange:'Something is unusual',alert:'Alert raised',blocked:'Source blocked'};

    $('#simBars').innerHTML = Array.from({length:TOTAL},(_,i)=>'<div><i></i><b></b><span>'+(i+1)+'</span></div>').join('')+
      '<u style="--at:.65"><em>0.65 alert</em></u><u style="--at:.95"><em>0.95 block</em></u>';
    const bars = all('#simBars > div');

    function render() {
      const n = Math.min(TOTAL,Math.floor(time/WINDOW+1e-6));
      $('#simClock').textContent = n<TOTAL ? 'Window '+(n+1)+' of '+TOTAL : 'Finished. '+TOTAL+' windows';
      play.textContent = playing ? 'Pause' : n>=TOTAL ? 'Play again' : motion.matches ? 'Next window' : 'Play';
      if(n===done) return;
      done = n;
      verdict = judge(run,n);
      const {state,score,events,blocked} = verdict, finished = n>=TOTAL;
      bench.dataset.state = state;
      $('#decisionTitle').textContent = n ? titles[state] : 'Watching the first window';
      $('#simResolutionText').textContent = !n ? 'IoTGuard counts traffic for 10 seconds before it scores it.' :
        blocked ? 'The network driver drops its packets. Everyone else keeps working.' :
        state==='alert' ? (run.watch ? 'IoTGuard asks you to check. It does not block on this alert alone.' : 'The traffic still passes. Three alerts in five windows lead to a block.') :
        state==='strange' ? 'The score is low, but this is not how the network normally behaves.' : 'The score is far below 0.65, so the traffic passes.';
      // Keep the score that caused the block on show.
      const shownScore = blocked ? run.scores[verdict.at] : score;
      $('#simScoreVal').textContent = shownScore===null ? '–' : shownScore.toFixed(3);
      $('#simSrcIp').textContent = run.ip;
      $('#simMitreTag').textContent = verdict.shown || (finished && !verdict.shown) ? run.tag : '–';
      const response = $('#simFirewallActionTag');
      response.textContent = blocked ? '× Dropped at the driver' : state==='alert' ? '! Alert only' : '✓ Allowed';
      bars.forEach((el,i) => {
        const s = run.scores[i], on = i<n;
        el.style.setProperty('--s',on?s:0);
        el.dataset.level = s>=.95?'threat':s>=.65||(run.watch&&i>=run.from+2)?'warn':'safe';
        el.querySelector('b').textContent = on ? s.toFixed(3) : '';
      });
      const explained = verdict.shown || (run===scenarios.normal && n>0);
      if(explained && !$('#simShapList').children.length) reasons(run.why);
      if(!explained) $('#simShapList').innerHTML = '';
      $('#simShapEmpty').textContent = explained ? '' : 'Waiting for a window worth explaining.';
      const log = $('#simLog');
      log.innerHTML = events.map(([who,what,level]) => '<li class="'+level+'"><b>'+who+'</b>'+what+'</li>').join('') || '<li class="ok">Capturing traffic.</li>';
      log.scrollTop = log.scrollHeight;
      $('#simAfter').textContent = finished ? run.after : 'The run explains itself here when it finishes.';
    }

    // Geometry. Devices, then the driver gate, then where the packets are going.
    const devices = [['Thermostat','.45'],['Camera','.104'],['Door sensor','.72'],['Smart plug','.133']];
    const targets = ['MQTT broker','Smart hub','Internet'];
    const gate = () => ({x:W*(small?.5:.5),w:small?34:54,top:H*.3});
    const deviceY = i => H*.36+i*H*.175, targetY = i => H*.4+i*H*.22;
    const slotY = i => H*.44+i*H*.115;
    const left = () => small?16:W*.05+16, right = () => W-(small?16:W*.05+16);
    function pathY(p,x) {
      const g = gate(), a = left(), b = right();
      return x<g.x ? deviceY(p.from)+(slotY(p.from)-deviceY(p.from))*smooth(clamp((x-a)/(g.x-g.w/2-a),0,1))
        : slotY(p.from)+(targetY(p.to)-slotY(p.from))*smooth(clamp((x-g.x-g.w/2)/(b-g.x-g.w/2),0,1));
    }
    const kinds = {portscan:{rate:7,to:1,w:30,h:15},synflood:{rate:26,to:1,w:15,h:8},udpflood:{rate:15,to:1,w:30,h:14},mirai:{rate:.9,to:2,w:26,h:15},slow:{rate:2.2,to:1,w:15,h:8}};
    const portsTried = [21,22,23,53,80,139,443,445,502,554];

    function advance(dt) {
      const key = tabs.find(t=>t.getAttribute('aria-pressed')==='true').dataset.scenario, kind = kinds[key];
      const attacking = kind && time>=run.from*WINDOW;
      devices.forEach((_,i) => {
        if(time<(due[i]||0) || (attacking && i===run.device)) return;
        due[i] = time+.62+((i*7+order++*3)%5)*.09;
        packets.push({from:i,to:[0,1,0,1][i],x:left(),w:small?12:17,h:small?7:9,speed:W*.27,shift:0});
      });
      if(attacking) for(burst+=dt*kind.rate*(small?.6:1);burst>=1;burst--) {
        const k = count++;
        packets.push({bad:true,from:run.device,to:kind.to,x:left()-(k*37%23),w:small?kind.w*.75:kind.w,h:kind.h,speed:W*(key==='mirai'?.24:.4+(k*13%9)*.015),
          shift:key==='mirai'?0:((k*29%13)/12-.5)*(key==='portscan'?16:18),label:key==='portscan'?portsTried[k%10]:key==='mirai'?'C2':''});
      }
      const g = gate(), wall = g.x-g.w/2;
      packets = packets.filter(p => {
        const before = p.x;
        p.x += p.speed*dt;
        if(p.bad && verdict.blocked && before<wall && p.x>=wall-p.w/2) {
          heat = Math.min(1,heat+.2);
          if(bits.length<70) for(let k=0;k<3;k++) bits.push({x:wall-3,y:pathY(p,wall)+p.shift*.3,vx:-50-((count+k)*47%120),vy:((count*31+k*59)%160)-80,life:1});
          return false;
        }
        return p.x<right();
      });
      bits = bits.filter(b => { b.x+=b.vx*dt; b.y+=b.vy*dt; b.vy+=230*dt; b.life-=dt*1.7; return b.life>0; });
      heat = Math.max(0,heat-dt*1.4);
    }

    function label(text,x,y,align,tone,size) {
      ctx.font = '500 '+(size||(small?12:14))+'px "Plex Mono",monospace';
      ctx.textAlign = align; ctx.fillStyle = tone;
      ctx.fillText(text,x,y);
    }
    function draw() {
      if(!W) return;
      const g = gate(), wall = g.x-g.w/2, blocked = verdict.blocked, attack = scenarios.normal!==run && time>=run.from*WINDOW;
      ctx.clearRect(0,0,W,H);
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 1; ctx.strokeStyle = BONE;
      ctx.globalAlpha = .17;
      const line = (p,a,b) => { ctx.beginPath(); for(let x=a;x<=b;x+=8) ctx[x===a?'moveTo':'lineTo'](x,pathY(p,x)); ctx.stroke(); };
      devices.forEach((_,i) => line({from:i,to:0},left(),wall));
      devices.forEach((_,i) => targets.forEach((_,j) => line({from:i,to:j},g.x+g.w/2,right())));
      ctx.globalAlpha = 1;
      // IoTGuard reads a copy and tells the driver what to drop.
      const brain = {x:g.x-(small?62:84),y:14,w:small?124:168,h:small?38:44};
      const order = blocked ? clamp((time-(verdict.at+1)*WINDOW)/.5,0,1) : 0;
      ctx.setLineDash([3,5]); ctx.strokeStyle = blocked?RED:MUTED;
      ctx.beginPath(); ctx.moveTo(g.x,brain.y+brain.h); ctx.lineTo(g.x,g.top); ctx.stroke();
      ctx.setLineDash([]);
      if(order>0 && order<1) { ctx.fillStyle = RED; ctx.fillRect(g.x-6,brain.y+brain.h+(g.top-brain.y-brain.h)*order-6,12,12); }
      ctx.fillStyle = RAISED; ctx.fillRect(brain.x,brain.y,brain.w,brain.h);
      ctx.strokeStyle = blocked?RED:verdict.state==='alert'||verdict.state==='strange'?AMBER:MUTED;
      ctx.strokeRect(brain.x+.5,brain.y+.5,brain.w-1,brain.h-1);
      ctx.fillStyle = ORANGE; ctx.fillRect(brain.x+10,brain.y+brain.h/2-4,8,8);
      label('IoTGuard',brain.x+27,brain.y+brain.h/2+1,'left',BONE);
      // Progress through the current window.
      ctx.fillStyle = TEAL; ctx.fillRect(brain.x,brain.y+brain.h-3,brain.w*(time>=TOTAL*WINDOW?1:(time/WINDOW)%1),3);

      if(heat>0) {
        const y = slotY(run.device), glow = ctx.createRadialGradient(wall,y,0,wall,y,H*.4);
        glow.addColorStop(0,RED+'66'); glow.addColorStop(1,RED+'00');
        ctx.globalAlpha = heat; ctx.fillStyle = glow; ctx.fillRect(wall-H*.4,y-H*.4,H*.4,H*.8); ctx.globalAlpha = 1;
      }
      for(const p of packets) {
        if(p.x>wall && p.x<g.x+g.w/2) continue;
        const y = pathY(p,p.x)+p.shift*(p.x<wall?1-.7*smooth(clamp((p.x-left())/(wall-left()),0,1)):.5), bad = p.bad && blocked && p.x<wall;
        ctx.fillStyle = bad?RED:p.bad?AMBER:TEAL;
        ctx.fillRect(p.x-p.w/2,y-p.h/2,p.w,p.h);
        if(p.label && !small) label(p.label,p.x,y+.5,'center',VOID,12);
        else if(p.bad) { ctx.fillStyle = VOID; ctx.fillRect(p.x-1,y-2.5,2,5); if(bad) ctx.fillRect(p.x-2.5,y-1,5,2); }
      }
      ctx.fillStyle = RED;
      for(const b of bits) { ctx.globalAlpha = b.life; ctx.fillRect(b.x-2,b.y-2,5,4); }
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#1b2528'; ctx.fillRect(g.x+g.w/2,g.top+8,8,H-g.top-16);
      ctx.fillStyle = RAISED; ctx.fillRect(wall,g.top,g.w,H-g.top-8);
      ctx.fillStyle = BONE; ctx.globalAlpha = .2; ctx.fillRect(wall,g.top,g.w,1); ctx.fillRect(wall,g.top,1,H-g.top-8); ctx.globalAlpha = 1;
      devices.forEach((_,i) => {
        const y = slotY(i), shut = blocked && order>=1 && i===run.device, tall = i===run.device?22:14;
        ctx.fillStyle = VOID; ctx.fillRect(wall,y-tall/2,g.w,tall);
        if(shut) {
          ctx.save(); ctx.beginPath(); ctx.rect(wall,y-tall/2,g.w,tall); ctx.clip();
          ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.beginPath();
          for(let k=-tall;k<g.w;k+=9) { ctx.moveTo(wall+k,y+tall/2); ctx.lineTo(wall+k+tall,y-tall/2); }
          ctx.stroke(); ctx.restore(); ctx.lineWidth = 1;
        }
        ctx.fillStyle = shut?RED:TEAL; ctx.fillRect(wall+5,y-tall/2-6,7,3);
      });
      label(small?'Driver':'Network driver',g.x+(small?0:g.w/2+18),g.top-(small?9:-10),small?'center':'left',MUTED);
      devices.forEach(([name,ip],i) => {
        const y = deviceY(i), source = i===run.device && attack;
        if(i===1 && run===scenarios.portscan) { name = 'Laptop'; ip = '.189'; }
        ctx.fillStyle = source?(blocked?RED:AMBER):BONE; ctx.fillRect(left()-9,y-9,18,18);
        if(source) { ctx.fillStyle = VOID; if(blocked) { ctx.save(); ctx.translate(left(),y); ctx.rotate(Math.PI/4); ctx.fillRect(-6,-1.5,12,3); ctx.fillRect(-1.5,-6,3,12); ctx.restore(); } else { ctx.fillRect(left()-1.5,y-6,3,7); ctx.fillRect(left()-1.5,y+3,3,3); } }
        label(small?name:name+' '+ip,left()-9,y-21,'left',source?(blocked?RED:AMBER):MUTED);
      });
      targets.forEach((name,i) => {
        const y = targetY(i);
        ctx.strokeStyle = BONE; ctx.fillStyle = VOID; ctx.fillRect(right()-9,y-9,18,18); ctx.strokeRect(right()-8.5,y-8.5,17,17);
        label(name,right()+9,y-21,'right',MUTED);
      });
    }

    function tick(now) {
      const dt = Math.min(50,now-last)/1000*speed;
      last = now;
      time = Math.min(TOTAL*WINDOW,time+dt);
      if(time>=TOTAL*WINDOW) playing = false;
      render(); advance(dt); draw();
      if(playing) frame = requestAnimationFrame(tick);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      if(motion.matches) playing = false;
      render(); draw();
      if(playing && visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }
    function rewind() { time = 0; done = -1; packets = []; bits = []; due = []; heat = 0; burst = 0; order = 0; count = 0; $('#simShapList').innerHTML = ''; }
    function pick(tab,start) {
      press(tabs,tab);
      run = scenarios[tab.dataset.scenario];
      $('#simSource').textContent = run.source;
      rewind();
      // With motion off, go straight to the result. Reset then steps through it.
      if(motion.matches) time = TOTAL*WINDOW; else playing = start;
      refresh();
    }
    tabs.forEach(tab => tab.onclick = () => { window.siteTone(tab.dataset.scenario==='normal'?700:350,tab.dataset.scenario==='normal'?900:150,.12,'triangle',.08); started = true; pick(tab,true); });
    play.onclick = () => {
      started = true;
      if(time>=TOTAL*WINDOW) rewind();
      if(motion.matches) { if(done>=0) time += WINDOW; } else playing = !playing;
      refresh();
    };
    $('#simReset').onclick = () => { started = true; playing = false; rewind(); refresh(); };
    speeds.forEach(b => b.onclick = () => { speed = Number(b.dataset.speed); press(speeds,b); });
    motion.addEventListener('change',refresh);
    document.addEventListener('visibilitychange',refresh);
    new ResizeObserver(() => {
      W = canvas.clientWidth; H = canvas.clientHeight; small = W<620;
      const dpr = Math.min(1.75,devicePixelRatio);
      canvas.width = W*dpr; canvas.height = H*dpr; ctx.scale(dpr,dpr);
      draw();
    }).observe(canvas);
    let started = false;
    // Start by itself once, the first time it is properly in view.
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if(entry.intersectionRatio>.6 && !started) { started = true; if(!motion.matches) playing = true; }
      refresh();
    },{threshold:[0,.61]}).observe(canvas);
    pick(tabs[2],false);
    document.fonts.ready.then(draw);
    return {judge,scenarios};
  })();
  window.iotguardSimulator = simulator;

  /* Packet stream. The pattern buttons also drive the signal line in product.js. */
  (() => {
    const list = $('#packetLog'), detail = $('#packetDetail'), filters = all('.filters button'), patterns = all('.patterns button');
    const names = {allowed:'✓ Allowed',alerted:'! Alerted',blocked:'× Blocked'};
    const calm = [
      ['MQTT','192.168.1.45','192.168.1.5:1883','118 B','The thermostat sends its usual reading to the MQTT broker.'],
      ['CoAP','192.168.1.72','192.168.1.20:5683','64 B','The door sensor reports its state to the smart hub.'],
      ['HTTPS','192.168.1.20','203.0.113.20:443','1,420 B','The smart hub fetches an update over an encrypted connection.'],
      ['MQTT','192.168.1.16','192.168.1.5:1883','96 B','The smart plug reports its power use.'],
      ['DNS','192.168.1.45','192.168.1.1:53','71 B','The thermostat looks up an address before it connects.']
    ];
    const ports = [21,22,23,53,80,139,443,445,502,554,1883,8080];
    const VISIBLE = 9;
    let mode = 0, made = 0, attacks = 0, rows = [], filter = 'all', chosen, seen = false, hold = false, timer;

    function make() {
      const k = made++, time = new Date().toISOString().slice(11,19);
      const usual = () => { const [proto,from,to,size,why] = calm[k%5]; return {time,proto,from,to,size,verdict:'allowed',why,facts:'Score 0.035. Below 0.65'}; };
      if(mode===0 || k%4===3) return usual();
      const n = attacks++;
      if(mode===1) return {time,proto:'TCP SYN',from:'192.168.1.104',to:'192.168.1.20:80',size:'60 B',
        ...(n<2 ? {verdict:'allowed',why:'It arrived before the first 10-second window was scored.',facts:'Not scored yet'}
          : {verdict:'blocked',why:'The source is on the blocklist. The network driver drops the packet before the kernel handles it.',facts:'Score 0.969. 86% of connections never finished'})};
      return {time,proto:'TCP',from:'192.168.1.189',to:'192.168.1.20:'+ports[n%12],size:'60 B',
        ...(n<5 ? {verdict:'alerted',why:'The device tries one port after another. IoTGuard raises an alert, but the packet still passes.',facts:'Score 0.863. Between 0.65 and 0.95'}
          : {verdict:'blocked',why:'Three alerts in five windows put the source on the blocklist.',facts:'Score 0.930. Third alert in five windows'})};
    }
    function describe(row) {
      detail.innerHTML = row ? '<p class="tag '+row.verdict+'">'+names[row.verdict]+'</p><h3>'+row.why+'</h3><dl>'+
        [['From',row.from],['To',row.to],['Protocol',row.proto],['Size',row.size],['Window',row.facts],['Time',row.time+' UTC']]
          .map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl>' : '<p>Select a packet to see its details.</p>';
    }
    function render(entering) {
      const shown = rows.filter(r => filter==='all' || r.verdict===filter).slice(0,VISIBLE);
      filters.forEach(b => b.dataset.count = b.dataset.filter==='all' ? rows.length : rows.filter(r=>r.verdict===b.dataset.filter).length);
      list.innerHTML = shown.map((r,i) => '<li class="'+r.verdict+(entering && i===0 && shown[0]===rows[0]?' new':'')+'"><button type="button" data-row="'+rows.indexOf(r)+'" aria-pressed="'+(r===chosen)+'"><b>'+
        names[r.verdict]+'</b><span>'+r.proto+'</span><span>'+r.from+'</span><span>'+r.to+'</span><span>'+r.size+'</span></button></li>').join('') ||
        '<li class="empty">No '+filter+' packets in this pattern. '+(filter==='allowed'?'':'Try '+(filter==='blocked'?'SYN flood':'Port scan')+'.')+'</li>';
    }
    function select(row) { chosen = row; describe(row); all('#packetLog button').forEach(b => b.setAttribute('aria-pressed',String(rows[b.dataset.row]===row))); }
    list.addEventListener('click',e => { const b = e.target.closest('button'); if(b) select(rows[b.dataset.row]); });
    // Hold the stream still while someone is reading or using it.
    list.addEventListener('pointerover',e => { hold = true; const b = e.pointerType==='mouse' && e.target.closest('button'); if(b) select(rows[b.dataset.row]); });
    list.addEventListener('pointerleave',() => hold = false);
    list.addEventListener('focusin',() => hold = true);
    list.addEventListener('focusout',() => hold = false);
    filters.forEach(b => b.onclick = () => { filter = b.dataset.filter; press(filters,b); render(); });
    function setPattern(i) {
      mode = i; made = attacks = 0; rows = [];
      for(let k=0;k<14;k++) rows.unshift(make());
      const best = rows.find(r => r.verdict!=='allowed') || rows[0];
      render();
      select(best);
    }
    patterns.forEach((b,i) => b.addEventListener('click',() => setPattern(i)));
    setPattern(0);
    function pump() {
      clearInterval(timer);
      if(seen && !motion.matches) timer = setInterval(() => {
        if(hold || document.hidden) return;
        rows.unshift(make());
        rows.length = Math.min(rows.length,60);
        render(true);
      },1100);
    }
    motion.addEventListener('change',pump);
    new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; pump(); }).observe(list);
  })();

  /* Fleet. Each gateway asks for new rules at its own check-in, so they update one by one. */
  (() => {
    const map = $('.map'), links = $('.links'), hub = $('.hub'), sites = all('.site');
    const button = $('#fleetBroadcastBtn'), status = $('#fleetStatus'), rule = $('#hubRule');
    const routes = [];
    let running = false;
    const wait = ms => new Promise(done => setTimeout(done,motion.matches?0:ms));

    function layout() {
      const area = map.getBoundingClientRect(), h = hub.getBoundingClientRect();
      const wide = getComputedStyle(hub).gridRowEnd==='span 2';
      links.innerHTML = sites.map((site,i) => {
        const s = site.getBoundingClientRect(), left = s.left<h.left+h.width/2;
        const end = (left?s.right:s.left)-area.left, y = s.top+s.height/2-area.top;
        const x = wide ? (left?h.left:h.right)-area.left : h.left+h.width/2-area.left;
        const start = wide ? h.top+h.height*(i<2?.32:.68)-area.top : h.bottom-area.top;
        routes[i] = wide ? 'M'+x+' '+start+'H'+(x+end)/2+'V'+y+'H'+end : 'M'+x+' '+start+'V'+y+'H'+end;
        return '<path d="'+routes[i]+'"/>';
      }).join('');
    }
    async function send(i,towardHub) {
      if(motion.matches) return;
      const parcel = document.createElement('i');
      parcel.className = 'parcel'+(towardHub?'':' rule');
      parcel.style.offsetPath = 'path("'+routes[i]+'")';
      map.append(parcel);
      const trip = ['0%','100%'];
      if(towardHub) trip.reverse();
      await parcel.animate({offsetDistance:trip},{duration:650,easing:'cubic-bezier(.4,0,.3,1)'}).finished.catch(()=>{});
      parcel.remove();
    }
    function set(site,state,text,checked) {
      site.dataset.state = state;
      site.querySelector('.site-state').textContent = text;
      if(checked) site.querySelector('small').textContent = checked;
    }
    button.onclick = async () => {
      if(running) return;
      running = true;
      button.setAttribute('aria-disabled','true');
      window.siteTone(440,880,.2,'square',.08);
      sites.forEach(site => set(site,'waiting','Waiting for its next check-in'));
      hub.dataset.rule = 'true';
      rule.textContent = 'Block 192.168.1.104';
      status.textContent = 'Rule stored. Each gateway collects it when it checks in.';
      await Promise.all([2,0,3,1].map(async (i,turn) => {
        await wait(700+turn*1000);
        set(sites[i],'asking','Checking in');
        await send(i,true);
        await send(i,false);
        set(sites[i],'blocked','× Blocks 192.168.1.104','Seen just now');
      }));
      status.textContent = 'All four gateways have the rule.';
      button.textContent = 'Share it again';
      button.removeAttribute('aria-disabled');
      window.siteTone(800,1200,.12,'sine',.08);
      running = false;
    };
    new ResizeObserver(layout).observe(map);
    document.fonts.ready.then(layout);
  })();

  /* Audit log. Recomputes every hash: SHA-256 of the previous hash followed by the entry. */
  (() => {
    const blocks = all('.audit-block'), verify = $('#verifyChainBtn'), tamper = $('#tamperBtn'), result = $('#auditVerificationResult');
    const second = blocks[1], original = second.dataset.entry, title = second.querySelector('.block-action'), words = title.textContent;
    let run = 0;
    function clear() { run++; blocks.forEach(b => { delete b.dataset.check; b.querySelector('.block-check').textContent = ''; }); result.textContent = ''; }
    tamper.onclick = () => {
      const changed = tamper.getAttribute('aria-pressed')!=='true';
      tamper.setAttribute('aria-pressed',String(changed));
      tamper.textContent = changed ? 'Undo the change' : 'Change entry 2';
      second.dataset.entry = changed ? original.replace('.104','.105') : original;
      title.textContent = changed ? words.replace('.104','.105') : words;
      clear();
      result.textContent = changed ? 'Someone changed the address in entry 2. Verify the chain to find it.' : 'Entry 2 is back to its original text.';
    };
    verify.onclick = async () => {
      clear();
      const mine = run;
      let previous = '0'.repeat(64), broken = 0;
      for(const [i,block] of blocks.entries()) {
        block.dataset.check = 'busy';
        const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(previous+block.dataset.entry));
        if(!motion.matches) await new Promise(done => setTimeout(done,420));
        if(mine!==run) return;
        const hash = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2,'0')).join('');
        const linked = block.dataset.prev===previous, ok = linked && block.dataset.hash===hash;
        block.dataset.check = ok ? 'ok' : 'bad';
        block.querySelector('.block-check').textContent = ok ? '✓ Matches' : linked ? '× Text was changed' : '× Link is broken';
        if(!ok && !broken) broken = i+1;
        previous = hash;
      }
      result.textContent = broken ? 'The chain breaks at entry '+broken+'. Nothing from there on can be trusted.' : 'All 3 example entries are unchanged.';
      window.siteTone(broken?300:880,broken?150:1320,.15,'sine',.1);
    };
  })();

  /* Technique matrix. */
  (() => {
    const cells = all('.technique-cell'), note = $('#techniqueNote');
    const states = {demo:'Used in a demo',labelled:'Labelled by IoTGuard',none:'Not labelled yet'};
    function show(cell) {
      press(cells,cell);
      const {state,run} = cell.dataset;
      note.innerHTML = '<div><h4><code>'+cell.querySelector('code').textContent+'</code>'+cell.querySelector('b').textContent+'</h4><p>'+cell.dataset.note+'</p></div>'+
        (run ? '<a class="button" href="#simulator" data-run="'+run+'">Run the '+$('.scenario-tab[data-scenario='+run+'] b').textContent+' demo</a>' : '<p>'+states[state]+'</p>');
    }
    cells.forEach(cell => cell.onclick = () => show(cell));
    note.addEventListener('click',e => { const link = e.target.closest('a'); if(link) $('.scenario-tab[data-scenario='+link.dataset.run+']').click(); });
    show(cells.find(cell => cell.dataset.run==='synflood'));
  })();

  /* Alert exports. */
  (() => {
    const siemSnippets = {
    // Output of IoTGuard's own exporter for one example event. The STIX sample shows only the indicator.
    cef: `CEF:0|IoTGuard|EdgeIPS|4.0|DDoS-SYN|DDoS-SYN Detection|8|src=192.168.1.104 cnt=1 act=BLOCK cat=DDoS-SYN cfp1=0.9695 cfp1Label=AnomalyScore cs1=TA0040 - Impact cs1Label=MitreTactic cs2=T1498.001 - Direct Network Flood cs2Label=MitreTechnique rt=1793904334000`,
    syslog: `<130>1 2026-11-05T18:45:34.000Z edge-gateway-01 iotguard 4092 DDoS_SYN [iotguard@53457 src_ip="192.168.1.104" score="0.97" category="DDoS-SYN" action="BLOCK"] CEF:0|IoTGuard|EdgeIPS|4.0|DDoS-SYN|DDoS-SYN Detection|8|src=192.168.1.104 cnt=1 act=BLOCK cat=DDoS-SYN cfp1=0.9695 cfp1Label=AnomalyScore cs1=TA0040 - Impact cs1Label=MitreTactic cs2=T1498.001 - Direct Network Flood cs2Label=MitreTechnique rt=1793904334000`,
    stix: `{
  "type": "bundle",
  "id": "bundle--0c36d5a4-98c2-4390-be07-daed81f90cef",
  "objects": [
    {
      "type": "indicator",
      "spec_version": "2.1",
      "id": "indicator--4dc79b8f-3110-57f7-8cc8-0d2f7c2b0881",
      "created": "2026-11-05T18:45:34.000Z",
      "modified": "2026-11-05T18:45:34.000Z",
      "name": "Malicious Network Traffic from 192.168.1.104",
      "description": "IoTGuard detected DDoS-SYN activity from 192.168.1.104 with anomaly score 0.97.",
      "indicator_types": [
        "malicious-activity",
        "anomalous-activity"
      ],
      "pattern": "[ipv4-addr:value = '192.168.1.104']",
      "pattern_type": "stix",
      "pattern_version": "2.1",
      "valid_from": "2026-11-05T18:45:34.000Z",
      "confidence": 96,
      "created_by_ref": "identity--a864d3e5-8204-4b5c-b17b-9df2c2194911"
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
    // The exact text to mark in each example, a short name, and what it means.
    const fields = {
      cef: {file:'alert.cef',parts:[
        ['CEF:0','Format','Common Event Format, version 0.'],
        ['IoTGuard|EdgeIPS|4.0','Sender','The product that raised the alert and its version.'],
        ['|8|','Severity','8 out of 10.'],
        ['src=192.168.1.104','Source','The device that sent the traffic.'],
        ['act=BLOCK','Action','What IoTGuard decided to do.'],
        ['cfp1=0.9695','Score','The threat score, from 0 to 1.'],
        ['cs2=T1498.001 - Direct Network Flood','Technique','The MITRE ATT&CK name for this attack.']]},
      syslog: {file:'alert.log',parts:[
        ['<130>','Priority','A critical message from a local program.'],
        ['2026-11-05T18:45:34.000Z','Time','When it happened, in UTC.'],
        ['edge-gateway-01','Gateway','The machine that sent the alert.'],
        ['DDoS_SYN','Message type','The kind of attack.'],
        ['[iotguard@53457 src_ip="192.168.1.104" score="0.97" category="DDoS-SYN" action="BLOCK"]','Details','The main facts as named values, easy to search.'],
        ['CEF:0','Full event','The same alert in CEF follows, for tools that read it.']]},
      stix: {file:'indicator.json',parts:[
        ['"type": "indicator"','Type','A sign of an attack that other tools can look for.'],
        ['"description": "IoTGuard detected DDoS-SYN activity from 192.168.1.104 with anomaly score 0.97."','Description','What happened, in one sentence.'],
        ['"pattern": "[ipv4-addr:value = \'192.168.1.104\']"','Pattern','What to match: traffic from this address.'],
        ['"valid_from": "2026-11-05T18:45:34.000Z"','Valid from','When the sign starts to count.'],
        ['"confidence": 96','Confidence','The threat score as a percentage.']]},
      openapi: {file:'openapi.yaml',parts:[
        ['openapi: 3.1.0','Format','The version of the API description.'],
        ['/api/v1/soc/kpis','Numbers','How fast attacks were found and answered.'],
        ['mttd_ms, mttr_ms','Times','Average time to detect and to respond, in milliseconds.'],
        ['/api/v1/audit/verify','Audit check','Checks every link in the audit log.']]}
    };
    const tabs = all('.siem-tab'), preview = $('#siemCodePreview'), list = $('#siemFields');
    const safe = text => text.replace(/&/g,'&amp;').replace(/</g,'&lt;');
    function mark(n) {
      preview.querySelectorAll('mark').forEach(el => el.classList.toggle('on',el.dataset.n===n));
      list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.n===n)));
      // Scroll only the code panel, never the page.
      const el = preview.querySelector('.on');
      if(el) preview.scrollTop = el.offsetTop-preview.offsetTop-preview.clientHeight/2;
    }
    function show(tab) {
      const key = tab.dataset.siem, text = siemSnippets[key], {file,parts} = fields[key];
      press(tabs,tab);
      $('#siemFile').textContent = file;
      let from = 0;
      preview.innerHTML = parts.map(([part],i) => {
        const at = text.indexOf(part,from), before = text.slice(from,at);
        from = at+part.length;
        return safe(before)+'<mark data-n="'+i+'">'+safe(part)+'</mark>';
      }).join('')+safe(text.slice(from));
      list.innerHTML = parts.map(([,name,why],i) => '<li><button type="button" data-n="'+i+'" aria-pressed="false"><b>'+name+'</b>'+why+'</button></li>').join('');
      mark('0');
      preview.scrollTop = 0;
    }
    tabs.forEach(tab => tab.onclick = () => { show(tab); window.siteTone(600,750,.06,'sine',.04); });
    const pickField = e => { const b = e.target.closest('button'); if(b) mark(b.dataset.n); };
    list.addEventListener('click',pickField);
    list.addEventListener('pointerover',e => { if(e.pointerType==='mouse') pickField(e); });
    show(tabs[0]);
  })();
})();
