// Pencil / coloured-pencil renderer for three.js scenes.
// Pass 1: flat pigment colours (MeshBasicMaterial) + depth.  Pass 2: view-space normals.
// Composite: wobbly graphite outlines (normal + depth edges), coloured-pencil fill strokes, graphite hatching
// in shadow, paper tooth. Output is transparent where nothing is drawn, so the page's paper shows through.
import * as THREE from "three";
import { OrbitControls } from "../vendor/addons/OrbitControls.js";
import { CSS2DRenderer } from "../vendor/addons/CSS2DRenderer.js";

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform sampler2D tColor, tNormal, tDepth, tGrain;
uniform vec2 res; uniform float time, near, far, raw, px, ink;
uniform vec3 lightDir;
varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float lin(float d){ float z = d*2.0-1.0; return 2.0*near*far/(far+near-z*(far-near)); }
vec3 nrm(vec2 uv){ return texture2D(tNormal, uv).xyz*2.0-1.0; }
float edge(vec2 uv){
  vec2 o = px / res;
  float d0 = texture2D(tDepth, uv).x, l0 = lin(d0); vec3 n0 = nrm(uv);
  float e = 0.0;
  vec2 offs[4]; offs[0]=vec2(o.x,0.0); offs[1]=vec2(-o.x,0.0); offs[2]=vec2(0.0,o.y); offs[3]=vec2(0.0,-o.y);
  for (int i=0;i<4;i++){
    vec2 q = uv + offs[i];
    float d = texture2D(tDepth, q).x, l = lin(d);
    float bg0 = step(0.99999, d0), bg1 = step(0.99999, d);
    e = max(e, abs(bg0-bg1));
    if (bg0 < 0.5 && bg1 < 0.5){
      e = max(e, smoothstep(0.012, 0.03, abs(l-l0)/l0));
      e = max(e, smoothstep(0.18, 0.45, 1.0 - dot(n0, nrm(q))));
    }
  }
  return e;
}
float hatch(vec2 p, float ang, float spacing, float w){
  vec2 d = vec2(cos(ang), sin(ang));
  float s = dot(p, d) / spacing + vnoise(p * 0.05) * 1.2;
  float f = abs(fract(s) - 0.5) * spacing;
  float broken = smoothstep(0.25, 0.55, vnoise(p * vec2(0.09, 0.02) + ang * 13.0));
  return (1.0 - smoothstep(0.0, w, f)) * mix(0.35, 1.0, broken);
}
void main(){
  vec2 fc = gl_FragCoord.xy;
  float t = floor(time * 4.0);
  vec2 wob = (vec2(vnoise(fc/34.0 + t), vnoise(fc/34.0 + t + 9.1)) - 0.5) * 2.4 / res;
  float grain = texture2D(tGrain, fc / 256.0).r;
  float e = edge(vUv + wob);
  float e2 = edge(vUv - wob * 1.6) * 0.45;              // second, fainter stroke: sketchy double line
  float line = clamp(max(e, e2) * (0.55 + 0.6 * grain), 0.0, 1.0) * ink;

  float d = texture2D(tDepth, vUv).x;
  vec3 G = vec3(0.21, 0.20, 0.19);
  if (d > 0.99999){ gl_FragColor = vec4(G * line, line); return; }

  vec3 pig = pow(max(texture2D(tColor, vUv).rgb, 0.0), vec3(1.0/2.2));   // render target is linear; paper is sRGB
  vec3 N = nrm(vUv);
  float diff = clamp(dot(N, normalize(lightDir)), 0.0, 1.0);
  float tone = 0.25 + 0.75 * diff;                         // 1 = lit, 0.25 = core shadow
  float dark = 1.0 - tone;

  float mx = max(pig.r, max(pig.g, pig.b)), mn = min(pig.r, min(pig.g, pig.b));
  float lum = dot(pig, vec3(0.299, 0.587, 0.114));
  float amt = raw > 0.5 ? 1.0 : clamp((mx - mn) * 1.6 + (1.0 - lum) * 0.9, 0.0, 1.0);
  float strokes = hatch(fc + wob * res, 0.62, 3.6, 2.4);
  float fill = amt * (raw > 0.5 ? 0.92 : (0.42 + 0.38 * strokes)) * (0.72 + 0.28 * grain);
  fill = clamp(fill * (raw > 0.5 ? 1.0 : (0.75 + 0.45 * dark)), 0.0, 1.0);
  vec3 pc = raw > 0.5 ? pig * (0.9 + 0.1 * tone) : pig * (0.82 + 0.18 * tone);

  float h = 0.0;
  h = max(h, hatch(fc, 0.785, 6.0, 0.9) * smoothstep(0.30, 0.45, dark));
  h = max(h, hatch(fc, -0.785, 6.0, 0.9) * smoothstep(0.52, 0.66, dark));
  h = max(h, hatch(fc, 0.0, 5.0, 0.8) * smoothstep(0.68, 0.80, dark));
  h *= (raw > 0.5 ? 0.0 : 0.6) * (0.6 + 0.5 * grain) * ink;
  if (raw > 0.5) h = hatch(fc, 0.785, 7.0, 0.8) * smoothstep(0.62, 0.78, dark) * 0.35 * (0.6 + 0.5 * grain);

  float g = clamp(max(line, h), 0.0, 1.0);
  float A = g + fill * (1.0 - g);
  vec3 C = G * g + pc * fill * (1.0 - g);
  gl_FragColor = vec4(C, A);
}`;

export function createSketch(container, opts = {}) {
  const W = () => Math.max(1, container.clientWidth), H = () => Math.max(1, container.clientHeight);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: !!opts.preserve });
  const dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(W(), H());
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer();
  labels.setSize(W(), H()); labels.domElement.className = "label-layer";
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.fov || 34, W() / H(), opts.near || 0.05, opts.far || 60);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;

  const mkRT = (depth) => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    if (depth) { rt.depthTexture = new THREE.DepthTexture(1, 1); rt.depthTexture.type = THREE.UnsignedIntType; }
    return rt;
  };
  const rtColor = mkRT(true), rtNormal = mkRT(false);
  const normalMat = new THREE.MeshNormalMaterial();
  const grain = new THREE.TextureLoader().load("assets/grain.png");
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const quadMat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: false, depthTest: false, depthWrite: false,
    uniforms: {
      tColor: { value: rtColor.texture }, tNormal: { value: rtNormal.texture }, tDepth: { value: rtColor.depthTexture }, tGrain: { value: grain },
      res: { value: new THREE.Vector2() }, time: { value: 0 }, near: { value: camera.near }, far: { value: camera.far },
      raw: { value: opts.raw ? 1 : 0 }, px: { value: (opts.lineWidth || 1.2) * dpr }, ink: { value: 1 },
      lightDir: { value: new THREE.Vector3(-0.45, 0.65, 0.62) }
    }
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), quadMat);
  const quadScene = new THREE.Scene(); quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function resize() {
    const w = W(), h = H();
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h); labels.setSize(w, h);
    rtColor.setSize(w * dpr, h * dpr); rtNormal.setSize(w * dpr, h * dpr);
    quadMat.uniforms.res.value.set(w * dpr, h * dpr);
  }
  resize();
  new ResizeObserver(resize).observe(container);

  let running = false, raf = 0, onFrame = null;
  const clock = new THREE.Clock();
  function render() {
    quadMat.uniforms.near.value = camera.near; quadMat.uniforms.far.value = camera.far;
    renderer.setRenderTarget(rtColor); renderer.clear(); renderer.render(scene, camera);
    const bg = scene.background; scene.overrideMaterial = normalMat;
    renderer.setRenderTarget(rtNormal); renderer.clear(); renderer.render(scene, camera);
    scene.overrideMaterial = null; scene.background = bg;
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(quadScene, quadCam);
    labels.render(scene, camera);
  }
  function loop() {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    quadMat.uniforms.time.value += dt;
    onFrame?.(dt);
    controls.update();
    render();
  }
  return {
    THREE, renderer, scene, camera, controls, render, resize, uniforms: quadMat.uniforms,
    set onFrame(f) { onFrame = f; },
    start() { if (running) return; running = true; clock.getDelta(); loop(); },
    stop() { running = false; cancelAnimationFrame(raf); },
    get running() { return running; }
  };
}
