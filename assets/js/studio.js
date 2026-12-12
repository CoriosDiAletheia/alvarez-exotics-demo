/* Álvarez Exotics Studio · "El techo"
   Un auto conceptual trazado en tiempo real (WebGL, sin librerías) bajo un panal
   de tubos LED. El mismo render sirve para el hero y para el Wrap Lab.
   new Studio(canvas, opciones) → .setPaint(), .wave(), .view, .on, .start(), .stop() */
(() => {
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  const FS = (hq) => `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes; uniform float uT,uOn,uExp,uWrap,uPulse,uFocal; uniform vec2 uShift,uPulseAt;
uniform vec3 uRo,uTa,uHit; uniform vec4 uA,uB; uniform vec2 uA2,uB2; uniform vec3 uGlow,uBase; uniform vec2 uZone;
#define STEPS ${hq ? 78 : 56}
const float CH=3.05;
#define PX (2./(uRes.y*uFocal))
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float gs(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}

/* ---- Carrocería ---- */
float lower(vec3 p){
  float x=sqrt(p.x*p.x+.0012),z=p.z;
  float nose=smoothstep(.55,2.5,z);
  float h=.80-.37*nose*nose-.03*smoothstep(-1.5,-2.4,z);
  h+=.115*gs(x,.70,.22)*gs(z,1.34,.62);
  h+=.13*gs(x,.74,.26)*gs(z,-1.22,.75);
  h-=.05*gs(x,.36,.17)*smoothstep(.75,1.25,z)*smoothstep(2.35,1.7,z);
  h-=.05*smoothstep(.95,.2,x)*smoothstep(-.9,-1.6,z);
  float w=.965-.13*smoothstep(1.45,2.4,z)-.085*gs(z,.12,.62)-.07*smoothstep(-1.7,-2.4,z);
  w+=.035*gs(z,-1.3,.5);
  w-=.10*smoothstep(.46,.12,p.y);
  w-=.055*gs(p.y,.44,.13)*gs(z,-.25,.75);
  w-=.10*smoothstep(.60,.95,p.y);
  float d=smax(p.y-h,x-w,.11);
  float f=2.30-.30*x*x-.16*smoothstep(.36,.12,p.y);
  d=smax(d,z-f,.16);
  d=smax(d,-z-2.22+.10*x*x-.10*smoothstep(.75,.3,p.y),.10);
  return smax(d,.125-p.y,.04);
}
float cabin(vec3 p){
  float x=abs(p.x),z=p.z;
  float u=(z+.22)/(z>-.22?1.36:1.72);
  float y=.69+.46*(1.-pow(abs(u),2.15));
  float w=.745-.50*(max(p.y,.6)-.78)-.13*smoothstep(-.1,1.1,z)-.22*smoothstep(-.5,-1.8,z);
  return max(smax(p.y-y,x-w,.10),.55-p.y);
}
vec2 wc(float z){return vec2(.345,z>0.?1.36:-1.33);}
float wheel(vec3 p){
  vec2 c=wc(p.z);float r=length(p.yz-c),x=abs(p.x);
  float t=smax(r-.345,abs(x-.80)-.125,.035);
  float dish=max(r-.262,.868-.05*smoothstep(.26,.02,r)-x);
  return max(t,-dish);
}
float map(vec3 p){
  float b=smin(lower(p),cabin(p),.045);
  vec2 c=wc(p.z);
  b=smax(b,-max(length(p.yz-c)-.385,.60-abs(p.x)),.018);
  float sp=max(max(abs(p.y-.885-.02*p.x*p.x)-.012,abs(p.z+2.10)-.13),abs(p.x)-.80);
  sp=min(sp,max(max(abs(abs(p.x)-.50)-.012,abs(p.z+2.08)-.07),abs(p.y-.82)-.07));
  return min(min(b,wheel(p)),sp);
}
vec3 nrm(vec3 p){
  vec2 e=vec2(.0022,-.0022);
  return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));
}
vec2 box(vec3 ro,vec3 rd){
  vec3 m=1./rd,n=m*(ro-vec3(0.,.6,0.)),k=abs(m)*vec3(1.06,.62,2.42);
  vec3 a=-n-k,b=-n+k;return vec2(max(max(a.x,a.y),a.z),min(min(b.x,b.y),b.z));
}
float gC;
float march(vec3 ro,vec3 rd,float n){
  gC=1.;float cm=9.,ct=-1.;
  vec2 b=box(ro,rd);if(b.x>b.y||b.y<0.)return -1.;
  float t=max(b.x,0.);
  for(int i=0;i<STEPS;i++){
    if(float(i)>=n)break;
    float d=map(ro+rd*t);
    if(d<.0009*t)return t;
    float q=d/t;if(q<cm){cm=q;ct=t;}
    t+=d*.82;if(t>b.y)break;
  }
  gC=1.-smoothstep(.15,1.,cm/PX);return gC>0.?ct:-1.;
}

/* ---- Panal de luz ---- */
vec3 comb(vec2 p,float w){
  const float S=1.22;vec2 q=p/S,r=vec2(1.,1.7320508),h=r*.5;
  vec2 a=mod(q,r)-h,b=mod(q-h,r)-h,g=dot(a,a)<dot(b,b)?a:b,id=q-g;
  vec2 k=abs(g);float d=(.5-max(dot(k,vec2(.5,.8660254)),k.x))*S;
  float lw=.024,ww=lw+w;
  float l=exp(-d*d/(ww*ww))*(lw/ww)*5.2+exp(-d*5.5)*.10;
  float hs=h21(id+3.1);
  float on=smoothstep(hs*.82,hs*.82+.10,uOn);
  on*=1.-.75*step(.5,fract(uOn*23.+hs*7.))*step(uOn,.985)*step(hs*.82+.02,uOn)*step(uOn,hs*.82+.16);
  l*=on;
  vec2 e=smoothstep(vec2(4.6,6.6),vec2(3.1,4.6),abs(p));l*=e.x*e.y;
  float pr=length(p-uPulseAt)-uPulse*11.;
  float pl=exp(-pr*pr*1.6)*(1.-smoothstep(.55,1.,uPulse))*step(.0001,uPulse);
  vec3 c=vec3(.93,.97,1.)*l;
  return c*(1.+pl*1.2)+uGlow*l*pl*4.;
}
vec3 env(vec3 ro,vec3 rd,float rough,float px){
  vec3 c=vec3(.006,.0066,.0078)+vec3(.030,.033,.038)*smoothstep(-.25,.55,rd.y)*uOn;
  c+=vec3(.16,.172,.19)*exp(-pow((rd.y-.10)*7.,2.))*(.35+.65*smoothstep(-.2,.9,abs(rd.x)))*uOn;
  if(rd.y>.015){
    float t=(CH-ro.y)/rd.y;vec2 p=ro.xz+rd.xz*t;
    c+=comb(p,(rough*.42+px)*t)*exp(-t*.045);
  }
  return c;
}

/* ---- Materiales ---- */
/* 0 completo · 1 cofre y toldo · 2 franjas */
float zone(float k,vec3 p,vec3 n){
  if(k<.5)return 1.;
  float x=abs(p.x),e=.004;
  if(k<1.5){
    float hd=smoothstep(e,-e,x-.50+.12*smoothstep(1.,2.1,p.z))*smoothstep(e,-e,p.z-1.98+.25*x*x)*step(.60,p.z);
    return max(hd*step(.35,n.y),smoothstep(.99,1.0,p.y));
  }
  return max(smoothstep(e,-e,abs(x-.135)-.075),smoothstep(e,-e,abs(x-.245)-.012))*step(.1,n.y+step(1.9,abs(p.z)));
}
vec3 paint(vec3 p,vec3 n,vec3 rd,float px){
  float ndv=clamp(-dot(n,rd),0.,1.);
  float fr=length(p-uHit)-uWrap*5.2+.035*sin(p.x*9.+p.z*7.);
  float m=uWrap>=1.?1.:smoothstep(.02,-.02,fr);
  float z=mix(zone(uZone.x,p,n),zone(uZone.y,p,n),m);
  vec4 c=mix(vec4(uBase,0.),mix(uA,uB,m),z);vec2 e=mix(uA2,uB2,m)*z;
  vec3 r=reflect(rd,n);
  vec3 refl=env(p+n*.01,r,c.a,px);
  float sky=pow(clamp(n.y*.5+.5,0.,1.),1.6)*uOn;
  float ao=.45+.55*smoothstep(.12,.62,p.y);
  float F=mix(.10,.03,c.a)+(1.-c.a*.75)*.82*pow(1.-ndv,4.5);
  vec3 col=c.rgb*(.045*uOn+.70*sky*sky)*(1.-e.x*.45);
  vec3 tint=mix(vec3(1.),c.rgb*1.5+.06,e.x);
  col+=refl*(1.55-c.a)*tint*mix(F,.55+.45*F,e.x*.85);
  col+=refl*c.rgb*(.16*(1.-e.x))*(1.+c.a);
  if(e.y>0.){vec3 q=floor(p*460.);float s=fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);
    col+=(c.rgb+.15)*pow(s,10.)*e.y*sky*.55/(1.+PX*900.);}
  col+=(uGlow*.5+.6)*exp(-abs(fr)*26.)*step(.0001,uWrap)*(1.-smoothstep(.75,1.,uWrap))*1.1;
  return col*ao;
}
float seam(float d,float w){return 1.-.82*smoothstep(w,0.,abs(d));}
vec3 shade(vec3 p,vec3 rd,float t){
  vec3 n=nrm(p);float p0=PX*.7*t;float px=p0+min(length(fwidth(n))*.5,.45);float x=abs(p.x);
  float ndv=clamp(-dot(n,rd),0.,1.);
  vec2 c=wc(p.z);float wr=length(p.yz-c);
  vec3 r=reflect(rd,n);
  if(wr<.392&&x>.60&&wheel(p)<.014){
    if(wr<.268){
      float a=atan(p.y-c.x,p.z-c.y);float sp=abs(fract(a/6.2831*5.+.25)-.5)*2.;
      float s=smoothstep(.34+.25*wr,.26+.25*wr,abs(sp-.5)*1.6*(.35+wr*2.2));
      s=max(s,smoothstep(.222,.235,wr));s=max(s,smoothstep(.06,.05,wr));
      vec3 rim=vec3(.018)+env(p,r,.12,px)*.34+vec3(.10)*pow(clamp(n.y*.5+.5,0.,1.),2.)*uOn;
      return mix(vec3(.004),rim*1.15+vec3(.012)*uOn,s);
    }
    return vec3(.0045)+vec3(.02)*pow(1.-ndv,3.)*uOn;
  }
  if(p.y>.83&&abs(p.z+2.10)<.15&&x<.82||(abs(p.z+2.08)<.08&&abs(x-.5)<.02&&p.y>.765))
    return vec3(.006)+env(p,r,.03,px)*.12;
  if(wr<.386&&x>.595)return vec3(.002);
  float cb=cabin(p),lo=lower(p);
  if(cb<lo+.004&&p.y>.74){
    /* Cristales negros y toldo del color del auto */
    float roof=smoothstep(.012,.0,abs(x)-(.50-.10*smoothstep(0.,.5,abs(p.z+.2))))*smoothstep(.17,.155,abs(p.z+.36)-.16);
    float pil=smoothstep(.020,.012,abs(x-(.725-.50*(p.y-.78)-.13*smoothstep(-.1,1.1,p.z)-.22*smoothstep(-.5,-1.8,p.z))+.015))*smoothstep(.2,.5,abs(n.y));
    float eng=smoothstep(-.86,-.88,p.z);
    vec3 gl=vec3(.003)+env(p+n*.01,r,.0,px)*(.07+.8*pow(1.-ndv,5.));
    vec3 pt=paint(p,n,rd,px);
    float k=max(max(roof*step(.6,n.y),pil),0.);
    if(eng>0.){float lv=smoothstep(.35,.5,abs(fract(p.z*13.)-.5));gl*=mix(1.,.35+.65*lv,eng*step(x,.42));k=max(k,eng*smoothstep(.40,.43,x));}
    return mix(gl,pt,clamp(k,0.,1.));
  }
  vec3 col=paint(p,n,rd,px);
  float fl=.0024+.0012*t;
  /* Juntas de cofre, puertas y tapa trasera */
  float s=1.;
  if(p.z>.62&&n.y>.35){s*=mix(1.,seam(x-(.50+.12*smoothstep(1.,2.1,p.z)*-1.),fl),step(p.z,1.98));s*=mix(1.,seam(p.z-1.98+.25*x*x,fl),step(x,.40));}
  if(n.y<.6&&p.y>.2&&p.y<.80){
    s*=seam(p.z-.70+.12*(p.y-.5),fl);s*=mix(1.,seam(p.z+.46-.35*(p.y-.45),fl),1.);
    s*=mix(1.,seam(p.y-.205,fl),step(abs(p.z-.1),.6));
  }
  col*=s;
  /* Tomas de aire y faldones en negro */
  float k=smoothstep(.200,.192,p.y+.02*smoothstep(1.,2.,p.z));
  if(p.z>1.75)k=max(k,smoothstep(.0,.012,.118-abs(p.y-.245+.03*x))*smoothstep(.0,.02,abs(x-.0)-.30)*smoothstep(0.,.02,.80-x)*.96);
  if(p.z>1.9)k=max(k,smoothstep(0.,.012,.055-abs(p.y-.195))*smoothstep(0.,.02,.24-x));
  float si=max(abs(p.y-.50-.16*(p.z+.72))-.10*smoothstep(-.52,-.86,p.z),abs(p.z+.74+.35*(p.y-.5))-.20);
  if(x>.7)k=max(k,smoothstep(.0,-.012,si));
  if(p.z<-2.)k=max(k,smoothstep(0.,.012,.13-abs(p.y-.27))*smoothstep(0.,.02,.78-x));
  col=mix(col,vec3(.0025)+env(p,r,.2,px)*.012,k);
  /* Luces: un trazo delgado, como los tubos */
  if(p.z>1.5&&x>.40){
    float ly=.585+.155*(x-.62)-.02*smoothstep(1.7,2.2,p.z);
    float ll=abs(p.y-ly);float mk=smoothstep(.40,.44,x)*smoothstep(.86,.82,x);
    col=mix(col,vec3(.004)+env(p,r,0.,px)*.10,smoothstep(.034,.026,ll)*mk);
    col+=vec3(.95,.98,1.)*(smoothstep(.0055+p0,.002,ll)*5.+exp(-ll*42.)*.10)*mk*uOn;
  }
  if(p.z<-1.95){
    float ll=abs(p.y-.64);float mk=smoothstep(.86,.80,x);
    col=mix(col,vec3(.004),smoothstep(.036,.028,ll)*mk);
    col+=vec3(1.,.035,.02)*(smoothstep(.0065+p0,.002,ll)*3.4+exp(-ll*30.)*.16)*mk*uOn;
  }
  return col;
}
void main(){
  vec2 uv=(2.*gl_FragCoord.xy-uRes)/uRes.y-uShift;
  vec3 f=normalize(uTa-uRo),s=normalize(cross(f,vec3(0.,1.,0.))),u=cross(s,f);
  vec3 rd=normalize(f*uFocal+s*uv.x+u*uv.y);
  vec3 col;float t=march(uRo,rd,float(STEPS));float cov=t>0.?gC:0.;
  vec3 car=vec3(0.);if(t>0.)car=shade(uRo+rd*t,rd,t);
  if(cov>.99)col=car;
  else if(rd.y<-.0005){
    float tf=-uRo.y/rd.y;vec3 p=uRo+rd*tf;
    float g=fract(sin(dot(floor(p.xz*90.),vec2(12.9,78.2)))*4375.5);
    vec3 r=normalize(reflect(rd,vec3(0.,1.,0.))+vec3(g-.5,0.,.5-g)*.004);
    float F=.07+.6*pow(1.-clamp(-rd.y,0.,1.),4.);
    vec3 rf=env(p,r,.045,.9*PX*tf);
    ${hq ? 'float tr=march(p+vec3(0.,.004,0.),r,34.);if(tr>0.)rf=mix(rf,shade(p+r*tr,r,tf+tr)*exp(-tr*.8),gC);' : 'float tr=march(p+vec3(0.,.004,0.),r,24.);if(tr>0.)rf=mix(rf,uB.rgb*.12*exp(-tr)*uOn+.003,gC);'}
    float q=max(abs(p.x)-.80,abs(p.z)-2.05);
    float sh=smoothstep(-.25,.75,q);
    vec2 e=smoothstep(vec2(8.5,10.),vec2(1.,1.5),abs(p.xz));
    col=vec3(.040,.043,.048)*e.x*e.y*(.06+.94*sh)*uOn*(.92+.08*g)+rf*F*(.25+.75*sh)+vec3(.002);
    col=mix(col,vec3(.010,.011,.013)*uOn+.002,smoothstep(7.,17.,tf));
  }else{
    col=vec3(.002)+vec3(.010,.011,.013)*uOn;
    if(rd.y>.01){float tt=(CH-uRo.y)/rd.y;col+=comb(uRo.xz+rd.xz*tt,.9*PX*tt)*exp(-tt*.07);}
  }
  if(cov>0.&&cov<=.99)col=mix(col,car,cov);
  col*=uExp;
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
  col=pow(clamp(col,0.,1.),vec3(.4545));
  vec2 v=gl_FragCoord.xy/uRes-.5;col*=1.-dot(v,v)*.5;
  col+=(h21(gl_FragCoord.xy+fract(uT)*60.)-.5)/170.;
  gl_FragColor=vec4(col,1.);
}`;

  const lin = (hex) => [1, 3, 5].map((i) => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
  const FIN = { brillo: [0, 0, 0], satin: [.2, .12, 0], mate: [.62, 0, 0], metal: [.03, .62, 1] };

  class Studio {
    constructor(canvas, o = {}) {
      this.c = canvas; this.o = o; this.ok = false;
      this.hq = o.hq; this.maxScale = o.maxScale || 1; this.scale = o.scale || .8; this.fps = o.fps || 60;
      this.view = { yaw: .62, pitch: .13, dist: 6.2, focal: 2.4, sx: 0, sy: 0, ty: .52, tz: 0 };
      this.on = 1; this.exp = 1; this.pulse = 0; this.wrap = 1; this.pulseAt = [0, 0]; this.hit = [0, .5, 2];
      this.A = [0, 0, 0, 0]; this.A2 = [0, 0]; this.B = this.A; this.B2 = this.A2; this.glow = [.5, .5, .5];
      this.zone = [0, 0]; this.base = [.004, .0045, .006];
      this.running = false; this.dt = []; this.onFrame = o.onFrame || (() => {});
      const gl = this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) return;
      gl.getExtension('OES_standard_derivatives');
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
      this.vs = sh(gl.VERTEX_SHADER, VS); this.fs = sh(gl.FRAGMENT_SHADER, FS(this.hq));
      const p = this.p = gl.createProgram(); gl.attachShader(p, this.vs); gl.attachShader(p, this.fs); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); this.ok = false; canvas.classList.remove('is-on'); });
    }
    /* Espera a que el shader compile sin trabar el hilo principal */
    ready() {
      return new Promise((res) => {
        const gl = this.gl; if (!gl) return res(false);
        const ext = gl.getExtension('KHR_parallel_shader_compile');
        const fin = () => {
          if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) { console.warn(gl.getShaderInfoLog(this.fs)); return res(false); }
          gl.useProgram(this.p);
          gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
          gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          this.u = {}; 'uRes uT uOn uExp uWrap uPulse uFocal uShift uPulseAt uRo uTa uHit uA uB uA2 uB2 uGlow uBase uZone'.split(' ').forEach((n) => this.u[n] = gl.getUniformLocation(this.p, n));
          this.ok = true; this.size(); res(true);
        };
        const poll = () => (!ext || gl.getProgramParameter(this.p, ext.COMPLETION_STATUS_KHR) ? fin() : setTimeout(poll, 30));
        setTimeout(poll, 0);
      });
    }
    size() {
      const r = this.c.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      const cap = this.o.maxPx || 1500000;
      let k = dpr * this.scale; const px = r.width * r.height * k * k; if (px > cap) k *= Math.sqrt(cap / px);
      const w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k));
      if (w !== this.c.width || h !== this.c.height) { this.c.width = w; this.c.height = h; this.gl && this.gl.viewport(0, 0, w, h); }
    }
    paintOf(hex, fin) { const f = FIN[fin] || FIN.brillo; return [[...lin(hex), f[0]], [f[1], f[2]]]; }
    setPaint(hex, fin, o = {}) {
      const [b, b2] = this.paintOf(hex, fin);
      if (this.wrap > .35) { this.A = this.B; this.A2 = this.B2; }
      if (o.zone !== undefined) {
        if (this.wrap > .35) this.zone[0] = this.zone[1];
        this.zone[1] = o.zone; if (o.now) this.zone[0] = o.zone;
        const l = b[0] * .3 + b[1] * .6 + b[2] * .1; this.base = l > .09 ? [.004, .0045, .006] : [.62, .64, .66];
      }
      this.B = b; this.B2 = b2; this.glow = lin(o.glow || hex);
      if (o.now) { this.A = b; this.A2 = b2; this.wrap = 1; this.pulse = 0; } else {
        this.wrap = 0.0001; this.hit = o.hit || [.3, .6, 2.1];
        if (o.pulse !== false) this.wave(o.at || [this.hit[0], this.hit[2]]);
      }
      this.kick();
    }
    wave(at) { this.pulseAt = at; this.pulse = .0001; this.kick(); }
    cam() {
      const v = this.view, cp = Math.cos(v.pitch);
      const ta = [0, v.ty, v.tz];
      return [[Math.sin(v.yaw) * cp * v.dist, v.ty + Math.sin(v.pitch) * v.dist, v.tz + Math.cos(v.yaw) * cp * v.dist], ta];
    }
    draw(now = performance.now()) {
      if (!this.ok) return; const gl = this.gl, u = this.u, v = this.view, [ro, ta] = this.cam();
      ro[1] = Math.max(ro[1], .06);
      gl.uniform2f(u.uRes, this.c.width, this.c.height); gl.uniform1f(u.uT, (now / 1000) % 60);
      gl.uniform1f(u.uOn, this.on); gl.uniform1f(u.uExp, this.exp); gl.uniform1f(u.uWrap, this.wrap); gl.uniform1f(u.uPulse, this.pulse);
      gl.uniform1f(u.uFocal, v.focal); gl.uniform2f(u.uShift, v.sx, v.sy); gl.uniform2fv(u.uPulseAt, this.pulseAt);
      gl.uniform3fv(u.uRo, ro); gl.uniform3fv(u.uTa, ta); gl.uniform3fv(u.uHit, this.hit);
      gl.uniform4fv(u.uA, this.A); gl.uniform4fv(u.uB, this.B); gl.uniform2fv(u.uA2, this.A2); gl.uniform2fv(u.uB2, this.B2); gl.uniform3fv(u.uGlow, this.glow); gl.uniform3fv(u.uBase, this.base); gl.uniform2fv(u.uZone, this.zone);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    start() { if (this.running || !this.ok) return; this.running = true; this.last = 0; this.dt = []; this.kick(); }
    stop() { this.running = false; cancelAnimationFrame(this.raf); this.raf = 0; }
    kick() { if (this.ok && this.running && !this.raf) { this.last = 0; this.raf = requestAnimationFrame((t) => this.loop(t)); } }
    loop(t) {
      this.raf = 0; if (!this.running) return;
      const gap = this.last ? t - this.last : 16;
      if (this.last && gap < 1000 / this.fps - 3) { this.raf = requestAnimationFrame((n) => this.loop(n)); return; }
      this.last = t; const d = Math.min(gap, 250) / 1000;
      if (this.wrap < 1) this.wrap = Math.min(1, this.wrap + d / 1.5);
      if (this.pulse > 0) { this.pulse += d / 1.5; if (this.pulse >= 1) this.pulse = 0; }
      const alive = this.onFrame(d, t) !== false;
      this.draw(t); this.adapt(gap);
      if (alive || this.wrap < 1 || this.pulse > 0) this.raf = requestAnimationFrame((n) => this.loop(n));
    }
    /* Baja o sube la resolución según lo que aguante el equipo */
    adapt(gap) {
      if (gap > 250) return; this.dt.push(gap); if (this.dt.length < 24 && (this.dt.length < 6 || this.dt.reduce((a, b) => a + b) < 700)) return;
      const m = [...this.dt].sort((a, b) => a - b)[this.dt.length >> 1], goal = 1000 / this.fps; this.dt = [];
      const s = this.scale, min = this.o.minScale || .34;
      if (m > goal * 1.45 && s > min) { this.scale = Math.max(min, s * .84); this.slow = (this.slow || 0) + 1; }
      else if (m < goal * 1.12 && s < this.maxScale && (this.slow || 0) < 2) this.scale = Math.min(this.maxScale, s * 1.08);
      if (s !== this.scale) this.size();
    }
  }
  window.Studio = Studio;
})();
