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
  const sprite = prog(`in vec2 q;uniform vec4 box;uniform vec2 at,anc,scl;uniform float rot;uniform vec4 A[${N}],B[${N}],C[${N}];uniform int n;uniform vec4 uvr;out vec2 uv,lp;${VIEW}
void main(){ uv=mix(uvr.xy,uvr.zw,q); vec2 p=mix(box.xy,box.zw,q),d=vec2(0.); lp=p;
 for(int i=0;i<n;i++){ vec2 e=(p-A[i].xy)/A[i].zw; float w=1.-smoothstep(.45,1.,length(e)); if(w<=0.)continue; float a=B[i].z; vec2 r=(p-B[i].xy)*C[i].zw; r=mat2(cos(a),sin(a),-sin(a),cos(a))*r; d+=w*(r+B[i].xy+C[i].xy-p); }
 p=(p+d-anc)*scl; float c=cos(rot),s=sin(rot); gl_Position=clip(at+vec2(c*p.x-s*p.y,s*p.x+c*p.y)); }`,
    `in vec2 uv,lp;uniform sampler2D t;uniform float al,keep,sh,lit;uniform vec4 tint,cut;${GRADE} void main(){ if(cut.z>0.){ float e=(lp.x-cut.x)/cut.z; if(lp.y<cut.y+cut.w*sqrt(max(0.,1.-e*e)))discard; } if(sh>0.){ float a=0.; for(int i=0;i<4;i++)a+=textureLod(t,uv+vec2(i%2,i/2)*.004-.002,3.).a*.25; o=vec4(.17,.09,.05,1.)*a*sh; return; } vec4 c=texture(t,uv); if(c.a<.004)discard; vec3 k=c.rgb/c.a; k=mix(vec3(dot(k,vec3(.3,.59,.11))),k,.93)*vec3(.985,.97,.945)*(1.+lit); k=mix(k,tint.rgb*(tint.a<.75?.35+.9*dot(k,vec3(.3,.59,.11)):1.),tint.a); o=vec4(grade(k,keep)*c.a,c.a)*al; }`);
  // 水おけの背景。over=1 のときは、魚の上に重ねるもの(水面の光、はすの葉)だけを描く
  const scene = prog(`in vec2 q;out vec2 p;${VIEW} void main(){ p=mix(vec2(-300.,-600.),vec2(1836.,1624.),q); gl_Position=clip(p); }`,
    `in vec2 p;uniform sampler2D t;uniform float T,wind,over,blur,bell,stir;${GRADE}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float el(vec2 c,vec2 r){return 1.-smoothstep(.6,1.,length((p-c)/r));}
float lily(vec2 c,vec2 r){return 1.-smoothstep(.97,1.03,length((p-c)/r));}
void main(){ vec2 wq=(p-vec2(710.,525.))/vec2(677.,231.); float wr=length(wq),wa=1.-smoothstep(.93,.985,wr); vec2 d=vec2(0.); float w=1.+wind*2.;
 vec2 l1=vec2(154.,452.),l2=vec2(1108.,348.),l3=vec2(1217.,391.); float pads=max(lily(l1,vec2(84.,42.)),max(lily(l2,vec2(85.,38.)),lily(l3,vec2(62.,30.))));
 d+=pads*vec2(sin(T*.8+p.x*.002)*2.4,cos(T*1.1+p.x*.004)*1.8);
 d+=wa*(1.-pads)*vec2(sin(p.y*.05+T*1.6),cos(p.x*.03+T*1.3)*.6)*(2.6+stir*5.);
 float leaf=(1.-smoothstep(470.,620.,p.x+p.y*.7))*(1.-smoothstep(120.,190.,p.y)); d+=leaf*vec2(sin(T*1.5+p.x*.017+p.y*.01),cos(T*1.9+p.x*.023))*2.6*w;
 float fu=el(vec2(1358.,165.),vec2(78.,175.)); vec2 fv=p-vec2(1358.,30.); d+=fu*vec2(-fv.y,fv.x)*bell;
 float cl=el(vec2(655.,58.),vec2(130.,52.)); d.x+=cl*sin(T*.17)*9.;
 vec2 u=(p-d)/vec2(1536.,1024.); vec3 c=texture(t,clamp(u,.001,.999)).rgb;
 float s=ns(vec2(p.x*.011+T*.22,p.y*.034-T*.13))+.5*ns(vec2(p.x*.024-T*.3,p.y*.07+T*.2)); float glint=smoothstep(.035,.0,abs(s-.78)-.006)*wa*smoothstep(.95,.7,wr);
 if(over>.5){ float pad=pads*smoothstep(.30,.16,c.b-c.r); vec3 k=mix(vec3(1.),c,step(.5,pad)); float a=max(pad,glint*.42); o=vec4(grade(k,0.)*a,a); return; }
 vec2 ov=max(max(-u,u-1.),0.); float out_=length(ov); if(out_>0.){ c=mix(c,textureLod(t,clamp(u,.02,.98),5.5).rgb*.78,smoothstep(0.,.006,out_)); }
 if(blur>0.){ c=vec3(0.); for(int i=0;i<9;i++)c+=textureLod(t,clamp(u+(vec2(i%3,i/3)-1.)*vec2(.0045,.0066),.002,.998),blur).rgb/9.; c=mix(c,vec3(.98,.95,.86),.4); o=vec4(grade(c,0.),1.); return; }
 float deep=wa*smoothstep(1.,.2,length((p-vec2(710.,545.))/vec2(620.,190.))); c=mix(c,vec3(.24,.66,.90),deep*.42*(1.-pads)); 
 float ca=smoothstep(.55,.9,ns(p*vec2(.016,.04)+vec2(T*.25,-T*.17))); c+=wa*(1.-pads)*ca*vec3(.05,.07,.05);
 o=vec4(grade(c,0.),1.); }`);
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
 if(kind==10){ o=vec4(col.rgb,1.)*col.a; return; }
 if(kind==11){ float a=smoothstep(1.,1.-px*1.5,r),in_=smoothstep(.80,.80-px*1.5,r); vec3 f=mix(vec3(.93,.25,.17),vec3(1.,.98,.92),smoothstep(-.02,.02,p.y)); f=mix(f,vec3(1.),smoothstep(.2,.14,length(p-vec2(-.3,-.4)))*.9); c=vec4(mix(vec3(.15,.1,.08),f,in_),a); }
 if(kind==13){ float a=smoothstep(1.,1.-px*1.5,r),in_=smoothstep(.84,.84-px*1.5,r),j=smoothstep(.62,.62-px*2.,r); c=vec4(mix(vec3(.25,.14,.05),mix(col.rgb,mix(col.rgb*.86,vec3(1.,.95,.6),smoothstep(.1,-.5,p.x+p.y)),j),in_),a); }
 if(c.a<.004)discard; o=vec4(grade(c.rgb,k)*c.a,c.a); }`);
  // 格子と四角
  const GX = 44, GY = 34, v = [], ix = []; for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) v.push(x / GX, y / GY); for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const a = y * (GX + 1) + x; ix.push(a, a + 1, a + GX + 1, a + 1, a + GX + 2, a + GX + 1); }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = {}, load = async (n) => { const r = await fetch('a/' + n + '.webp'); if (!r.ok) throw new Error(n + ' ' + r.status); const im = new Image(), url = URL.createObjectURL(await r.blob()); im.src = url; await im.decode(); put(n, im); URL.revokeObjectURL(url); return im; }, put = (n, im) => { if (tex[n]) gl.deleteTexture(tex[n]); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); tex[n] = t; };
  const Z = [0, 0, 0, 0];
  const S = { view: [0, 0, 1, 1], night: 0, dusk: 0, scale: 1, ox: 0, oy: 0 };
  const use = (P) => { gl.useProgram(P.p); gl.uniform4fv(P.u.view, S.view); gl.uniform1f(P.u.night, S.night); gl.uniform1f(P.u.dusk, S.dusk); return P.u; };
  return {
    gl, S, load, put,
    fit() { const d = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(innerWidth * d)), h = Math.max(1, Math.round(innerHeight * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = Math.min(innerWidth / 1536, innerHeight / 1024), f = Math.max(innerWidth / 1536, innerHeight / 1024); S.scale = Math.min(f, c * 1.07); S.ox = innerWidth / 2; S.oy = innerHeight / 2; },
    toScene: (x, y) => [(x - S.ox) / S.scale + 768, (y - S.oy) / S.scale + 512],
    begin(shx, shy, zoom) { gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const k = S.scale * zoom; S.view = [768 + shx, 512 + shy, 2 * k / innerWidth, 2 * k / innerHeight]; },
    scene(o) { const u = use(scene); gl.bindVertexArray(quad); gl.bindTexture(gl.TEXTURE_2D, tex.pond); for (const k in o) gl.uniform1f(u[k], o[k]); if (o.over) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
    // bones: {c:[x,y,rx,ry], p:[x,y], a:回す, t:[x,y], s:[x,y]}
    sprite(n, x, y, ax, ay, sx, sy, rot = 0, bones = [], al = 1, keep = .55, o = {}) { if (!(al > 0)) return; const u = use(sprite), m = META[n], A = [], B = [], C = []; for (const b of bones) { A.push(b.c[0], b.c[1], b.c[2], b.c[3] || b.c[2]); B.push(b.p[0], b.p[1], b.a || 0, 0); C.push(b.t ? b.t[0] : 0, b.t ? b.t[1] : 0, b.s ? b.s[0] : 1, b.s ? b.s[1] : 1); }
      gl.bindVertexArray(vao); gl.bindTexture(gl.TEXTURE_2D, tex[o.tex || n]); gl.uniform4fv(u.uvr, o.uv || [0, 0, 1, 1]); gl.uniform1f(u.sh, o.sh || 0); gl.uniform1f(u.lit, o.lit || 0); gl.uniform4fv(u.tint, o.tint || Z); gl.uniform4fv(u.cut, o.cut || Z); gl.uniform4fv(u.box, m); gl.uniform2f(u.at, x, y); gl.uniform2f(u.anc, ax, ay); gl.uniform2f(u.scl, sx, sy); gl.uniform1f(u.rot, rot); gl.uniform1f(u.al, al); gl.uniform1f(u.keep, keep); gl.uniform1i(u.n, bones.length); if (bones.length) { gl.uniform4fv(u.A, A); gl.uniform4fv(u.B, B); gl.uniform4fv(u.C, C); } gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); },
    shape(kind, x, y, sx, sy, col, rot = 0, k = .55) { if (sx < .3 || sy < .3) return; const u = use(shape); gl.bindVertexArray(quad); gl.uniform1i(u.kind, kind); gl.uniform2f(u.at, x, y); gl.uniform2f(u.scl, sx, sy); gl.uniform1f(u.rot, rot); gl.uniform4fv(u.col, col); gl.uniform1f(u.k, k); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
  };
})();
