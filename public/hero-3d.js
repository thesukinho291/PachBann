(() => {
  'use strict';
  const TAU = 2*Math.PI;
  const vert = `
    attribute vec3 p,n;
    attribute float mat;
    uniform vec3 angle;
    uniform vec2 scale;
    varying vec3 N,P,L;
    varying float M;
    void main(){
      vec3 c=cos(angle),s=sin(angle);
      mat3 rot=mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.)
              *mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)
              *mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x);
      P=rot*p; N=rot*n; L=p; M=mat;
      float w=1.-P.z*.16;
      gl_Position=vec4(P.xy*scale,-P.z*.45,w);
    }`;
  const frag = `
    precision mediump float;
    varying vec3 N,P,L;
    varying float M;
    uniform sampler2D ink;
    void main(){
      vec3 n=normalize(N), v=normalize(vec3(-P.xy*.16,1.-P.z*.16));
      vec3 r=reflect(-v,n);
      float a=dot(r,vec3(.78,.56,.27));
      float b=dot(r,vec3(-.55,.76,.34));
      float strip=smoothstep(.19,.31,a)*(1.-smoothstep(.49,.59,a));
      float soft=1.-smoothstep(.06,.85,abs(b-.54));
      float line=1.-smoothstep(.015,.09,abs(b+.21));
      float rim=pow(1.-abs(dot(n,v)),2.);
      vec3 sage=vec3(.79,.99,.45);
      vec3 env=vec3(.16,.185,.17)+vec3(.64,.68,.66)*strip+sage*.45*soft+vec3(.55)*line;
      vec3 color;
      if(M<.5){
        float radial=dot(normalize(L.xy+vec2(.0001)),normalize(r.xy+vec2(.001)));
        float shine=pow(abs(radial),6.);
        color=vec3(.066,.081,.075)+env*.14+shine*vec3(.095,.106,.098);
        vec4 t=texture2D(ink,vec2(.5+L.x*.5,.5-L.y*.5));
        color=mix(color,t.rgb,t.a);
      }else if(M<1.5){
        color=env*.85+rim*.09;
      }else if(M<2.5){
        color=sage*(.47+strip*.55+soft*.18)+vec3(.29)*line;
      }else{
        float grad=.5+.5*sin(6.*L.y+3.*L.x+2.2*r.x);
        color=vec3(.51,.55,.53)+env*.47+grad*.17+rim*sage*.21;
      }
      gl_FragColor=vec4(color,1.);
    }`;
  // Perfil torneado. Cada mudança de material corresponde a uma peça do aro.
  function geometry(){
    const data=[], point=(r,a,z)=>[r*Math.cos(a),r*Math.sin(a),z];
    function tri(a,b,c,na,nb,nc,m){data.push(...a,...na,m,...b,...nb,m,...c,...nc,m);}
    const profile=[[0,-.12],[.9,-.12],[.97,-.105],[.993,-.08],[1,-.057],[1,-.036],[.993,-.028],[.993,.003],[1,.014],[1,.04],[.985,.063],[.963,.074],[.954,.059],[.942,.054],[.932,.064],[.772,.069],[.766,.058],[.758,.068],[0,.074]];
    const materials=[1,1,1,1,2,1,1,1,2,1,1,2,1,1,0,1,1,0];
    for(let k=1;k<profile.length;k++){
      const [r,z]=profile[k-1],[R,Z]=profile[k],dr=R-r,dz=Z-z,len=Math.hypot(dr,dz);
      for(let j=0;j<144;j++){
        const a=j*TAU/144,b=(j+1)*TAU/144;
        const A=point(r,a,z),B=point(r,b,z),C=point(R,b,Z),D=point(R,a,Z);
        const normal=t=>[dz*Math.cos(t)/len,dz*Math.sin(t)/len,-dr/len];
        const u=normal(a),v=normal(b),m=materials[k-1];
        tri(A,B,C,u,v,v,m);tri(A,C,D,u,v,u,m);
      }
    }
    // Contornos do P e do B. As contraformas atravessam toda a extrusão.
    function loop(start,steps){
      let pts=[start],p=start;
      for(const s of steps){
        if(s.length===2)pts.push(s);
        else for(let j=1;j<=12;j++){
          const t=j/12,u=1-t;
          pts.push([u*u*p[0]+2*u*t*s[0]+t*t*s[2],u*u*p[1]+2*u*t*s[1]+t*t*s[3]]);
        }
        p=pts[pts.length-1];
      }
      return pts.map(([x,y])=>[x/154,-y/154]);
    }
    const P=[loop([-58,-89],[[-25,-89],[7,-89,7,-53],[7,-16,-25,-16],[-40,-16],[-40,40],[-58,40]]),
      loop([-40,-76],[[-27,-76],[-12,-76,-12,-53],[-12,-29,-27,-29],[-40,-29]])];
    const B=[loop([4,-32],[[34,-32],[63,-32,63,-2],[63,18,48,24],[68,29,68,55],[68,91,34,91],[4,91]]),
      loop([20,-19],[[31,-19],[46,-19,46,-1],[46,18,31,18],[20,18]]),
      loop([20,32],[[34,32],[51,32,51,54],[51,77,34,77],[20,77]])];
    function letter(paths){
      const up=[0,0,1];
      const caps=paths.map((pts,idx)=>{
        let area=0;
        pts.forEach(([x,y],i)=>{const q=pts[(i+1)%pts.length];area+=x*q[1]-y*q[0];});
        if((area>0)!==(idx===0))pts.reverse();
        const norm=pts.map((p,i)=>{const q=pts[(i+1)%pts.length],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);return [dy/l,-dx/l];});
        const inset=pts.map(([x,y],i)=>{let a=norm[(i+pts.length-1)%pts.length],b=norm[i],d=.009/(1+a[0]*b[0]+a[1]*b[1]);return [x-(a[0]+b[0])*d,y-(a[1]+b[1])*d];});
        pts.forEach((p,i)=>{
          let j=(i+1)%pts.length,q=pts[j],n=[...norm[i],0],h=[n[0]*.7,n[1]*.7,.714];
          let A=[...p,.072],B=[...q,.072],C=[...q,.16],D=[...p,.16],E=[...inset[j],.174],F=[...inset[i],.174];
          tri(A,B,C,n,n,n,1);tri(A,C,D,n,n,n,1);tri(D,C,E,h,h,h,3);tri(D,E,F,h,h,h,3);
        });
        return inset;
      });
      const ys=[...new Set(caps.flat().map(p=>p[1]))].sort((a,b)=>a-b);
      for(let k=1;k<ys.length;k++){
        const lo=ys[k-1],hi=ys[k],mid=(lo+hi)/2,hits=[];
        for(const pts of caps)pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];
          if(mid>Math.min(p[1],q[1])&&mid<Math.max(p[1],q[1])){
            const x=y=>p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]);
            hits.push([x(lo),x(hi)]);
          }});
        hits.sort((a,b)=>a[0]+a[1]-b[0]-b[1]);
        for(let i=0;i+1<hits.length;i+=2){let a=hits[i],b=hits[i+1];
          let A=[a[0],lo,.174],B=[b[0],lo,.174],C=[b[1],hi,.174],D=[a[1],hi,.174];
          tri(A,B,C,up,up,up,3);tri(A,C,D,up,up,up,3);
        }
      }
    }
    letter(P);letter(B);return new Float32Array(data);
  }
  function engraving(){
    const c=document.createElement('canvas'); c.width=c.height=512;
    const g=c.getContext('2d');g.translate(256,256);
    for(let i=0;i<120;i++){
      g.save();g.rotate(i*TAU/120);
      g.fillStyle=i%10===0?'#dbff94':'#85917d';g.fillRect(-.8,-236,1.6,i%10===0?9:3.8);g.restore();
    }
    function arc(str,center,dir){
      const step=.044*dir;
      g.font='bold 8px monospace';g.textAlign='center';g.textBaseline='middle';
      [...str].forEach((v,i)=>{let a=center+(i-(str.length-1)/2)*step;
        g.save();g.rotate(a);g.translate(0,-216);if(dir<0)g.rotate(Math.PI);
        g.fillStyle='#cdd5bf';g.fillText(v,0,0);g.restore();});
    }
    arc('P A C H B A N N   /   W E B   S T U D I O',0,1);
    arc('S O R O C A B A   ·   S P',Math.PI,-1);
    for(const x of [-215,215]){g.fillStyle='#d7ff7a';g.beginPath();g.arc(x,0,2.6,0,TAU);g.fill();}
    return c;
  }
  function mount(root){
    const canvas=root.querySelector('.h3d-canvas'), motion=matchMedia('(prefers-reduced-motion: reduce)');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:false});
    if(!gl)return;
    let program,count,angle,scale,ready=false,rect,frame=0,prev=0,elapsed=0,x=0,y=0,tx=0,ty=0;
    let visible=!('IntersectionObserver' in window);
    function setup(){
      try{
        program=gl.createProgram();
        for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
          const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
          if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
          gl.attachShader(program,sh);gl.deleteShader(sh);
        }
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        const mesh=geometry();count=mesh.length/7;
        gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
        for(const [key,size,off] of [['p',3,0],['n',3,12],['mat',1,24]]){
          const a=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,28,off);
        }
        gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,engraving());
        gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        angle=gl.getUniformLocation(program,'angle');scale=gl.getUniformLocation(program,'scale');
        gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);ready=true;
      }catch(e){ready=false;root.classList.remove('h3d-ready');}
    }
    function stop(){cancelAnimationFrame(frame);frame=0;prev=0;}
    function request(){if(ready&&visible&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);}
    function measure(){
      rect=canvas.getBoundingClientRect();const d=Math.min(devicePixelRatio||1,1.5,840/Math.max(1,rect.width,rect.height));
      const w=Math.max(1,Math.round(rect.width*d)),h=Math.max(1,Math.round(rect.height*d));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      request();
    }
    function draw(now){
      frame=0;if(!ready||!visible||document.hidden)return;
      const dt=prev?Math.min(.065,(now-prev)/1000):0;prev=now;
      const still=motion.matches;
      if(!still){elapsed+=dt;const ease=1-Math.exp(-5*dt);x+=(tx-x)*ease;y+=(ty-y)*ease;}
      const t=still?0:elapsed, w=canvas.width,h=canvas.height,fit=Math.min(w,h)*.86;
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(scale,fit/w,fit/h);
      gl.uniform3f(angle,.13+.075*Math.sin(.41*t)+(still?0:y*.12),
        -.36+.22*Math.sin(.32*t)+(still?0:x*.22),.115+.03*Math.sin(.22*t));
      gl.drawArrays(gl.TRIANGLES,0,count);
      root.classList.add('h3d-ready');if(!still)request();
    }
    const scope=root.closest('.hero')||root.parentElement;
    scope.addEventListener('pointermove',e=>{
      if(!visible||document.hidden||motion.matches||e.pointerType==='touch')return;
      const r=scope.getBoundingClientRect();
      tx=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));
      ty=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1));
    },{passive:true});
    scope.addEventListener('pointerleave',()=>{tx=ty=0;});
    if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{
      visible=e.isIntersecting;if(visible)request();else stop();
    }).observe(root);
    if('ResizeObserver' in window)new ResizeObserver(measure).observe(canvas);
    window.addEventListener('resize',measure,{passive:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else request();});
    const change=()=>{x=y=tx=ty=elapsed=0;stop();request();};
    if(motion.addEventListener)motion.addEventListener('change',change);else motion.addListener(change);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;stop();root.classList.remove('h3d-ready');});
    canvas.addEventListener('webglcontextrestored',()=>{setup();measure();});
    setup();measure();
  }
  const start=()=>document.querySelectorAll('.h3d-stage').forEach(mount);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
