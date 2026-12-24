/* 麻糬本體：用距離場在片段著色器裡即時算出柔軟的形體。
   不含任何動畫；外部（GSAP）改 mochi.state 的數值，這裡只負責畫。 */
(function () {
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 uCenter; uniform float uScale, uTime, uTilt, uAlpha;
uniform vec3 uDrag, uBg, uShadow, uPowderCol, uFillCol;
uniform float uFlat, uGrain, uSpread, uMallet, uStick, uWrap, uFill, uPowder, uSteam, uFall, uFloorA;
const float FLOOR = -.62;

float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float cap(vec3 p,vec3 a,vec3 b,float r){ vec3 q=p-a,c=b-a; return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-r; }

/* 坐在桌上的一團：體積大致固定，壓扁就變寬，底部貼平 */
float lump(vec3 p){
  float w=1./sqrt(uFlat); vec3 s=vec3(w*1.04,.70*uFlat,w*1.0);
  p.y-=FLOOR+.56*uFlat; p.xz*=1.+.16*clamp(p.y,-.6,.9);
  float d=(length(p/s)-1.)*min(s.y,s.x);
  float k=length(p/s); d=k*(k-1.)/length(p/(s*s)+1e-5);
  return smax(d*.9,-(p.y+.56*uFlat),.30);
}
float pestle(vec3 p){
  p.y-=FLOOR+uMallet; float r=.40+.03*smoothstep(0.,1.2,p.y)-.13*smoothstep(1.1,1.5,p.y);
  vec2 q=vec2(length(p.xz)-r+.1,.1-p.y);
  return (min(max(q.x,q.y),0.)+length(max(q,0.))-.1)*.85;
}
float body(vec3 p){
  float L=length(uDrag), d=lump(p*(1.+.07*L))/(1.+.07*L);
  if(L>.001){
    vec3 n=uDrag/L; float t=clamp(dot(p,n)/L,0.,1.);
    float tip=.50/(1.+.22*L), r=mix(.66,tip,smoothstep(0.,1.,t))-min(.34,.17*L)*pow(4.*t*(1.-t),2.)*.85;
    d=smin(d,length(p-uDrag*t)-max(r,.035)*smoothstep(0.,.55,L),.42*min(1.,L*1.5)+.02);
  }
  if(uMallet<5.){
    float m=pestle(p); d=smax(d,-(m-.02),.22);
    if(uStick>.005){ float y0=FLOOR+.25, y1=FLOOR+uMallet+.03, t=clamp((p.y-y0)/max(y1-y0,.01),0.,1.);
      float r=.38-uStick*.30*pow(4.*t*(1.-t),.7); d=smin(d,(length(vec3(p.x,p.y-clamp(p.y,y0,y1),p.z))-r)*.8,.16); }
  }
  return d;
}
/* 米粒：格子裡各放一顆方向隨機的橢圓米 */
float grains(vec3 p){
  const float S=.150; const mat3 R=mat3(.36,.48,-.8,-.8,.60,0.,.48,.64,.60); float far=lump(p/uSpread)*uSpread; if(far>.16) return far-.07; vec3 p0=p; p=R*p; vec3 q=p/uSpread/S, b=floor(q-.5); float d=1e3;
  for(int i=0;i<8;i++){
    vec3 o=vec3(mod(float(i),2.),mod(floor(float(i)/2.),2.),floor(float(i)/4.)), id=b+o, r=h3(id+17.);
    vec3 c=(id+.5+(r-.5)*.8)*S;
    if(lump(c*R)<-.02){ vec3 a=normalize(r.zxy-.5+1e-3)*.058*mix(.35,1.,uGrain), w=p-c*uSpread;
      float t=dot(w,a)/dot(a,a); d=min(d,length(w-a*clamp(t,-1.,1.))-(mix(.078,.054,uGrain)-.014*min(t*t,1.))); }
  }
  return min(d,.10*uSpread+max(0.,far-.05));
}
/* 包餡：一張皮從攤開到收口 */
float skin(vec3 p){
  float w=clamp(uWrap,0.,1.), r=mix(1.75,.90,smoothstep(0.,.8,w)), h=mix(-1.22,.885,smoothstep(.0,1.,w));
  p.y-=FLOOR+r+.06; float a=atan(p.z,p.x); h+=(sin(a*5.+1.)*.05+sin(a*3.)*.06+sin(a*2.+2.)*.05)*(1.-w);
  float e=sqrt(max(r*r-h*h,.0001)); vec2 q=vec2(length(p.xz),p.y); float th=mix(.092,.115,w);
  return ((h*q.x<e*q.y)?length(q-vec2(e,h)):abs(length(q)-r))-th;
}
float fillD(vec3 p){ p.y-=FLOOR+.62+uFill; float d=length(p*vec3(1.,1.08,1.))-.50; return d-(vn(p*9.)-.5)*.05; }
float doughD(vec3 p){
  if(uWrap>=0.&&uWrap<.999){ float c=smoothstep(.8,1.,uWrap); float s=skin(p); return c>0.?mix(s,body(p),c):s; }
  float d=body(p);
  if(uWrap>-1.&&uWrap<0.) return mix(d,skin(p),smoothstep(-1.,0.,uWrap)); // 從一團攤成一張皮
  if(uGrain>.004) d=smin(grains(p)+(1.-uGrain)*.075,d+uGrain*mix(.17,.9,smoothstep(1.,1.3,uSpread)),.02+.09*(1.-uGrain));
  return d-((vn(p*1.6+3.)-.5)*.085+(vn(p*4.2)-.5)*.018)*(1.-uGrain);
}
float map(vec3 p){
  float d=doughD(p);
  if(uWrap>=0.&&uWrap<.95) d=min(d,fillD(p)*.9);
  if(uMallet<5.) d=min(d,pestle(p));
  return d;
}
vec3 nrm(vec3 p){ vec2 e=vec2(.0045,-.0045); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
/* 影子用的簡化外形：米堆的影子本來就糊，不必逐顆算 */
float mapS(vec3 p){
  if(uGrain<.004||uWrap>-1.) return map(p);
  float d=uSpread>1.02?lump(p/uSpread)*uSpread:body(p); d+=.06*uGrain; return uMallet<5.?min(d,pestle(p)):d;
}
float shade(vec3 p,vec3 l){ float r=1.,t=.06; for(int i=0;i<16;i++){ float d=mapS(p+l*t); r=min(r,4.2*d/t); t+=clamp(d,.05,.22); if(r<.01||t>2.6) break; } r=clamp(r,0.,1.); return r*r*(3.-2.*r); }
float ao(vec3 p,vec3 n){ float o=0.,w=1.; for(int i=1;i<6;i++){ float h=.075*float(i); o+=(h-map(p+n*h))*w; w*=.78; } return clamp(1.-1.5*o,0.,1.); }

void main(){
  vec2 q=(gl_FragCoord.xy-uCenter)/uScale; float px=1.2/uScale;
  float cs=cos(uTilt),sn=sin(uTilt); vec3 u=vec3(0.,cs,-sn), f=vec3(0.,-sn,-cs), ro=vec3(q.x,0.,0.)+u*q.y-f*5.;
  float t=0.,best=1e3,bt=0.; bool hit=false;
  for(int i=0;i<84;i++){ float d=map(ro+f*t); if(d<best){best=d;bt=t;} if(d<.0012){hit=true;break;} t+=d*.86; if(t>9.) break; }
  vec3 L=normalize(vec3(-.55,.95,.45)); vec4 col=vec4(0.);
  float ft=(FLOOR-ro.y)/f.y; vec3 fp=ro+f*ft;
  if(uFloorA>.01&&(!hit||t>ft)){
    float r2=dot(fp.xz,fp.xz); if(r2<30.){
      float o=0.,w=1.; for(int i=1;i<6;i++){ float h=.075*float(i); o+=(h-mapS(fp+vec3(0.,h,0.)))*w; w*=.78; } float a=clamp(1.5*o,0.,1.)/uSpread, s=1.-shade(fp+vec3(0.,.01,0.),L);
      col=vec4(uShadow,1.)*clamp(a*a*.50+s*.26/uSpread,0.,.72)*uFloorA; } }
  float cov=hit?1.:clamp(1.-best/px,0.,1.);
  if(cov>.003&&(hit?t:bt)<ft+.05){
    vec3 p=ro+f*(hit?t:bt), n=nrm(p); float d0=doughD(p);
    float mP=uMallet<5.?pestle(p):9., mF=(uWrap>=0.&&uWrap<.95)?fillD(p)*.9:9.;
    float wood=step(mP,min(d0,mF)), fil=step(mF,min(d0,mP))*(1.-wood);
    vec3 alb=vec3(.965,.945,.915); float spec=.22, sss=1.;
    alb=mix(alb,vec3(1.,.965,.89),uGrain);
    if(uPowder>0.){ float c=smoothstep(0.,.35,uPowder*1.5-(1.-(p.y-FLOOR)/1.5)*.55-(fbm(p*3.)*.6+fbm(p*24.)*.4)*.60+.1);
      float g=vn(p*46.)*.6+vn(p*95.)*.4; alb=mix(alb,uPowderCol*(.72+.5*g),c*(.80+.2*g)); spec*=1.-c; sss=1.-.8*c;
      alb*=1.+c*(.22*(fbm(p*13.)-.5)+.16*(fbm(p*31.+5.)-.5)); n=normalize(n+(vec3(vn(p*60.),vn(p*60.+9.),vn(p*60.+21.))-.5)*.5*c); }
    else { float c=smoothstep(.40,.72,fbm(p*3.2+4.)+.10*n.y)*(1.-uGrain), g=vn(p*52.)*.55+vn(p*110.)*.45;
      alb=mix(alb,vec3(1.,.985,.96),c*.85); alb*=1.-(1.-c)*.045*(1.-uGrain); spec=mix(.55,.05,c); sss=mix(1.15,.75,c);
      n=normalize(n+(vec3(vn(p*52.),vn(p*52.+9.),vn(p*52.+21.))-.5)*(.04+.20*c)*(1.-uGrain)); alb*=1.-(g-.5)*.10*c; }
    if(wood>.5){ float g=fbm(vec3(p.x*7.,p.y*.8,p.z*7.)); float ring=sin((length(p.xz)*22.+g*9.)); alb=mix(vec3(.50,.27,.13),vec3(.74,.47,.25),g*.8+ring*.1); spec=.12; sss=0.; }
    if(fil>.5){ float g=vn(p*22.); alb=uFillCol*(.55+.75*g); spec=.35; sss=.15; }
    float ndl=dot(n,L), sh=shade(p+n*.02+L*.26*uGrain,L), a=mix(ao(p,n),1.,.35*uGrain);
    float wrap=pow(clamp((ndl+.45*sss)/(1.+.45*sss),0.,1.),1.15);
    float thick=clamp(map(p-n*.30+L*.05)/-.30,0.,1.); float tr=(1.-thick)*sss;
    vec3 sky=mix(uBg,vec3(1.),.70), bounce=uBg*uBg;
    vec3 amb=mix(bounce,sky,.5+.5*n.y)*a;
    vec3 lit=alb*(vec3(1.06,1.0,.93)*wrap*mix(1.,sh,.72)*.82+amb*.48);
    lit+=alb*vec3(1.,.66,.55)*sss*(1.-smoothstep(-.2,.75,ndl))*.15*(.4+a) + alb*uBg*tr*.16;
    vec3 hv=normalize(L-f); float fr=pow(1.-clamp(dot(n,-f),0.,1.),3.);
    lit+=spec*pow(clamp(dot(n,hv),0.,1.),26.)*sh*.55 + fr*sky*.16*a*(1.-wood*.6);
    lit=lit/(1.+max(max(lit.r,lit.g),lit.b)*.10)*1.06;
    lit=pow(clamp(lit,0.,1.),vec3(1./2.2));
    col=mix(col,vec4(lit,1.),cov);
  }
  if(uSteam>.01){
    vec2 s=q-vec2(0.,.35); float w=.75+.35*max(s.y,0.); vec3 np=vec3(s.x*1.15+sin(s.y*1.6+uTime*.5)*.2,s.y*.75-uTime*.42,uTime*.11);
    float m=smoothstep(.42,.86,fbm(np*1.7))*smoothstep(w+.35,w*.2,abs(s.x))*smoothstep(-.35,.5,s.y)*smoothstep(2.9,.9,s.y);
    float k=m*uSteam*.85; col=mix(col,vec4(1.),k);
  }
  if(uFall>.01) for(int i=0;i<3;i++){ // 撒粉
    float k=float(i), z=26.+k*13.; vec2 g=vec2(q.x*z+sin(q.y*3.+k)*.8,q.y*z*.62+uTime*(17.+k*5.)), id=floor(g); vec3 r=h3(vec3(id,k*7.+1.));
    float m=step(r.x,(.10+.26*vn(vec3(q.x*2.,q.y*1.3+uTime*3.,k)))*uFall)*smoothstep(.30,.12,length((fract(g)-.5-(r.yz-.5)*.4)*vec2(1.,.8)))*smoothstep(1.,.1,abs(q.x))*smoothstep(.0,.5,q.y+.1)*smoothstep(3.,1.9,q.y);
    col=mix(col,vec4(pow(uPowderCol,vec3(.4545))*.9,1.),m); }
  gl_FragColor=col*uAlpha;
}`;

  const hex = h => { if (typeof h !== 'string') return h; const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => v / 255); };
  const lin = c => c.map(v => Math.pow(v, 2.2));

  class Mochi {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = this.gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('no webgl');
      const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      this.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; this.u[k] = gl.getUniformLocation(p, k); }
      gl.enable(gl.SCISSOR_TEST);
      /* x,y：畫面座標（px）；size：麻糬半徑（px）；dx,dy：被拉開的距離（以半徑為單位） */
      this.state = { x: 0, y: 0, size: 200, dx: 0, dy: 0, dz: 0, flat: 1, grain: 0, spread: 1, mallet: 6, stick: 0, wrap: -1, fill: 0, powder: 0, steam: 0, fall: 0,
        tilt: .42, alpha: 1, floor: 1, bg: '#F6C3CB', shadow: '#5A1728', powderCol: '#D79A4B', fillCol: '#8A4B1E' };
      this.quality = 1; this.ms = 8; this.resize();
    }
    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.6) * this.quality;
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    }
    render(time) {
      const { gl, u, state: s, dpr } = this, S = s.size, H = this.canvas.height, f1 = (k, v) => gl.uniform1f(u[k], v), f3 = (k, v) => gl.uniform3f(u[k], v[0], v[1], v[2]);
      gl.scissor(0, 0, this.canvas.width, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (s.alpha < .005) return;
      // 只算麻糬所在的範圍，其他地方不花運算
      const wide = 1.75 / Math.sqrt(s.flat) * (s.grain > 0 ? Math.max(1, s.spread) : 1) + (s.wrap > -1 && s.wrap < 1 ? .5 : 0), tall = s.mallet < 5 ? 5 : s.steam > .01 ? 3.4 : s.fall > .01 ? 3.2 : s.wrap >= 0 && s.wrap < 1 ? 1.8 + s.fill : 0;
      const l = s.x - S * (wide + Math.max(0, -s.dx)), r = s.x + S * (wide + .4 + Math.max(0, s.dx)), t = s.y - S * Math.max(wide * .9 + Math.max(0, s.dy), tall), b = s.y + S * (wide * .95 + Math.max(0, -s.dy));
      const X0 = Math.max(0, Math.floor(l * dpr)), Y0 = Math.max(0, Math.floor(H - b * dpr)), X1 = Math.min(this.canvas.width, Math.ceil(r * dpr)), Y1 = Math.min(H, Math.ceil(H - t * dpr));
      if (X1 <= X0 || Y1 <= Y0) return;
      gl.scissor(X0, Y0, X1 - X0, Y1 - Y0); gl.viewport(0, 0, this.canvas.width, H);
      gl.uniform2f(u.uCenter, s.x * dpr, H - s.y * dpr); f1('uScale', S * dpr); f1('uTime', time); f1('uTilt', s.tilt); f1('uAlpha', s.alpha);
      const c = Math.cos(s.tilt), n = Math.sin(s.tilt); f3('uDrag', [s.dx, s.dy * c, -s.dy * n + s.dz]);
      f3('uBg', lin(hex(s.bg))); f3('uShadow', hex(s.shadow)); f3('uPowderCol', lin(hex(s.powderCol))); f3('uFillCol', lin(hex(s.fillCol)));
      f1('uFlat', s.flat); f1('uGrain', s.grain); f1('uSpread', s.spread); f1('uMallet', s.mallet); f1('uStick', s.stick); f1('uWrap', s.wrap); f1('uFill', s.fill); f1('uPowder', s.powder); f1('uSteam', s.steam); f1('uFall', s.fall); f1('uFloorA', s.floor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
  window.Mochi = Mochi;
})();
