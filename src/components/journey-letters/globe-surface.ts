// The texture is an equirectangular map. For each point on the visible disc,
// undo the camera tilt and spin to look up its longitude and latitude.
export type Camera = {lon:number; lat:number; zoom:number};
export const radians = Math.PI / 180;
export const home:Camera = {lon:34, lat:17, zoom:1};
export function project(camera:Camera, lon:number, lat:number) {
  const phi=lat*radians, theta=(lon-camera.lon)*radians, tilt=camera.lat*radians;
  const north=Math.sin(phi), forward=Math.cos(phi)*Math.cos(theta);
  return {
    x:Math.cos(phi)*Math.sin(theta)*camera.zoom,
    y:(Math.sin(tilt)*forward-Math.cos(tilt)*north)*camera.zoom,
    z:Math.cos(tilt)*forward+Math.sin(tilt)*north
  };
}

const vertex = `
attribute vec2 corner;
varying vec2 pos;
void main(){ pos=corner; gl_Position=vec4(corner,0.,1.); }`;
const fragment = `
precision highp float;
varying vec2 pos;
uniform sampler2D atlas;
uniform vec3 camera;
void main(){
  vec2 p=pos/camera.z;
  float z=sqrt(max(0.,1.-dot(p,p)));
  float s=sin(camera.y), c=cos(camera.y);
  vec2 uv=vec2(.5+(atan(p.x,z*c-p.y*s)+camera.x)/6.2831853,
               .5-asin(clamp(p.y*c+z*s,-1.,1.))/3.14159265);
  vec3 paint=texture2D(atlas,uv).rgb;
  float sun=dot(vec3(p,z),vec3(-.43,.54,.69));
  float shade=smoothstep(-.52,.72,sun);
  vec3 color=paint*mix(vec3(.19,.39,.52),vec3(1.08,1.04,.98),shade);
  color+=vec3(.24,.17,.063)*max(0.,sun)*pow(1.-z,2.);
  gl_FragColor=vec4(color,1.);
}`;

// Keep a functional globe for browsers without hardware acceleration.
// Cache the expensive inverse projection until tilt, size or zoom changes.
function software(canvas:HTMLCanvasElement, image:HTMLImageElement) {
  const ctx=canvas.getContext('2d')!;
  const flat=document.createElement('canvas');
  flat.width=2048;flat.height=1024;
  const source=flat.getContext('2d')!;
  source.drawImage(image,0,0,2048,1024);
  const pixels=new Uint32Array(source.getImageData(0,0,2048,1024).data.buffer);
  let lat=NaN,zoom=0,frame:ImageData, indices:Int32Array,output:Uint32Array;
  return {
    draw(camera:Camera,size:number) {
      const n=Math.min(size,600);
      if(!frame||frame.width!==n||lat!==camera.lat||zoom!==camera.zoom) {
        if(canvas.width!==n)canvas.width=canvas.height=n;
        frame=ctx.createImageData(n,n);
        output=new Uint32Array(frame.data.buffer);
        indices=new Int32Array(n*n);
        lat=camera.lat;zoom=camera.zoom;
        const s=Math.sin(lat*radians),c=Math.cos(lat*radians);
        for(let i=0;i<n*n;i++){
          const x=(2*(i%n+.5)/n-1)/zoom, y=(1-2*(Math.floor(i/n)+.5)/n)/zoom;
          const z=Math.sqrt(Math.max(0,1-x*x-y*y));
          const u=1024+Math.atan2(x,z*c-y*s)*1024/Math.PI;
          const v=512-Math.asin(Math.max(-1,Math.min(1,y*c+z*s)))*1024/Math.PI;
          indices[i]=(Math.min(1023,v|0)<<11)|(u&2047);
        }
      }
      const shift=Math.round(camera.lon*2048/360);
      for(let i=0;i<indices.length;i++){
        const k=indices[i];
        output[i]=pixels[(k&~2047)|((k+shift)&2047)];
      }
      ctx.putImageData(frame,0,0);
    },
    dispose(){}
  };
}

export function createSurface(canvas:HTMLCanvasElement, image:HTMLImageElement) {
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false});
  if(!gl)return software(canvas,image);
  const program=gl.createProgram()!;
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Globe shader unavailable');
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const corner=gl.getAttribLocation(program,'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  let source:HTMLCanvasElement|HTMLImageElement=image;
  if(gl.getParameter(gl.MAX_TEXTURE_SIZE)<image.width){
    source=document.createElement('canvas');
    source.width=2048;source.height=1024;
    source.getContext('2d')!.drawImage(image,0,0,2048,1024);
  }
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source);
  gl.generateMipmap(gl.TEXTURE_2D);
  const cameraUniform=gl.getUniformLocation(program,'camera');
  return {
    draw(camera:Camera,size:number){
      if(canvas.width!==size)canvas.width=canvas.height=size;
      gl.viewport(0,0,size,size);
      gl.uniform3f(cameraUniform,(camera.lon%360)*radians,camera.lat*radians,camera.zoom);
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    dispose(){gl.deleteBuffer(buffer);gl.deleteTexture(texture);gl.deleteProgram(program);}
  };
}
