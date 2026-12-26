// Share one motion preference across canvas, diagrams and demo timers.
window.siteMotion = new EventTarget();
(() => {
  const state=window.siteMotion;
  const system=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=document.querySelector('#siteMotion');
  function setPaused(value){
    state.matches=value;
    document.documentElement.classList.toggle('motion-off',value);
    toggle.textContent=value?'▶':'Ⅱ';
    toggle.title=value?'Play all animations':'Pause all animations';
    toggle.setAttribute('aria-label',toggle.title);
    state.dispatchEvent(new Event('change'));
  }
  state.toggle=()=>setPaused(!state.matches);
  toggle.onclick=state.toggle;
  system.onchange=()=>setPaused(system.matches);
  setPaused(system.matches && new URLSearchParams(location.search).get('motion')!=='on');
})();
// The packet gate. Traffic crosses from left to right, one lane per device.
// A flood shows the order IoTGuard works in: score, explain, then drop.
(() => {
  const $ = s => document.querySelector(s);
  const canvas = $('#river'), ctx = canvas.getContext('2d');
  const launch = $('#launch'), motion = $('#motion'), panel = $('.instrument');
  const scoreText = $('#heroScore'), needle = $('#heroNeedle'), tally = $('#blocked');
  const deviceText = $('#heroDevices'), steps = [...document.querySelectorAll('.sequence li')];
  const reduced = window.siteMotion;
  const css = getComputedStyle(document.documentElement);
  const color = name => css.getPropertyValue('--'+name).trim();
  const [VOID,PANEL,RAISED,BONE,MUTED,TEAL,ORANGE,RED,AMBER] =
    ['void','panel','raised','bone','muted','signal','action','threat','warn'].map(color);
  const mark = new Path2D('M32 1 59 12v9L32 10 14 17.5V29c0 9.4 5.7 16.1 18 23.7C41.6 46.8 47.2 41.4 49.2 35H32v-9h27v3c0 14.9-9.6 24.2-27 34C14.6 53.2 5 43.9 5 29V12Z');

  const lanes = [
    {from:'MQTT 192.168.1.45', to:'Thermostat'},
    {from:'CoAP 192.168.1.72', to:'Door sensor'},
    {from:'TCP 192.168.1.104', to:'Camera', source:true},
    {from:'HTTPS 192.168.1.20', to:'Smart hub'},
    {from:'MQTT 192.168.1.16', to:'Smart plug'}
  ];
  const middle = 2, FLOOD = 9, ALERT = .65, BLOCK = .95;
  const waiting = steps.map(li => li.querySelector('span').textContent);
  const found = [
    '114 connections in one window, and 86% never finish. The score passes 0.65.',
    'No web traffic (+1.46) and no resets (+1.06) raised it most. MITRE ATT&CK T1498.001.',
    'The score passes 0.95. The network driver drops every packet from this source.'
  ];
  // The captions above the canvas need the first few pixels.
  const lift = 26;
  let W=0, H=0, mobile=false, gateX=0, gateW=0;
  let visible=false, frame, last=0, clock=0, flood=-1, score=.018, blocked=0, step=0, heat=0;
  let packets=[], shards=[], due=lanes.map((_,i)=>i*.3), burst=0;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const smooth = t => t*t*(3-2*t);

  // Lanes run wide at the edges and close up at the gate.
  function laneY(i,x) {
    const away = smooth(clamp((Math.abs(x-gateX)-gateW/2)/(W*.3),0,1));
    return lift+(H-lift)/2 + (i-middle)*((H-lift)/lanes.length)*(.8+.2*away);
  }
  function rise(t) { return .018+.951*smooth(clamp((t-.5)/2.9,0,1)); }

  function show(next) {
    step = next;
    steps.forEach((li,i) => {
      li.dataset.on = String(i<next);
      li.querySelector('span').textContent = i<next ? found[i] : waiting[i];
    });
    panel.dataset.state = ['normal','alert','alert','blocked'][next];
    deviceText.textContent = ['Normal','Under load','Under load','Protected'][next];
  }
  function readouts() {
    scoreText.textContent = score.toFixed(3);
    needle.style.transform = 'translateX('+(score*100).toFixed(1)+'%)';
    tally.textContent = blocked.toLocaleString('en');
  }

  function advance(dt) {
    clock += dt;
    if(flood>=0) {
      flood += dt;
      score = rise(flood);
      const next = score>=BLOCK ? 3 : flood>2.45 ? 2 : score>=ALERT ? 1 : 0;
      if(next>step) show(next);
      if(flood>FLOOD) { flood=-1; launch.disabled=false; launch.textContent='Launch it again'; }
      for(burst+=dt*(mobile?18:34);burst>1;burst--)
        packets.push({x:-20-Math.random()*40,lane:middle,bad:true,shift:(Math.random()-.5)*H*.13,speed:W*(.42+Math.random()*.16)});
    } else score += (.018+.006*Math.sin(clock*1.7)-score)*Math.min(1,dt*1.4);

    lanes.forEach((lane,i) => {
      if(clock<due[i] || (lane.source && (flood>=0 || step===3))) return;
      due[i] = clock+(mobile?1.5:.95)+(i*37%11)*.05;
      packets.push({x:-30,lane:i,bad:false,shift:0,speed:W*.15});
    });
    const stop = gateX-gateW/2;
    packets = packets.filter(p => {
      const before = p.x;
      p.x += p.speed*dt;
      if(p.bad && step===3 && before<stop && p.x>=stop-6) {
        blocked++;
        heat = Math.min(1,heat+.12);
        const y = laneY(p.lane,stop)+p.shift*.6;
        if(shards.length<90) for(let k=0;k<2;k++)
          shards.push({x:stop-4,y,vx:-60-Math.random()*150,vy:(Math.random()-.5)*190,life:1});
        return false;
      }
      return p.x<W+40;
    });
    shards = shards.filter(s => {
      s.x += s.vx*dt; s.y += s.vy*dt; s.vy += 260*dt; s.life -= dt*1.5;
      return s.life>0;
    });
    heat = Math.max(0,heat-dt*1.1);
  }

  function drawPacket(p) {
    const y = laneY(p.lane,p.x)+p.shift*(Math.abs(p.x-gateX)<gateW ? .6 : 1);
    const w = mobile?14:22, h = mobile?7:9;
    if(!p.bad) {
      ctx.fillStyle = TEAL;
      ctx.fillRect(p.x-w/2,y-h/2,w,h);
      ctx.fillStyle = VOID;
      ctx.fillRect(p.x-w/2+4,y-1,w*.3,2);
      return;
    }
    // Before the block the source is only suspicious. After it, every packet carries a cross.
    const threat = step===3 && p.x<gateX;
    ctx.fillStyle = threat ? RED : AMBER;
    ctx.fillRect(p.x-w/2,y-h/2,w,h);
    ctx.strokeStyle = VOID;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if(threat) { ctx.moveTo(p.x-3,y-3);ctx.lineTo(p.x+3,y+3);ctx.moveTo(p.x+3,y-3);ctx.lineTo(p.x-3,y+3); }
    else { ctx.moveTo(p.x,y-3);ctx.lineTo(p.x,y+1);ctx.moveTo(p.x,y+2);ctx.lineTo(p.x,y+3.5); }
    ctx.stroke();
  }

  function drawGate() {
    const x = gateX-gateW/2, top = 6, h = H-12;
    if(heat>0) {
      const g = ctx.createRadialGradient(x,laneY(middle,x),0,x,laneY(middle,x),H*.62);
      g.addColorStop(0,RED+'66');
      g.addColorStop(1,RED+'00');
      ctx.globalAlpha = heat;
      ctx.fillStyle = g;
      ctx.fillRect(x-H*.62,0,H*.62,H);
      ctx.globalAlpha = 1;
    }
    // A slab with a thick side, so it stands in the traffic.
    const side = gateW*.24;
    ctx.fillStyle = '#1b2528';
    ctx.beginPath();
    ctx.moveTo(x+gateW,top);ctx.lineTo(x+gateW+side,top+side*.7);ctx.lineTo(x+gateW+side,top+h-side*.7);ctx.lineTo(x+gateW,top+h);
    ctx.fill();
    ctx.fillStyle = RAISED;
    ctx.fillRect(x,top,gateW,h);
    ctx.fillStyle = BONE;
    ctx.globalAlpha = .16;
    ctx.fillRect(x,top,gateW,1);
    ctx.fillRect(x,top,1,h);
    for(let i=1;i<h/9;i++) ctx.fillRect(x+gateW-(i%5?5:10),top+i*9,i%5?5:10,1);
    ctx.globalAlpha = 1;
    lanes.forEach((lane,i) => {
      const y = laneY(i,gateX), shut = lane.source && step===3;
      const tall = lane.source ? H*.1 : mobile?13:17;
      ctx.fillStyle = VOID;
      ctx.fillRect(x,y-tall/2,gateW,tall);
      if(shut) {
        // Closed port: hatched, so it reads without colour.
        ctx.save();
        ctx.beginPath();ctx.rect(x,y-tall/2,gateW,tall);ctx.clip();
        ctx.strokeStyle = RED;ctx.lineWidth = 3;
        ctx.beginPath();
        for(let k=-tall;k<gateW+tall;k+=10){ctx.moveTo(x+k,y+tall/2);ctx.lineTo(x+k+tall,y-tall/2)}
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = shut ? RED : lane.source && step>0 ? AMBER : TEAL;
      ctx.fillRect(x+7,y-tall/2-9,10,4);
    });
    const s = gateW*(mobile?.5:.42)/64;
    ctx.save();
    ctx.translate(gateX-32*s,laneY(1,gateX)/2+laneY(2,gateX)/2-32*s-2);
    ctx.scale(s,s);
    // A dark edge keeps the mark readable over a closed port.
    ctx.strokeStyle = VOID;
    ctx.lineWidth = 12;
    ctx.stroke(mark);
    ctx.fillStyle = ORANGE;
    ctx.fill(mark);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0,0,W,H);
    ctx.lineWidth = 1;
    lanes.forEach((lane,i) => {
      ctx.strokeStyle = BONE;
      ctx.globalAlpha = .15;
      ctx.beginPath();
      for(let x=0;x<=W;x+=12) ctx[x?'lineTo':'moveTo'](x,laneY(i,x));
      ctx.stroke();
      ctx.globalAlpha = 1;
    });
    packets.filter(p=>p.x<gateX-gateW/2+8 || p.x>gateX-gateW/2).forEach(drawPacket);
    drawGate();
    ctx.fillStyle = RED;
    for(const s of shards) { ctx.globalAlpha = s.life; ctx.fillRect(s.x-3,s.y-2,6,4); }
    ctx.globalAlpha = 1;
    if(mobile) return;
    ctx.font = '500 13px "Plex Mono",monospace';
    ctx.textBaseline = 'middle';
    const inset = Math.max(24,W*.045);
    lanes.forEach((lane,i) => {
      const live = lane.source && step>0;
      const left = lane.source && step===3 ? '× '+lane.from+' blocked' : live ? '! '+lane.from+' flood' : lane.from;
      const y = laneY(i,0);
      for(const [text,x,tone] of [[left,inset,live?(step===3?RED:AMBER):MUTED],[lane.to,W-inset-ctx.measureText(lane.to).width,BONE]]) {
        ctx.fillStyle = VOID;
        ctx.fillRect(x-10,y-11,ctx.measureText(text).width+20,22);
        ctx.fillStyle = tone;
        ctx.fillText(text,x,y+.5);
      }
    });
  }

  function tick(now) {
    const dt = Math.min(50,now-last)/1000;
    last = now;
    advance(dt);
    readouts();
    draw();
    frame = requestAnimationFrame(tick);
  }
  // A still frame for paused or reduced motion: traffic spread along each lane.
  function still() {
    shards = []; heat = step===3 ? .8 : 0;
    packets = lanes.flatMap((lane,i) => Array.from({length:7},(_,k)=>({lane:i,x:W*(.06+k*.145+(i%2)*.05),shift:0,bad:false})));
    if(step) packets = packets.filter(p=>p.lane!==middle).concat(Array.from({length:26},(_,k)=>
      ({lane:middle,bad:true,x:(gateX-gateW/2-10)*(k+1)/26,shift:((k*53%17)/17-.5)*H*.13})));
    readouts();
    draw();
  }
  function refresh() {
    cancelAnimationFrame(frame);
    motion.classList.toggle('paused',reduced.matches);
    motion.setAttribute('aria-label',reduced.matches?'Play animation':'Pause animation');
    if(reduced.matches) { if(W) still(); }
    else if(visible && !document.hidden) { last=performance.now(); frame=requestAnimationFrame(tick); }
  }
  launch.onclick = () => {
    if(reduced.matches) {
      // Motion is off, so go straight to the outcome.
      score = .969; blocked += 26; show(3); still();
      return;
    }
    show(0);
    flood = 0; burst = 0; score = .018;
    launch.disabled = true;
    launch.textContent = 'Flood running';
  };
  motion.onclick = reduced.toggle;
  reduced.addEventListener('change',()=>{
    if(reduced.matches && flood>=0) { flood=-1; score=.969; show(3); launch.disabled=false; launch.textContent='Launch it again'; }
    if(!reduced.matches) packets=[];
    refresh();
  });
  document.addEventListener('visibilitychange',refresh);
  new ResizeObserver(() => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    mobile = W<=800;
    gateX = W*(mobile?.48:.5);
    gateW = clamp(W*.085,58,150);
    const dpr = Math.min(1.75,devicePixelRatio);
    canvas.width = W*dpr; canvas.height = H*dpr;
    ctx.scale(dpr,dpr);
    if(reduced.matches) still(); else draw();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; refresh(); }).observe(canvas);
  document.fonts.ready.then(() => { if(reduced.matches && W) still(); });
})();
