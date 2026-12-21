// Orthographic globe, with a tilted axis and elevated great-circle routes.
(() => {
  const canvas = document.querySelector('#globe');
  const ctx = canvas.getContext('2d');
  const button = document.querySelector('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rad = Math.PI / 180;
  const { sin, cos, sqrt } = Math;
  const points = [];
  const xyz = (lat, lon) => [cos(lat*rad)*sin(lon*rad), sin(lat*rad), cos(lat*rad)*cos(lon*rad)];

  for (let lat = -85; lat < 86; lat += .95) {
    const row = landRows[Math.round((lat+90)*2)];
    let i = 0;
    for (let lon = -180; lon < 180; lon += .95/cos(lat*rad)) {
      while (row[i] < lon*2) i++;
      if (i%2) points.push(xyz(lat, lon));
    }
  }

  const cities = [[51,0],[40,-74],[35,139],[25,55],[1,104],[-23,-46],[-33,18],[19,73],
    [6,3],[55,37],[31,121],[30,31],[37,-122],[-1,37],[60,11],[15,-17],[46,7],[40,116],[-6,106],[41,29]];
  const hubs = cities.map(v => xyz(...v));
  const routes = [[0,1],[0,3],[0,8],[0,9],[1,5],[5,15],[6,13],[3,7],[7,4],[3,10],[9,17],
    [8,11],[13,3],[11,16],[16,19],[2,4],[14,12],[15,0],[18,6],[5,8],[9,3],[14,2],[6,8],[12,2]];
  const paths = routes.map(([a,b]) => {
    const distance = Math.hypot(...hubs[a].map((v,i) => v-hubs[b][i]));
    return Array.from({length:81}, (_,i) => {
      const t = i/80;
      const v = hubs[a].map((n,j) => n*(1-t)+hubs[b][j]*t);
      const scale = (1+.23*distance*sin(t*Math.PI))/Math.hypot(...v);
      return v.map(n => n*scale);
    });
  });

  let paused = reduced.matches, visible = false, elapsed = 0, last = 0, frame;
  function glow(x,y,r,color) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function dot(x,y,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  function draw() {
    const progress = paused ? 0 : Math.min(1,scrollY/innerHeight);
    const angle = (28+elapsed*1.35+progress*36)*rad;
    const c = cos(angle), s = sin(angle);
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const size = canvas.width/1000;
    ctx.setTransform(size,0,0,size,canvas.width/2,canvas.height/2);
    ctx.scale(1+progress*.23,1+progress*.23);
    ctx.rotate(-.18);

    glow(-68,-67,444,'#115fff92');
    const surface = ctx.createRadialGradient(86,128,36,0,0,320);
    for(const [stop,color] of [[0,'#04060b'],[.58,'#06122a'],[.88,'#0b2656'],[.98,'#1854ab'],[1,'#87ceff']])
      surface.addColorStop(stop,color);
    dot(0,0,320,surface);
    ctx.fillStyle = '#70baff';
    for (const [x,y,z] of points) {
      const depth = z*c+x*s;
      const front = depth*.906+y*.423;
      if(front<=0) continue;
      const u = (x*c-z*s)*320, v = (depth*.423-y*.906)*320;
      ctx.globalAlpha = Math.min(1,.46+front*.27-v*.0012);
      const d = 1.25+front*1.5;
      ctx.fillRect(u-d/2,v-d/2,d,d);
    }
    ctx.globalAlpha=1;
    const project = ([x,y,z]) => {
      const depth = z*c+x*s;
      const u = (x*c-z*s)*320, v = (depth*.423-y*.906)*320;
      return depth*.906+y*.423>0 || u*u+v*v>102400 ? [u,v] : null;
    };
    paths.forEach((path,i) => {
      ctx.beginPath();
      let connected = false;
      const index = Math.floor((elapsed*15+i*37)%81);
      let packet;
      path.forEach((point,j) => {
        const p = project(point);
        if (p) {
          if (connected) ctx.lineTo(...p);
          else ctx.moveTo(...p);
          if(j===index) packet=p;
        }
        connected=!!p;
      });
      ctx.strokeStyle = '#72beff99';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      if(packet){
        glow(...packet,9,'#43adff');
        dot(...packet,1.9,'white');
      }
    });
    hubs.forEach((hub,i) => {
      const p = project(hub);
      if(!p) return;
      glow(...p,23+5*sin(elapsed*2+i),'#147cff');
      dot(...p,8,'#8ad8ff50');
      dot(...p,4,'#ecfbff');
    });
    const shade = ctx.createLinearGradient(0,-200,70,345);
    shade.addColorStop(0,'#04060900');
    shade.addColorStop(.65,'#0406093a');
    shade.addColorStop(1,'#040609f7');
    dot(0,0,321,shade);
  }

  function animate(now) {
    if (now-last>=32) {
      elapsed += Math.min(now-last,80)/1000;
      last=now;
      draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function update() {
    cancelAnimationFrame(frame);
    button.classList.toggle('paused',paused);
    button.setAttribute('aria-label',paused?'Play globe':'Pause globe');
    if(visible && !paused) frame=requestAnimationFrame(animate);
    else draw();
  }
  button.onclick=()=>{paused=!paused;update()};
  reduced.onchange=()=>{paused=reduced.matches;update()};
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(canvas);
  new ResizeObserver(()=>{
    canvas.width=canvas.height=Math.min(1800,canvas.clientWidth*devicePixelRatio);
    draw();
  }).observe(canvas);
})();
