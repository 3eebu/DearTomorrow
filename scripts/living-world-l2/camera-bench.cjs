// Compare camera movement only. All modes start with the same furnished room.
// A composed texture must be rebuilt after room edits; this probe keeps those costs separate.
const fs=require('node:fs/promises');
const {chromium,webkit}=require(process.env.ROOM_PLAYWRIGHT||'playwright');
const url='http://127.0.0.1:3174/lab/living-world/reconstruction';
async function compare(engine) {
  const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:process.env.ROOM_BROWSER}:{})});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
    await page.goto(url,{waitUntil:'networkidle'});
    return await page.evaluate(async()=>{
      const camera=document.querySelector('[data-room-camera]'),svg=camera.querySelector('svg');
      const clone=svg.cloneNode(true),start=performance.now();
      const inline=new Map();
      for(const img of clone.querySelectorAll('image')){
        const href=img.getAttribute('href');
        if(!inline.has(href))inline.set(href,fetch(href).then(r=>r.blob()).then(blob=>new Promise(resolve=>{
          const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);
        })));
      }
      await Promise.all([...clone.querySelectorAll('image')].map(async img=>img.setAttribute('href',await inline.get(img.getAttribute('href')))));
      const bitmap=new Image();
      const objectURL=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));
      bitmap.src=objectURL;await bitmap.decode();
      const surface=document.createElement('canvas');surface.width=1670;surface.height=941;
      surface.getContext('2d').drawImage(bitmap,0,0);URL.revokeObjectURL(objectURL);
      const cacheMs=Math.round(performance.now()-start);
      const output=document.createElement('canvas');output.width=390;output.height=844;
      const gpu=output.cloneNode(false);
      const ctx=output.getContext('2d'),gl=gpu.getContext('webgl',{alpha:false,antialias:false});
      let gpuReady=false;
      if(gl){
        const program=gl.createProgram();
        for(const [type,source] of [[gl.VERTEX_SHADER,'attribute vec2 p;uniform vec4 box;varying vec2 uv;void main(){uv=p;vec2 q=p*box.zw+box.xy;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}'],
          [gl.FRAGMENT_SHADER,'precision mediump float;varying vec2 uv;uniform sampler2D scene;void main(){gl_FragColor=texture2D(scene,uv);}']]){
          const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
        }
        gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Camera shader did not link');
        gl.useProgram(program);const attrib=gl.getAttribLocation(program,'p');
        gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);
        gl.enableVertexAttribArray(attrib);gl.vertexAttribPointer(attrib,2,gl.FLOAT,false,0,0);
        gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR);
        for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
        gpuReady=gl.getError()===gl.NO_ERROR;
        if(gpuReady)gpu.boxLocation=gl.getUniformLocation(program,'box');
      }
      camera.style.transition='none';
      async function sample(kind){
        if(kind==='webgl'&&!gpuReady)return {available:false};
        if(kind!=='svg'){camera.hidden=true;Object.assign((kind==='2d'?output:gpu).style,{position:'fixed',inset:0,zIndex:900});document.body.append(kind==='2d'?output:gpu);}
        const intervals=[];let last=0;
        for(let i=0;i<100;i++){
          const t=await new Promise(requestAnimationFrame);
          if(i>=11)intervals.push(t-last);last=t;
          const phase=(1-Math.cos(i*Math.PI/50))/2;
          const s=.9+.8*phase,x=-500-1200*phase,y=-10-290*phase;
          if(kind==='svg')camera.style.transform='translate('+x+'px,'+y+'px) scale('+s+')';
          else if(kind==='2d'){ctx.setTransform(s,0,0,s,x,y);ctx.drawImage(surface,0,0);}
          else {gl.uniform4f(gpu.boxLocation,x/390,y/844,1670*s/390,941*s/844);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
        }
        output.remove();gpu.remove();camera.hidden=false;
        intervals.sort((a,b)=>a-b);
        return {frames:intervals.length,median:+intervals[Math.floor(intervals.length*.5)].toFixed(1),p95:+intervals[Math.floor(intervals.length*.95)].toFixed(1)};
      }
      return {viewport:[390,844],cachePreparationMs:cacheMs,svg:await sample('svg'),canvas2D:await sample('2d'),webGL:await sample('webgl')};
    });
  }finally{await browser.close();}
}
(async()=>{const results={};for(const [id,e] of [['chromium',chromium],['webkit',webkit]])results[id]=await compare(e);
  await fs.writeFile('docs/living-world/l2/evidence/camera-comparison.json',JSON.stringify(results,null,2)+'\n');console.log(results);
})().catch(e=>{console.error(e);process.exitCode=1});
