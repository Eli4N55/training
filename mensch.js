// Körpermodell für „Körperfett schätzen“: Mann oder Frau, von schlank bis füllig. Formen, Haut, Haare und Kleidung stammen von MakeHuman (CC0).
// Die Formen sind gerechnet: gleiche Muskelmasse, Gewicht und Bauchumfang passend zum Körperfett. Gezeichnet wird nur, wenn sich etwas ändert.
export const geht = () => 'DecompressionStream' in globalThis && 'WebGL2RenderingContext' in globalThis;

/* ---------- Dateien lesen ---------- */
const hole = async d => { const r = await fetch(d); if (!r.ok) throw new Error(`${d}: ${r.status}`); return r; };
async function laden(g) {
  const foto = new Image(); foto.src = `mensch-${g}.webp`;
  const [b] = await Promise.all([hole(`mensch-${g}.bin`).then(r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), foto.decode()]);
  // Vorn die Länge der Beschreibung, dann die Beschreibung, dann die Zahlen als Unterschied zum Nachbarn, niedrige und hohe Bytes getrennt
  const B = new Uint8Array(b), kl = new DataView(b).getUint32(0, true), k = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + kl))), F = {}; let o = 4 + kl;
  for (const [name, l, z] of k.plan) {
    const a = z === 2 ? new Uint16Array(l) : new Uint8Array(l); let s = 0;
    for (let i = 0; i < l; i++) a[i] = s = z === 2 ? s + B[o + i] + (B[o + l + i] << 8) & 65535 : s + B[o + i] & 255;
    F[name] = a; o += l * z;
  }
  const kurz = a => new Int16Array(a.buffer), n = k.nr, rx = kurz(F.rx), ry = kurz(F.ry), lage = new Float32Array(n * 4), uv = new Float32Array(n * 2), art = new Float32Array(n * 2); let haut = 0;
  for (let i = 0; i < n; i++) { const j = F.we[i]; lage.set([rx[j] / 1000, ry[j] / 1000, F.ar[j] / 255, F.ao[j] / 255], i * 4); uv.set([F.u[i] / 65535, F.v[i] / 65535], i * 2); art.set([F.mt[i], F.gf[j] / 255], i * 2); }
  while (haut < F.t.length && F.mt[F.t[haut]] === 0) haut += 3;
  return { ...k, foto, M: kurz(F.m), B: Object.keys(F).filter(x => /^b\d$/.test(x)).map(x => kurz(F[x])), we: F.we, t: F.t, tw: F.t.map(i => F.we[i]), haut, lage, uv, art, P: new Float32Array(k.nw * 3), N: new Float32Array(k.nw * 3), p: new Float32Array(n * 3), n: new Float32Array(n * 3) };
}

/* ---------- Form zum Körperfett ---------- */
// Zwischen den gerechneten Stufen weich überblenden, danach die Richtungen der Oberfläche neu bestimmen
function formen(G, f) {
  const { stufen: S, koef: K, M, B, P, N, tw, we, p, n, nw, schritt } = G, e = S.length - 1; let i = 0; while (i < e - 1 && f > S[i + 1]) i++;
  const h = S[i + 1] - S[i], t = Math.min(1, Math.max(0, (f - S[i]) / h)), t2 = t * t, t3 = t2 * t;
  const w = B.map((_, j) => { const a = K[i][j], b = K[i + 1][j], m1 = i ? (b - K[i - 1][j]) / (S[i + 1] - S[i - 1]) * h : b - a, m2 = i < e - 1 ? (K[i + 2][j] - a) / (S[i + 2] - S[i]) * h : b - a; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * b + (t3 - t2) * m2; });
  for (let k = 0; k < 3; k++) for (let j = 0, o = k * nw; j < nw; j++, o++) { let x = M[o]; for (let q = 0; q < w.length; q++) x += B[q][o] * w[q]; P[j * 3 + k] = x * schritt; }
  N.fill(0);
  for (let j = 0; j < tw.length; j += 3) {
    const x = tw[j] * 3, y = tw[j + 1] * 3, z = tw[j + 2] * 3, ax = P[y] - P[x], ay = P[y + 1] - P[x + 1], az = P[y + 2] - P[x + 2], bx = P[z] - P[x], by = P[z + 1] - P[x + 1], bz = P[z + 2] - P[x + 2], u = ay * bz - az * by, v = az * bx - ax * bz, r = ax * by - ay * bx;
    N[x] += u; N[x + 1] += v; N[x + 2] += r; N[y] += u; N[y + 1] += v; N[y + 2] += r; N[z] += u; N[z + 1] += v; N[z + 2] += r;
  }
  for (let j = 0, o = 0; j < we.length; j++, o += 3) { const q = we[j] * 3, l = Math.hypot(N[q], N[q + 1], N[q + 2]) || 1; p[o] = P[q]; p[o + 1] = P[q + 1]; p[o + 2] = P[q + 2]; n[o] = N[q] / l; n[o + 1] = N[q + 1] / l; n[o + 2] = N[q + 2] / l; }
}

/* ---------- Zeichnen ---------- */
const VS = `#version 300 es
in vec3 p,n;in vec4 r;in vec2 u,m;uniform vec2 dr;uniform vec3 pr;out vec3 N;out vec4 Q,W;out vec2 U;flat out int T;
void main(){N=n;Q=r;U=u;T=int(m.x+.5);W=vec4(p,m.y);vec3 q=vec3(dr.x*p.x+dr.y*p.z,p.y,dr.x*p.z-dr.y*p.x);float w=1.-q.z/48.;gl_Position=vec4(q.x*pr.x,(q.y-pr.z)*pr.y,-q.z*.03*w,w);}`;
// T: 0 Haut, 1 Haare, 2 Stoff, 3 Augen, 4 Brauen. Q: Lage am Körper (x, y), Arm, Schatten. W.w: Furchen am Arm.
// f: Körperfett auf der Skala des Mannes, davon hängt ab, welche Muskeln sich abzeichnen. kl: Saum der Hose, Schnitt der Haare.
const FS = `#version 300 es
precision highp float;precision highp int;in vec3 N;in vec4 Q,W;in vec2 U;flat in int T;uniform vec2 dr,kl;uniform float f,ge;uniform sampler2D tx;out vec4 o;
float g(float d,float w){d/=w;return exp(-d*d);}
float st(float a,float b,float x){return smoothstep(a,b,x);}
float seg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}
float li(float d,float a,float b){return a*g(d,.085)+b*g(d,.24);}
float vorn(vec2 p){
  float x=abs(p.x),y=p.y+.035*sign(p.x),h=0.,al=1.-st(12.5,19.5,f),mi=1.-st(10.5,16.5,f),un=1.-st(8.,13.,f),fu=(1.-st(13.,24.,f))*(1.-ge);vec2 q=vec2(x,y);
  float xs=.80-.195*pow(max(0.,(3.1-y)/1.9),2.)+.05*(y-3.)+.045*cos((y-3.34)*9.6)*st(2.2,2.5,y),ob=st(1.2,2.2,y)*(1.-st(4.2,4.55,y)),b=.10*x-.16*x*x;
  h+=(al*st(2.2,2.8,y)+.5*un*(1.-st(2.2,2.8,y)))*(.40*g(x,.075)+.42*g(x,.21))*ob;
  h+=mi*li(x-xs,.22,.46)*st(1.1,1.8,y)*(1.-st(4.,4.4,y))*mix(.65,1.,st(2.,3.2,y));
  h+=st(.02,.20,x)*(1.-st(xs-.22,xs+.02,x))*(un*(.24*g(y-2.38-b,.07)+.28*g(y-2.38-b,.17))+mi*(.30*g(y-3.02-b,.07)+.36*g(y-3.02-b,.18))+al*(.30*g(y-3.66-b,.07)+.36*g(y-3.66-b,.18)));
  h+=al*li(seg(q,vec2(.10,4.40),vec2(1.16,3.36)),.12,.28)*st(.5,.95,x);
  h+=fu*li(min(seg(q,vec2(.08,4.56),vec2(.80,4.36)),seg(q,vec2(.80,4.36),vec2(1.42,4.78))),.22,.34)+fu*(.22*g(x,.075)+.32*g(x,.22))*st(4.45,4.8,y)*(1.-st(5.5,6.,y));
  h+=mi*(li(seg(q,vec2(1.34,6.),vec2(1.60,5.2)),.14,.28)+.26*g(y-6.02-.10*x,.13)*st(.25,.6,x)*(1.-st(1.1,1.5,x))+li(seg(q,vec2(1.44,2.02),vec2(.60,.95)),.20,.34));
  for(int i=0;i<3;i++){float k=float(i);h+=.30*un*g(seg(q,vec2(1.18,3.55+.40*k),vec2(1.50,3.82+.42*k)),.12);}
  return h;}
float hinten(vec2 p){
  vec2 q=vec2(abs(p.x),p.y);float x=q.x,y=q.y,fu=1.-st(18.,27.,f),mi=1.-st(11.,18.,f),un=1.-st(8.,13.,f);
  return fu*(.36*g(x,.09)+.45*g(x,.26))*st(1.4,2.2,y)*(1.-st(5.6,6.4,y))+mi*(li(seg(q,vec2(.60,1.8),vec2(.55,3.5)),.12,.24)+li(seg(q,vec2(.32,3.2),vec2(1.20,4.6)),.14,.26)+li(min(seg(q,vec2(.60,4.5),vec2(.66,5.5)),seg(q,vec2(.66,5.5),vec2(1.5,5.9))),.12,.26)+.28*g(seg(q,vec2(.70,4.55),vec2(1.45,4.95)),.16))+.32*un*g(seg(q,vec2(.18,2.),vec2(.60,3.)),.12);}
void main(){
  vec3 c=texture(tx,U).rgb,n0=normalize(N),n=n0;float a=1.,ao=1.,H=0.,gl=.05,ha=22.,saum=1.;
  if(T==1||T==4){a=T==1?st(.18,.62,texture(tx,vec2(U.x,.75+U.y*.5)).r)*st(kl.y-.25,kl.y+.6,W.y+.05*sin(W.x*17.)+.05*sin(W.x*41.+1.)-.10*W.x*W.x):st(mix(.18,.24,ge),mix(.62,.80,ge),c.r);if(a<.08)discard;if(!gl_FrontFacing)n=-n;if(T==4)c=mix(vec3(.14,.09,.063),vec3(.19,.12,.08),ge);gl=.10;ha=16.;}
  if(T==0){
    float R=1.-st(.12,.45,Q.z),v=st(.05,.45,n0.z)*R,h=st(.05,.45,-n0.z)*R,e=.025;vec2 q=Q.xy;ao=Q.w;
    if(v>0.&&f<24.){float b=vorn(q);n+=v*mix(.135,.09,ge)*vec3(vorn(q+vec2(e,0.))-b,vorn(q+vec2(0.,e))-b,0.)/e;H+=v*b;}
    if(h>0.&&f<27.){float b=hinten(q);n+=h*mix(.10,.065,ge)*vec3(hinten(q+vec2(e,0.))-b,hinten(q+vec2(0.,e))-b,0.)/e;H+=h*b;}
    H+=W.w*(1.-st(10.,18.,f))*mix(.75,.45,ge);gl=.075;ha=18.;
  }
  if(T==2){
    if(W.y<kl.x)discard;gl=.02;ha=8.;if(!gl_FrontFacing){n=-n;saum=.30;}
    if(Q.z<.5){if(max(c.r,max(c.g,c.b))<.5)c=mix(vec3(.16,.205,.29),vec3(.15,.16,.185),ge);if(Q.w<.36)c=mix(vec3(.20,.26,.36),vec3(.19,.20,.23),ge);saum*=mix(.66,1.,st(0.,.03,abs(Q.w-.36)));
      if(ge<.5){saum*=mix(.62,1.,st(0.,.022,abs(W.y-kl.x-.17)));if(n0.z>.2&&Q.w>.30)c=mix(c,vec3(.86,.88,.9),(1.-st(.016,.034,abs(abs(Q.x)-.075-.05*sin((1.5-Q.y)*2.2))))*st(.62,.66,Q.y));}}
  }
  if(T==3){gl=.45;ha=70.;}
  n=normalize(n);n=vec3(dr.x*n.x+dr.y*n.z,n.y,dr.x*n.z-dr.y*n.x);if(T==3&&n.z<0.)n=-n;
  vec3 F=pow(c,vec3(2.2))*(T==0?vec3(1.,.93,.88):vec3(1.)),kd=vec3(-.5038,.6394,.5813),wr=T==0?vec3(.34,.20,.14):vec3(.12),key=clamp((dot(n,kd)+wr)/(1.+wr),0.,1.);
  float fi=clamp((dot(n,vec3(.8913,.0810,.4456))+.15)/1.15,0.,1.),am=.5+.5*n.y,ra=pow(1.-max(n.z,0.),3.2);
  vec3 L=F*(mix(vec3(.10,.085,.08),vec3(.22,.235,.26),am)*ao+vec3(1.62,1.52,1.40)*key*mix(.55,1.,ao)+vec3(.30,.36,.46)*fi*ao)*(1.-vec3(.26,.34,.36)*clamp(H,0.,1.1));
  L+=vec3(1.,.97,.92)*gl*pow(max(dot(n,vec3(-.2833,.3595,.8891)),0.),ha)*ao+vec3(.50,.60,.78)*ra*(T==2?.10:.16)*(.3+.7*am)*ao;L*=saum;
  o=vec4(pow(L*(1.+L*.10)/(1.+L*.62),vec3(.4545)),1.)*a;}`;

// Zeichnet in ein Canvas. Ziehen mit dem Finger dreht die Figur.
export function figur(cv) {
  const gl = cv.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' }); if (!gl) return null;
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; let G = null, D = null, f = 15, zf = 15, w = 0, zw = 0, lauf = 0, stand = null, ende = false, zug = null;
  function bauen() { // auch nach dem Verlust des Zeichenbereichs, etwa wenn die App lange im Hintergrund war
    const sh = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); return h; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (gl.isContextLost()) return; throw new Error(gl.getProgramInfoLog(p) || 'Zeichenprogramm'); }
    gl.useProgram(p); const puf = (name, z, dat) => { const b = gl.createBuffer(), l = gl.getAttribLocation(p, name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dat, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 0, 0); return b; };
    D = { bp: puf('p', 3, G.p), bn: puf('n', 3, G.n), u: Object.fromEntries(['dr', 'pr', 'f', 'ge', 'kl'].map(x => [x, gl.getUniformLocation(p, x)])) }; puf('r', 4, G.lage); puf('u', 2, G.uv); puf('m', 2, G.art);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, G.t, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, G.foto);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); stand = null;
  }
  function male() {
    lauf = 0; if (ende || !G || !D || gl.isContextLost()) return; const df = zf - f, dw = zw - w, b = cv.clientWidth, h = cv.clientHeight, r = Math.min(2.5, devicePixelRatio || 1); if (!b || !h) return;
    f = ruhig || Math.abs(df) < 0.05 ? zf : f + df * 0.35; w = ruhig || Math.abs(dw) < 0.005 ? zw : w + dw * 0.22;
    if (cv.width !== Math.round(b * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(b * r); cv.height = Math.round(h * r); }
    if (stand !== f) { formen(G, f); gl.bindBuffer(gl.ARRAY_BUFFER, D.bp); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.p); gl.bindBuffer(gl.ARRAY_BUFFER, D.bn); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.n); stand = f; }
    const H = (G.oben - G.unten) / 2, m = Math.min(1 / H, b / h / 3.7), u = D.u; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(u.pr, m * h / b, m, (G.oben + G.unten) / 2); gl.uniform2f(u.dr, Math.cos(w), Math.sin(w)); gl.uniform1f(u.f, f - G.def_); gl.uniform1f(u.ge, G.g === 'w' ? 1 : 0); gl.uniform2f(u.kl, G.saum, G.top);
    gl.enable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, G.haut, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, G.t.length - G.haut, gl.UNSIGNED_SHORT, G.haut * 2);
    if (f !== zf || w !== zw) bald();
  }
  const bald = () => { if (!lauf && !ende) lauf = requestAnimationFrame(male); }, groesse = new ResizeObserver(bald); groesse.observe(cv);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); D = null; }); cv.addEventListener('webglcontextrestored', () => { if (!ende && G) { bauen(); bald(); } });
  cv.addEventListener('pointerdown', e => { if (e.button) return; zug = [e.clientX, zw]; cv.setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(t, () => { zug = null; });
  cv.addEventListener('pointermove', e => { if (!zug) return; w = zw = zug[1] + (e.clientX - zug[0]) * 0.011; cv.dispatchEvent(new Event('gedreht')); bald(); });
  return {
    async person(g, wert) { const n = await laden(g); if (ende) return false; G = n; f = zf = wert; bauen(); bald(); return true; },
    wert(v) { zf = v; bald(); },
    seite(z) { w = ((w + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; zw = z; if (zw - w > 3.2) w += 2 * Math.PI; bald(); },
    winkel: () => ((zw % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI),
    ende() { ende = true; cancelAnimationFrame(lauf); groesse.disconnect(); G = D = null; gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.width = cv.height = 1; },
  };
}
