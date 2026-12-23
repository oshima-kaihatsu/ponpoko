'use strict';
// 1枚の絵を格子に分け、点ごとに曲げて動かす描画まわり
const G = (() => {
  const cv = document.getElementById('c'), gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const GRADE = `uniform float night,dusk;
vec3 grade(vec3 c,float keep){ vec3 d=mix(c,c*vec3(1.10,.80,.66)+vec3(.05,.0,.02),dusk*(1.-night)); float l=dot(c,vec3(.3,.59,.11));
 vec3 n=mix(vec3(l),c,.72)*vec3(.36,.43,.74)+vec3(.0,.012,.045); n=mix(n,c*vec3(1.0,.88,.86)+vec3(.02,.01,.0),keep); return mix(d,n,night); }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nprecision highp float;' + v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;out vec4 o;' + f)); gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const VIEW = 'uniform vec4 view; vec4 clip(vec2 s){ return vec4((s-view.xy)*view.zw*vec2(1.,-1.),0.,1.); }';
  const N = 14; // 曲げる場所の最大数
  const sprite = prog(`in vec2 q;uniform vec4 box;uniform vec2 at,anc,scl;uniform float rot;uniform vec4 A[${N}],B[${N}],C[${N}];uniform int n;uniform vec4 uvr;out vec2 uv;${VIEW}
void main(){ uv=mix(uvr.xy,uvr.zw,q); vec2 p=mix(box.xy,box.zw,q),d=vec2(0.);
 for(int i=0;i<n;i++){ vec2 e=(p-A[i].xy)/A[i].zw; float w=1.-smoothstep(.45,1.,length(e)); if(w<=0.)continue; float a=B[i].z; vec2 r=(p-B[i].xy)*C[i].zw; r=mat2(cos(a),sin(a),-sin(a),cos(a))*r; d+=w*(r+B[i].xy+C[i].xy-p); }
 p=(p+d-anc)*scl; float c=cos(rot),s=sin(rot); gl_Position=clip(at+vec2(c*p.x-s*p.y,s*p.x+c*p.y)); }`,
    `in vec2 uv;uniform sampler2D t;uniform float al,keep,sh,lit;${GRADE} void main(){ if(sh>0.){ float a=0.; for(int i=0;i<4;i++)a+=textureLod(t,uv+vec2(i%2,i/2)*.004-.002,3.).a*.25; o=vec4(.17,.09,.05,1.)*a*sh; return; } vec4 c=texture(t,uv); if(c.a<.004)discard; vec3 k=c.rgb/c.a; k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,.93)*vec3(.985,.97,.945)*(1.+lit); o=vec4(grade(k,keep)*c.a,c.a)*al; }`);
  const scene = prog(`in vec2 q;out vec2 p;${VIEW} void main(){ p=mix(vec2(-300.,-200.),vec2(1836.,1224.),q); gl_Position=clip(p); }`,
    `in vec2 p;uniform sampler2D t;uniform float T,wind,rustle,splash,f1,f2,room,blur;${GRADE}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float el(vec2 c,vec2 r){return 1.-smoothstep(.6,1.,length((p-c)/r));}
void main(){ vec2 d=vec2(0.); float w=1.+wind*2.2;
 float leaf=smoothstep(860.,1010.,p.x)*(1.-smoothstep(190.,275.,p.y))*(1.-.75*smoothstep(1400.,1500.,p.x));
 d+=leaf*(vec2(sin(T*1.5+p.x*.017+p.y*.01),cos(T*1.9+p.x*.023))*2.6*w+rustle*vec2(sin(T*31.+p.y*.05),cos(T*27.+p.x*.04))*7.);
 vec3 g=texture(t,p/vec2(1536.,1024.)).rgb; float green=smoothstep(.0,.12,g.g-g.r)*smoothstep(330.,430.,p.y)*(1.-smoothstep(600.,640.,p.y))*smoothstep(360.,400.,p.x);
 d.x+=green*sin(T*1.7+p.x*.03)*1.6*w;
 float fl=smoothstep(225.,150.,p.x)*smoothstep(530.,600.,p.y)*smoothstep(960.,880.,p.y); d.x+=fl*sin(T*1.3+p.y*.006)*3.2*w*smoothstep(930.,620.,p.y);
 vec2 a=p-vec2(75.,733.),b=p-vec2(133.,827.); d+=a*el(vec2(75.,733.),vec2(98.,82.))*f1+b*el(vec2(133.,827.),vec2(82.,76.))*f2;
 float cl=el(vec2(800.,85.),vec2(190.,90.))*(1.-leaf); d.x+=cl*sin(T*.16)*16.;
 float wa=el(vec2(1452.,922.),vec2(118.,40.)); vec2 wc=(p-vec2(1452.,922.))*vec2(1.,2.6); float rr=length(wc); d+=wa*vec2(sin(p.y*.16+T*2.1),cos(p.x*.07+T*1.7)*.6)*2.+wa*splash*normalize(wc+.01)*sin(rr*.13-T*15.)*7.;
 vec2 u=(p-d)/vec2(1536.,1024.); vec3 c=texture(t,clamp(u,.001,.999)).rgb;
 vec2 ov=max(max(-u,u-1.),0.); float out_=length(ov); if(out_>0.){ c=mix(c,textureLod(t,clamp(u,.02,.98),5.5).rgb*.72,smoothstep(0.,.006,out_)); }
 if(blur>0.){ c=vec3(0.); for(int i=0;i<9;i++)c+=textureLod(t,clamp(u+(vec2(i%3,i/3)-1.)*vec2(.0045,.0066),.002,.998),blur).rgb/9.; c=mix(c,vec3(.98,.93,.82),.45); o=vec4(grade(c,0.),1.); return; }
 c+=wa*smoothstep(.62,.9,ns(vec2(p.x*.05+T*.7,p.y*.16-T*.3)))*vec3(.13,.15,.15)*(1.-night*.6);
 float deck=smoothstep(735.,775.,p.y+(p.x-400.)*.03)*(1.-smoothstep(880.,905.,p.y+(p.x-400.)*.07))*smoothstep(180.,260.,p.x);
 float sun=smoothstep(.46,.66,ns(p*vec2(.0095,.021)+vec2(T*.10+sin(T*.5)*.15*w,sin(T*.33)*.2))); c*=1.+deck*(sun*.13-.05)*(1.-night);
 vec3 k=grade(c,0.); float pane=smoothstep(.55,.72,min(c.r,c.b))*(1.-smoothstep(126.,136.,p.x))*(1.-smoothstep(560.,575.,p.y)); float lamp=night*room;
 k=mix(k,c*vec3(1.12,.88,.55),pane*lamp*(.92+.08*sin(T*2.3))); k+=lamp*vec3(.40,.22,.05)*exp(-length((p-vec2(60.,560.))/vec2(420.,420.))*2.1)*(.35+c)*(1.-pane*.8); 
 k+=night*vec3(.10,.12,.16)*exp(-length(p-vec2(700.,120.))/190.)*(1.-leaf*.6);
 o=vec4(k,1.); }`);
  const shape = prog(`in vec2 q;uniform vec2 at,scl;uniform float rot;out vec2 p;${VIEW} void main(){ p=q*2.-1.; vec2 s=p*scl; float c=cos(rot),k=sin(rot); gl_Position=clip(at+vec2(c*s.x-k*s.y,k*s.x+c*s.y)); }`,
    `in vec2 p;uniform int kind;uniform vec4 col;uniform vec2 scl;uniform float k;${GRADE}
void main(){ float r=length(p),px=1.3/min(scl.x,scl.y); vec4 c=vec4(0.); float ln=max((kind==1?4.6:2.7)/scl.x,px*1.5);
 if(kind==0){ float a=pow(max(0.,1.-r),.8)*col.a; o=vec4(col.rgb*a,a); return; }
 if(kind==1){ float a=smoothstep(1.,1.-px,r),in_=smoothstep(1.-ln,1.-ln-px,r); vec3 f=mix(vec3(.80,.92,1.),vec3(1.),smoothstep(.2,.95,-p.y*.6-p.x*.3+.3)); float g=smoothstep(.17,.17-px,length((p-vec2(-.42,-.45))*vec2(.8,1.2))); c=vec4(mix(vec3(.13,.09,.09),f,in_),a*mix(1.,.62,in_)); c=mix(c,vec4(1.),g*.95); }
 if(kind==2){ float a=exp(-r*r*5.)*smoothstep(1.,.7,r)*col.a; o=vec4(col.rgb*a,a*.0); return; }
 if(kind==3){ vec2 q=p; q.x/=mix(.25,.78,smoothstep(-1.,.35,q.y)); float e=length(vec2(q.x,(q.y-.0)*1.02)); float a=smoothstep(1.,1.-px,e),in_=smoothstep(1.-ln*1.3,1.-ln*1.3-px,e); c=vec4(mix(vec3(.10,.14,.22),mix(col.rgb,vec3(1.),smoothstep(.3,.2,length(p-vec2(-.18,.22)))),in_),a); }
 if(kind==4){ float a=smoothstep(.09,.0,abs(r-.86))*col.a; c=vec4(col.rgb,a); }
 if(kind==5){ float a=smoothstep(1.,1.-px,r); vec3 m=vec3(1.,.95,.72)-.06*smoothstep(.34,.3,length(p-vec2(.3,-.2)))-.05*smoothstep(.22,.18,length(p-vec2(-.3,.32)))-.045*smoothstep(.17,.13,length(p-vec2(-.35,-.4))); o=vec4(m,1.)*a*col.a; return; }
 if(kind==6){ float y=p.y,wd=.52*sqrt(max(0.,1.-y*y))*(1.-.28*y); float e=abs(p.x)-wd; float a=smoothstep(px,-px,e)*step(abs(y),.985),in_=smoothstep(-ln*1.1,-ln*1.1-px*2.,e)*smoothstep(.93,.88,abs(y)); float v=smoothstep(.05,.02,abs(p.x))+smoothstep(.045,.015,abs(fract((y+abs(p.x)*.8)*2.6)-.5)*.38)*.6; c=vec4(mix(vec3(.16,.13,.08),col.rgb*(1.+.28*v)*(p.x>0.?.9:1.),in_),a); }
 if(kind==7){ float an=atan(p.x,-p.y),m=mod(an,1.2566)-.6283; float e=r*cos(m)/mix(.80,.48,abs(m)/.6283)-.0; e=r/mix(.95,.50,pow(abs(m)/.6283,.8)); e=r/ (.50+.46*pow(1.-abs(abs(m)/.6283),1.1)); float a=smoothstep(1.,1.-px*2.,e),in_=smoothstep(1.-ln*2.2,1.-ln*2.2-px*2.,e); c=vec4(mix(vec3(.15,.1,.08),col.rgb,in_),a); }
 if(kind==8){ float a=smoothstep(1.,.55,r)*col.a; c=vec4(col.rgb,a); }
 if(kind==9){ vec2 h=p-vec2(-.25,.55); float e=length(mat2(.94,-.34,.34,.94)*h*vec2(1.,1.35))-.36; e=min(e,max(abs(p.x-.07)-.055,max(-.86-p.y,p.y-.5))); vec2 fl=p-vec2(.07+.32*smoothstep(-.86,-.2,p.y),-.86+.0); e=min(e,max(max(-(p.x-.07),p.x-.52),abs(p.y+.66-(p.x-.07)*.75)-.13)); float a=smoothstep(.085,.085-px*1.5,e),in_=smoothstep(.0,-px*1.5,e); c=vec4(mix(vec3(.16,.1,.08),col.rgb,in_),a*col.a); }
 if(c.a<.004)discard; o=vec4(grade(c.rgb,k)*c.a,c.a); }`);
  // 格子と四角
  const GX = 44, GY = 34, v = [], ix = []; for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) v.push(x / GX, y / GY); for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const a = y * (GX + 1) + x; ix.push(a, a + 1, a + GX + 1, a + 1, a + GX + 2, a + GX + 1); }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = {}, load = async (n) => { const r = await fetch('a/' + n + '.webp'); if (!r.ok) throw new Error(n + ' ' + r.status); const im = new Image(), url = URL.createObjectURL(await r.blob()); im.src = url; await im.decode(); put(n, im); URL.revokeObjectURL(url); return im; }, put = (n, im) => { if (tex[n]) gl.deleteTexture(tex[n]); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); tex[n] = t; };
  const S = { view: [0, 0, 1, 1], night: 0, dusk: 0, scale: 1, ox: 0, oy: 0 };
  const use = (P) => { gl.useProgram(P.p); gl.uniform4fv(P.u.view, S.view); gl.uniform1f(P.u.night, S.night); gl.uniform1f(P.u.dusk, S.dusk); return P.u; };
  return {
    gl, S, load, put,
    fit() { const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(innerWidth * d)), h = Math.max(1, Math.round(innerHeight * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = Math.min(innerWidth / 1536, innerHeight / 1024), f = Math.max(innerWidth / 1536, innerHeight / 1024); S.scale = Math.min(f, c * 1.07); S.ox = innerWidth / 2; S.oy = innerHeight / 2; },
    toScene: (x, y) => [(x - S.ox) / S.scale + 768, (y - S.oy) / S.scale + 512],
    begin(shx, shy, zoom) { gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const k = S.scale * zoom; S.view = [768 + shx, 512 + shy, 2 * k / innerWidth, 2 * k / innerHeight]; },
    scene(o) { const u = use(scene); gl.bindVertexArray(quad); gl.bindTexture(gl.TEXTURE_2D, tex.bg); for (const k in o) gl.uniform1f(u[k], o[k]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
    // bones: {c:[x,y,rx,ry], p:[x,y], a:回す, t:[x,y], s:[x,y]}
    sprite(n, x, y, ax, ay, sx, sy, rot = 0, bones = [], al = 1, keep = .55, o = {}) { if (!(al > 0)) return; const u = use(sprite), m = META[n], A = [], B = [], C = []; for (const b of bones) { A.push(b.c[0], b.c[1], b.c[2], b.c[3] || b.c[2]); B.push(b.p[0], b.p[1], b.a || 0, 0); C.push(b.t ? b.t[0] : 0, b.t ? b.t[1] : 0, b.s ? b.s[0] : 1, b.s ? b.s[1] : 1); }
      gl.bindVertexArray(vao); gl.bindTexture(gl.TEXTURE_2D, tex[o.tex || n]); gl.uniform4fv(u.uvr, o.uv || [0, 0, 1, 1]); gl.uniform1f(u.sh, o.sh || 0); gl.uniform1f(u.lit, o.lit || 0); gl.uniform4fv(u.box, m); gl.uniform2f(u.at, x, y); gl.uniform2f(u.anc, ax, ay); gl.uniform2f(u.scl, sx, sy); gl.uniform1f(u.rot, rot); gl.uniform1f(u.al, al); gl.uniform1f(u.keep, keep); gl.uniform1i(u.n, bones.length); if (bones.length) { gl.uniform4fv(u.A, A); gl.uniform4fv(u.B, B); gl.uniform4fv(u.C, C); } gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); },
    shape(kind, x, y, sx, sy, col, rot = 0, k = .55) { if (sx < .3 || sy < .3) return; const u = use(shape); gl.bindVertexArray(quad); gl.uniform1i(u.kind, kind); gl.uniform2f(u.at, x, y); gl.uniform2f(u.scl, sx, sy); gl.uniform1f(u.rot, rot); gl.uniform4fv(u.col, col); gl.uniform1f(u.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
  };
})();
