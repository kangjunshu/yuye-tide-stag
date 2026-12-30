import { passage } from './passage';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildCeladonStag, type StagRig } from './stagModel';
import { buildLatticeField, type LatticeField } from './latticeField';
import { buildQiStreams, type QiStreams } from './qiStreams';
import { buildFrostGround, type FrostGround } from './frostGround';
import { buildTideMirror, type TideMirror } from './tideMirror';
import { buildMotesField, type MotesField } from './motesField';
import { buildChapterProps, type ChapterProps } from './chapterProps';

export interface ActDef {
  id: number;
  code: string;
  label: string;
  phase: number;
}

export const ACTS: ActDef[] = [
  { id: 0, code: '01', label: '霜窑', phase: 2.2 },
  { id: 1, code: '02', label: '惊梅', phase: 6.2 },
  { id: 2, code: '03', label: '星窗', phase: 12.2 },
  { id: 3, code: '04', label: '花径', phase: 17.8 },
  { id: 4, code: '05', label: '渡灯', phase: 22.0 },
  { id: 5, code: '06', label: '听雨', phase: 22.5 },
  { id: 6, code: '07', label: '寻桥', phase: 22.6 },
  { id: 7, code: '08', label: '归帆', phase: 22.7 },
  { id: 8, code: '09', label: '鹤汀', phase: 22.85 },
  { id: 9, code: '10', label: '极光', phase: 23.0 },
  { id: 10, code: '11', label: '观潮', phase: 25.4 },
];

interface ChapterVisualTarget {
  phase: number;
  night: number;
  aurora: number;
  bloom: number;
  mirrorReveal: number;
  lanternGlow: number;
  blossom: number;
  frost: number;
  climax: number;
  sit: number;
  stagXDesktop: number;
  stagXMobile: number;
  stagZ: number;
  stagYaw: number;
  camPos: [number, number, number];
  camTarget: [number, number, number];
  camPosMobile: [number, number, number];
  camTargetMobile: [number, number, number];
}

const CHAPTER_TARGETS: ChapterVisualTarget[] = [
  // 0: 霜窑 — bright Song winter shore, hanging celadon wind chime & kneeling stag
  {
    phase: 2.2,
    night: 0.0,
    aurora: 0.0,
    bloom: 0.0,
    mirrorReveal: 0.0,
    lanternGlow: 0.0,
    blossom: 0.68,
    frost: 1.0,
    climax: 0.0,
    sit: 1.0,
    stagXDesktop: 2.05,
    stagXMobile: 0.62,
    stagZ: 1.3,
    stagYaw: -1.16,
    camPos: [-0.45, 0.16, 9.0],
    camTarget: [-0.08, -0.25, 0.2],
    camPosMobile: [-0.1, 0.18, 10.6],
    camTargetMobile: [-0.05, -0.35, 0.25],
  },
  // 1: 惊梅 — twilight dusk, overhanging plum/sakura bough & blooming rising stag (NO aurora lines yet!)
  {
    phase: 6.2,
    night: 0.58,
    aurora: 0.0,
    bloom: 0.12,
    mirrorReveal: 0.35,
    lanternGlow: 0.0,
    blossom: 0.96,
    frost: 0.35,
    climax: 0.0,
    sit: 0.0,
    stagXDesktop: 1.85,
    stagXMobile: 0.6,
    stagZ: 1.2,
    stagYaw: -1.24,
    camPos: [-0.3, 0.18, 9.2],
    camTarget: [-0.12, -0.1, 0.1],
    camPosMobile: [0.0, 0.22, 11.0],
    camTargetMobile: [0.0, -0.25, 0.15],
  },
  // 2: 星窗 — centered gilded Moon Gate over clearly visible shimmering river (NO aurora lines yet!)
  {
    phase: 12.2,
    night: 1.0,
    aurora: 0.0,
    bloom: 0.18,
    mirrorReveal: 0.78,
    lanternGlow: 0.15,
    blossom: 1.0,
    frost: 0.0,
    climax: 0.0,
    sit: 0.0,
    stagXDesktop: 1.85,
    stagXMobile: 0.65,
    stagZ: 1.22,
    stagYaw: -1.24,
    camPos: [-0.12, 0.28, 9.6],
    camTarget: [-0.12, 0.0, -0.4],
    camPosMobile: [0.0, 0.3, 11.4],
    camTargetMobile: [0.0, -0.2, -0.4],
  },
  // 3: 花径 — frost completely melted, wet slate stepping-stone blossom path (NO aurora lines yet!)
  {
    phase: 17.8,
    night: 1.0,
    aurora: 0.0,
    bloom: 0.16,
    mirrorReveal: 0.95,
    lanternGlow: 0.2,
    blossom: 1.02,
    frost: 0.0,
    climax: 0.0,
    sit: 0.0,
    stagXDesktop: 0.95,
    stagXMobile: 0.4,
    stagZ: 1.26,
    stagYaw: -1.3,
    camPos: [0.2, 0.62, 9.2],
    camTarget: [-0.2, -0.78, 0.45],
    camPosMobile: [0.05, 0.68, 11.0],
    camTargetMobile: [0.0, -0.82, 0.4],
  },
  // 4: 渡灯 — pure serene shimmering moonlit river carrying 14 lotus lanterns (NO aurora lines yet!)
  {
    phase: 22.0,
    night: 1.0,
    aurora: 0.0,
    bloom: 0.18,
    mirrorReveal: 1.0,
    lanternGlow: 1.0,
    blossom: 1.02,
    frost: 0.0,
    climax: 0.0,
    sit: 0.0,
    stagXDesktop: 1.25,
    stagXMobile: 0.48,
    stagZ: 1.28,
    stagYaw: -1.32,
    camPos: [0.18, 0.72, 9.3],
    camTarget: [-0.15, -0.95, 0.15],
    camPosMobile: [0.0, 0.85, 11.4],
    camTargetMobile: [0.0, -0.95, 0.25],
  },
  ...([
    [1.74, .55, 1.56,-1.11,  -1.4,.48,8.25,  -.41,-.4,0],
    [-1.78,-.59,1.23,1.42,   2.4,-.38,9.45, .17,-.53,0],
    [2.48,.74,1.51,-1.32,   -2.28,.63,9.92,-.05,-.43,0],
    [-1.74,-.65,1.44,1.12,   .84,-.95,9.14,.15,-.14,0]
  ] as number[][]).map(([stagXDesktop,stagXMobile,stagZ,stagYaw,x,y,z,tx,ty,tz],i):ChapterVisualTarget=>({
    phase:ACTS[5+i].phase, night:[.77,.98,.68,1][i],aurora:0,bloom:[.14,.24,.18,.2][i],
    mirrorReveal:1,lanternGlow:[.33,.6,.94,.25][i],blossom:1,frost:0,climax:0,sit:0,
    stagXDesktop,stagXMobile,stagZ,stagYaw,camPos:[x,y,z],camTarget:[tx,ty,tz],
    camPosMobile:[x*.32,y+.63,11.75],camTargetMobile:[0,-.52,0]
  })),
  // 5: 极光 — dramatic low-angle aurora ribbons & celestial gold rings over shimmering river
  {
    phase: 23.0,
    night: 1.0,
    aurora: 1.0,
    bloom: 0.28,
    mirrorReveal: 0.85,
    lanternGlow: 0.15,
    blossom: 1.05,
    frost: 0.0,
    climax: 0.0,
    sit: 0.0,
    stagXDesktop: 1.7,
    stagXMobile: 0.58,
    stagZ: 1.26,
    stagYaw: -1.18,
    camPos: [-0.82, -0.45, 8.85],
    camTarget: [0.22, 0.36, -0.4],
    camPosMobile: [-0.22, -0.35, 10.9],
    camTargetMobile: [0.06, 0.4, -0.4],
  },
  // 6: 观潮 — iconic hero calligraphy poster over river reflection & wet stone bank
  {
    phase: 25.4,
    night: 1.0,
    aurora: 0.92,
    bloom: 0.25,
    mirrorReveal: 0.82,
    lanternGlow: 0.15,
    blossom: 1.05,
    frost: 0.0,
    climax: 1.0,
    sit: 0.0,
    stagXDesktop: 2.32,
    stagXMobile: 0.68,
    stagZ: 1.28,
    stagYaw: -1.12,
    camPos: [-0.35, 0.32, 9.6],
    camTarget: [0.0, 0.12, 0.0],
    camPosMobile: [0.0, 0.3, 12.1],
    camTargetMobile: [0.0, 0.05, 0.0],
  },
];

const WHISPERS = [
  '莲灯浮水，鹿影循光而来。',
  '踏石无声，水面只荡开一圈细纹。',
  '金角上的梅樱，遇风又落了一瓣。',
  '灯影随波，瓷鹿轻轻停住。',
];

function createSkyShaderDome() {
  const uniforms = { uNight: { value: 0.0 },uActs:{value:new THREE.Vector4()},uAspect:{value:1},uT:{value:0} };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.9999, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uNight,uAspect,uT;
      uniform vec4 uActs;
      float hash(float a){return fract(sin(a*65.77)*2819.02);}
      float ridge(float x){float u=fract(x);return mix(hash(floor(x)),hash(floor(x)+1.),u*u*(3.-2.*u));}
      float hill(float x){return ridge(x)*.54+ridge(x*2.7)*.25+ridge(x*6.)*.13+ridge(x*14.)*.055+ridge(x*45.)*.025;}

      varying vec2 vUv;
      void main() {
        vec3 dBot = vec3(0.87, 0.93, 0.95);
        vec3 dMid = vec3(0.36, 0.58, 0.72);
        vec3 dTop = vec3(0.08, 0.21, 0.35);
        vec3 dayCol = vUv.y < 0.42
          ? mix(dBot, dMid, smoothstep(0.0, 0.42, vUv.y))
          : mix(dMid, dTop, smoothstep(0.42, 1.0, vUv.y));

        vec3 nBot = vec3(0.024, 0.058, 0.112);
        vec3 nTop = vec3(0.009, 0.020, 0.044);
        vec3 nightCol = mix(nBot, nTop, smoothstep(0.0, 0.85, vUv.y));
        vec3 sky=mix(dayCol,nightCol,uNight);
        float w=dot(uActs,vec4(1.));
        vec2 p=vec2((vUv.x-.5)*uAspect,vUv.y);
        float x=p.x,y=p.y;
        float amber=uActs.z;
        vec3 horizon=mix(vec3(.22,.41,.51),vec3(1.,.53,.23),amber);
        vec3 zenith=mix(vec3(.012,.038,.087),vec3(.13,.18,.27),amber);
        vec3 air=mix(horizon,zenith,smoothstep(.28,1.,y));
        float drift=uT*.009;
        air+=.034*hill(8.*y+hill(x*2.+drift)*1.8);
        vec2 moon=vec2((uActs.w*.32-uActs.z*.31+uActs.y*.24)*min(uAspect,1.),.665+uActs.y*.034);
        float r=length(p-moon),size=.055+.09*uActs.w+.032*amber;
        float moonPower=1.-uActs.x;
        vec3 warm=mix(vec3(.85,.96,1.),vec3(1.,.72,.39),amber);
        air+=warm*moonPower*(.35*exp(-r*6.)+.16*exp(-abs(r-size)*44.));
        air=mix(air,warm*(1.24-.14*hill(y*44.+hill(x*17.))),moonPower*(1.-smoothstep(size-.002,size+.002,r)));
        for(int i=0;i<4;i++){
          float k=float(i);
          float top=.336-.056*k+(.31-.04*k)*hill(x*(2.5+k)+k*19.+drift*k+uActs.y*.22);
          float mask=1.-smoothstep(top-.002,top+.002,y);
          vec3 rock=mix(horizon,vec3(.006,.036,.06),.54+k*.14);
          air=mix(air,rock+.054*exp(-abs(y-top)*16.),mask*.86);
        }
        sky=mix(sky,air,w);
        gl_FragColor=vec4(sky,1.);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, uniforms };
}

export interface StageStats {
  petalsShaken: number;
  lanternsPlaced: number;
  chimesRung: number;
}

export class TideStage {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private stag: StagRig;
  private lattice: LatticeField;
  private qiStreams: QiStreams;
  private frostGround: FrostGround;
  private mirror: TideMirror;
  private motes: MotesField;
  private props: ChapterProps;
  private skyUniforms: ReturnType<typeof createSkyShaderDome>['uniforms'];
  private passage=passage();
  private lanternLight: THREE.PointLight;

  private raycaster = new THREE.Raycaster();
  private waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 2.72);
  private hitPt = new THREE.Vector3();
  private pointerNDC = new THREE.Vector2(0, 0);
  private pointerWorld = new THREE.Vector2(99, 99);
  private smoothPointerWorld = new THREE.Vector2(99, 99);
  private prevPointerWorld = new THREE.Vector2(99, 99);
  private smoothPointerVel = new THREE.Vector2(0, 0);
  private tmpVelVec = new THREE.Vector2(0, 0);
  private desiredCamPos = new THREE.Vector3();
  private desiredCamTarget = new THREE.Vector3();
  private smoothCamPos = new THREE.Vector3(-0.45, 0.16, 9.0);
  private smoothCamTarget = new THREE.Vector3(-0.08, -0.25, 0.2);

  private rafId: number | null = null;
  private lastPerf = performance.now();
  private clock = 0;
  private chapterIdx = 0;
  private playing = true;
  private orbitEnabled = false;
  private tabHidden = false;
  private manualShakeAt = -999;
  private manualJumpAt = -999;
  private disposed = false;

  // Lightweight FPS tracker exposed read-only for verification
  private fpsSamples = 0;
  private fpsAcc = 0;
  private currentFps = 60;

  // Smooth damped chapter visual states
  private sit = 1;
  private transitionAge = 1;
  private smoothPhase = 2.2;
  private smoothNight = 0.0;
  private smoothAurora = 0.0;
  private smoothBloom = 0.0;
  private smoothMirror = 0.0;
  private smoothLanternGlow = 0.0;
  private smoothBlossom = 0.68;
  private smoothFrost = 1.0;
  private smoothClimax = 0.0;
  private propWeights = ACTS.map(a=>Number(a.id===0));

  // Live walking & lantern state
  private stagPos = new THREE.Vector2(2.05, 1.3);
  private stagYaw = -1.16;
  private walkPhase = 0;
  private lastStepSign = 1;
  private lastHoofRippleAt = -10;
  private guideActive = false;
  private guideTarget = new THREE.Vector2(0, 1.26);
  private guideStayTimer = 0;
  private customWalkOverride: { x: number; z: number; until: number } | null = null;
  private whisperIdx = 0;
  private stats: StageStats = { petalsShaken: 0, lanternsPlaced: 0, chimesRung: 0 };

  private onFrame?: (clock: number, climaxAlpha: number) => void;
  private onStagClick?: () => void;
  private onWhisper?: (text: string) => void;
  private onStatsChange?: (stats: StageStats) => void;
  private onInteract?: (chapterIdx: number) => void;

  constructor(
    container: HTMLElement,
    callbacks: {
      onFrame?: (clock: number, climaxAlpha: number) => void;
      onStagClick?: () => void;
      onWhisper?: (text: string) => void;
      onStatsChange?: (stats: StageStats) => void;
      onInteract?: (chapterIdx: number) => void;
    } = {}
  ) {
    this.container = container;
    this.onFrame = callbacks.onFrame;
    this.onStagClick = callbacks.onStagClick;
    this.onWhisper = callbacks.onWhisper;
    this.onStatsChange = callbacks.onStatsChange;
    this.onInteract = callbacks.onInteract;

    this.scene = new THREE.Scene();
    const sky = createSkyShaderDome();
    this.skyUniforms = sky.uniforms;
    this.scene.add(sky.mesh,this.passage.root);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 80);
    this.camera.position.copy(this.smoothCamPos);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.045;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.34;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xf0f7fc, 0x2c485c, 0.8));
    const key = new THREE.DirectionalLight(0xfff7ec, 1.12);
    key.position.set(-4.2, 6.0, 6.8);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x9ce2f0, 0.94);
    rim.position.set(4.5, 4.0, -3.8);
    this.scene.add(rim);

    const bounce = new THREE.PointLight(0x6fd9d2, 0.65, 12);
    bounce.position.set(0.2, -1.8, 3.2);
    this.scene.add(bounce);

    this.lanternLight = new THREE.PointLight(0xffb866, 0.35, 12);
    this.lanternLight.position.set(-1.2, -1.2, 1.2);
    this.scene.add(this.lanternLight);

    this.lattice = buildLatticeField();
    this.scene.add(this.lattice.root);

    this.qiStreams = buildQiStreams();
    this.scene.add(this.qiStreams.root);

    this.motes = buildMotesField();
    this.scene.add(this.motes.points);

    this.frostGround = buildFrostGround();
    this.scene.add(this.frostGround.root);

    this.mirror = buildTideMirror();
    this.scene.add(this.mirror.group);

    this.props = buildChapterProps();
    this.scene.add(this.props.root);

    this.stag = buildCeladonStag();
    this.updateStagScale(w / h);
    const t0 = CHAPTER_TARGETS[0];
    const isNarrow = w / h < 0.85;
    this.stagPos.set(isNarrow ? t0.stagXMobile : t0.stagXDesktop, t0.stagZ);
    this.stag.root.position.set(this.stagPos.x, -2.72, this.stagPos.y);
    this.stag.root.rotation.y = t0.stagYaw;
    this.scene.add(this.stag.root);
    this.scene.children.forEach(o=>{if(o instanceof THREE.Light)o.layers.enable(3)});
    for(const group of [this.stag.root,this.passage.root,this.mirror.group]){
      group.traverse(o=>{if(o instanceof THREE.Mesh && !(o.material instanceof THREE.ShaderMaterial))o.layers.enable(3)});
    }

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 13.8;
    this.controls.target.copy(this.smoothCamTarget);
    this.controls.enabled = false;
    this.controls.update();

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Balanced 0.75× resolution bloom: crisp stamen/aurora highlights while saving ~44% bloom fillrate
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w * 0.75)), Math.max(1, Math.floor(h * 0.75))),
      0.0,
      0.28,
      0.94
    );
    this.bloomPass.enabled = false;
    this.composer.addPass(this.bloomPass);
    // addPass resets the bloom buffers to full DPR. Match the resize path at startup.
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.75)), Math.max(1, Math.floor(h * 0.75)));
    this.composer.addPass(new OutputPass());

    this.renderer.domElement.addEventListener('pointerdown', this.startTap);
    this.renderer.domElement.addEventListener('pointerup', this.finishTap);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibility);

    (window as unknown as Record<string, unknown>).__YUYE_STAGE__ = {
      getChapter: () => this.chapterIdx,
      getSculpt:()=>this.stag.root.userData.sculpt,
      getFps: () => Math.round(this.currentFps),
      getStats: () => ({ ...this.stats }),
    };

    // Pre-compile WebGL shaders once to eliminate first-transition frame hitches
    this.renderer.compile(this.scene, this.camera);

    this.applyScene(0.016);
    this.loop();
  }

  private handleVisibility = () => {
    this.tabHidden = document.hidden;
    if (!this.tabHidden) {
      this.lastPerf = performance.now();
    }
  };

  private updateStagScale(aspect: number): void {
    this.stag.root.scale.setScalar(aspect < 0.85 ? 0.64 : 1.0);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(Math.max(1, Math.floor(w * 0.75)), Math.max(1, Math.floor(h * 0.75)));
    this.updateStagScale(w / h);
  };

  private handlePointerMove = (e: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerNDC.set(nx, ny);
    const halfH = Math.tan((this.camera.fov * Math.PI) / 360) * 11.6;
    const halfW = halfH * this.camera.aspect;
    this.pointerWorld.set(nx * halfW, ny * halfH);
  };

  private tapOrigin?:PointerEvent;
  private startTap=(e:PointerEvent)=>{this.tapOrigin=e.isPrimary?e:undefined};
  private finishTap = (e: PointerEvent) => {
    const from=this.tapOrigin;
    this.tapOrigin=undefined;
    if(!from||from.pointerId!==e.pointerId||Math.hypot(e.clientX-from.clientX,e.clientY-from.clientY)>12)return;
    if (this.orbitEnabled) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerNDC.set(nx, ny);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    if(this.chapterIdx>=5 && this.chapterIdx<=8){
      this.passage.signal(this.chapterIdx-5);
      this.mirror.emitRipple(this.stagPos.x,this.stagPos.y,.62,0xffdda6);
      this.onInteract?.(this.chapterIdx);
      if(!this.raycaster.intersectObject(this.stag.root,true).length)return;
    }
    // 1. Click celadon stag -> joyful hop + lush sakura crown petal fall
    if (this.raycaster.intersectObject(this.stag.root, true).length > 0) {
      this.triggerShake(1.2);
      this.onStagClick?.();
      this.onInteract?.(this.chapterIdx);
      this.onWhisper?.('金角微颤，梅樱落了满肩。');
      return;
    }

    // 2. Click hanging wind chime in Ch 0
    if (this.chapterIdx === 0 && this.raycaster.intersectObject(this.props.windChimeGroup, true).length > 0) {
      this.props.ringChime();
      this.stag.showerPetals(0.9);
      this.stats = {
        ...this.stats,
        chimesRung: this.stats.chimesRung + 1,
        petalsShaken: this.stats.petalsShaken + 16,
      };
      this.onStatsChange?.(this.stats);
      this.onStagClick?.();
      this.onInteract?.(0);
      this.onWhisper?.('风过听铃，冬樱拂落肩头。');
      return;
    }

    // 3. Click overhanging plum/sakura bough in Ch 1 or Ch 3
    if (
      (this.chapterIdx === 1 || this.chapterIdx === 3) &&
      this.raycaster.intersectObject(this.props.boughGroup, true).length > 0
    ) {
      this.props.shakeBough(1.2);
      this.stag.showerPetals(0.8);
      this.stats = { ...this.stats, petalsShaken: this.stats.petalsShaken + 22 };
      this.onStatsChange?.(this.stats);
      this.onStagClick?.();
      this.onInteract?.(this.chapterIdx);
      this.onWhisper?.('斜枝微晃，梅樱随风落满青石。');
      return;
    }

    // 4. Click Gilded Moon Gate in Ch 2
    if (this.chapterIdx === 2 && this.raycaster.intersectObject(this.props.moonGateGroup, true).length > 0) {
      this.props.pulseGate();
      this.customWalkOverride = { x: -0.25, z: -0.1, until: this.clock + 4.8 };
      this.stag.showerPetals(0.85);
      this.onStagClick?.();
      this.onInteract?.(2);
      this.onWhisper?.('月门生光，鹿影踏向星窗。');
      return;
    }

    // 5. Click river / stepping stones in Ch 2..6 -> lotus lantern (Ch 4) or summon stag along stone bank
    if (ny < 0.08 && this.chapterIdx >= 2) {
      const hitWater = this.raycaster.ray.intersectPlane(this.waterPlane, this.hitPt);
      if (hitWater) {
        const cx = Math.max(-4.2, Math.min(3.6, this.hitPt.x));
        const cz = Math.max(-0.4, Math.min(1.9, this.hitPt.z));
        this.summonTo(cx, cz);
      } else {
        this.summonTo(Math.max(-3.8, Math.min(3.4, nx * 4.0)), 1.26);
      }
    }
  };

  public summonTo(x: number, z: number): void {
    this.guideActive = true;
    // Keep stag grounded along stepping stone arc in Ch 3
    const stagGoalZ = this.chapterIdx === 3 ? 1.26 : Math.max(0.45, Math.min(1.85, z));
    this.guideTarget.set(x, stagGoalZ);
    this.guideStayTimer = 4.6;
    if (this.chapterIdx === 4) {
      this.mirror.addUserLantern(x, Math.min(1.5, z));
      this.stats = { ...this.stats, lanternsPlaced: this.stats.lanternsPlaced + 1 };
      this.onStatsChange?.(this.stats);
    } else {
      this.mirror.setLantern(x, z, true);
    }
    this.onInteract?.(this.chapterIdx);
    this.onWhisper?.(WHISPERS[this.whisperIdx % WHISPERS.length]);
    this.whisperIdx++;
  }

  public triggerShake(intensity = 1.0): void {
    const nowSec = performance.now() / 1000;
    this.manualShakeAt = nowSec;
    this.manualJumpAt = nowSec;
    this.stag.showerPetals(intensity);
    if (this.chapterIdx === 1 || this.chapterIdx === 3) {
      this.props.shakeBough(intensity);
    }
    this.stats = { ...this.stats, petalsShaken: this.stats.petalsShaken + Math.round(18 * intensity) };
    this.onStatsChange?.(this.stats);
    if (this.clock - this.lastHoofRippleAt >= 0.8 && this.smoothMirror > 0.2) {
      this.lastHoofRippleAt = this.clock;
      this.mirror.emitRipple(this.stagPos.x, this.stagPos.y, 0.5, 0xffe2a6);
    }
  }

  public setChapter(idx: number, instant = false): void {
    const nextIdx = Math.max(0, Math.min(CHAPTER_TARGETS.length - 1, idx));
    const prevIdx = this.chapterIdx;
    if (prevIdx !== nextIdx) this.transitionAge = 0;
    this.chapterIdx = nextIdx;
    this.guideActive = false;
    this.customWalkOverride = null;
    this.mirror.setLantern(0, 0, false);

    if (prevIdx === 4 && nextIdx !== 4) {
      this.mirror.clearUserLanterns();
    }

    if (nextIdx === 1 && prevIdx === 0) {
      this.stag.showerPetals(0.75);
      this.props.shakeBough(0.8);
    }

    if (instant) {
      const target = CHAPTER_TARGETS[nextIdx];
      const isNarrow = this.camera.aspect < 0.85;
      this.transitionAge = 2;
      this.sit = target.sit;
      this.smoothPhase = target.phase;
      this.smoothNight = target.night;
      this.smoothAurora = target.aurora;
      this.smoothBloom = target.bloom;
      this.smoothMirror = target.mirrorReveal;
      this.smoothLanternGlow = target.lanternGlow;
      this.smoothBlossom = target.blossom;
      this.smoothFrost = target.frost;
      this.smoothClimax = target.climax;
      this.propWeights = CHAPTER_TARGETS.map((_, i) => (i === nextIdx ? 1 : 0));
      this.stagPos.set(isNarrow ? target.stagXMobile : target.stagXDesktop, target.stagZ);
      this.stagYaw = target.stagYaw;
      this.smoothCamPos.set(...(isNarrow ? target.camPosMobile : target.camPos));
      this.smoothCamTarget.set(...(isNarrow ? target.camTargetMobile : target.camTarget));
      this.camera.position.copy(this.smoothCamPos);
      this.controls.target.copy(this.smoothCamTarget);
      this.applyScene(0.016);
    }
  }

  public setPlaying(next: boolean): void {
    this.playing = next;
    this.lastPerf = performance.now();
  }

  public setOrbitEnabled(enabled: boolean): void {
    this.orbitEnabled = enabled;
    this.controls.enabled = enabled;
    if (enabled) {
      this.controls.target.set(this.stagPos.x, -1.35, this.stagPos.y);
    } else {
      this.smoothCamPos.copy(this.camera.position);
      this.smoothCamTarget.copy(this.controls.target);
      this.transitionAge = 0;
    }
  }

  public getStats(): StageStats {
    return this.stats;
  }

  private applyScene(dt: number): void {
    const tgt = CHAPTER_TARGETS[this.chapterIdx];
    const isNarrow = this.camera.aspect < 0.85;
    const damp = -Math.expm1(-dt * 1.95);
    const propDamp = -Math.expm1(-dt * 2.45);

    this.smoothPhase += (tgt.phase - this.smoothPhase) * -Math.expm1(-dt * 1.58);
    this.smoothNight += (tgt.night - this.smoothNight) * damp;
    this.smoothAurora += (tgt.aurora - this.smoothAurora) * damp;
    this.smoothBloom += (tgt.bloom - this.smoothBloom) * damp;
    this.smoothMirror += (tgt.mirrorReveal - this.smoothMirror) * damp;
    this.smoothLanternGlow += (tgt.lanternGlow - this.smoothLanternGlow) * damp;
    this.smoothBlossom += (tgt.blossom - this.smoothBlossom) * damp;
    this.smoothFrost += (tgt.frost - this.smoothFrost) * damp;
    this.smoothClimax += (tgt.climax - this.smoothClimax) * -Math.expm1(-dt * 2.14);

    for (let i = 0; i < CHAPTER_TARGETS.length; i++) {
      const goal = i === this.chapterIdx ? 1 : 0;
      this.propWeights[i] += (goal - this.propWeights[i]) * propDamp;
    }

    this.skyUniforms.uNight.value = this.smoothNight;
    // Skip bloom completely in bright daytime Ch 0!
    this.bloomPass.enabled = this.smoothBloom > 0.04;
    // Fade in the existing highlight pass at its activation threshold.
    this.bloomPass.strength = this.smoothBloom * 1.12 *
      THREE.MathUtils.smoothstep(this.smoothBloom, 0.04, 0.10);
    this.scene.environmentIntensity = 0.36 - this.smoothNight * 0.12;
    this.lanternLight.intensity = 0.28 + this.smoothLanternGlow * 0.72;

    const w = this.propWeights;
    const latticeShimmer =
      w[0] * Math.sin(this.clock * 0.55) * 0.55 +
      w[1] * Math.sin(this.clock * 0.60) * 0.65 +
      w[2] * Math.sin(this.clock * 0.65) * 1.10 +
      w[3] * Math.sin(this.clock * 0.45) * 0.25;
    this.lattice.update(Math.max(0.4, this.smoothPhase + latticeShimmer));
    this.frostGround.update(this.smoothPhase);
    // The last lotus stays in frame as the deer carries its story out to sea.
    if(this.chapterIdx>=5 && this.chapterIdx<=9){
      const drift=w[5]+w[6]+w[7]+w[8]+w[9];
      const x=(-2.4*w[5]+1.12*w[6]-.9*w[7]+1.73*w[8]+.5*w[9])*(isNarrow?.53:1);
      this.mirror.setLantern(x+.17*Math.sin(this.clock*.48),.75*drift-2.2*w[6]-3.4*w[9],true);
    }
    this.mirror.update(this.clock, dt, this.smoothMirror, this.smoothLanternGlow);
    this.qiStreams.update(this.clock * 0.92, this.smoothPointerWorld, this.smoothPointerVel, this.smoothAurora);
    this.motes.update(this.clock, this.smoothNight);
    this.skyUniforms.uActs.value.set(w[5],w[6],w[7],w[8]);
    this.skyUniforms.uT.value=this.clock;
    this.skyUniforms.uAspect.value=this.camera.aspect;
    this.passage.update(this.clock,this.playing?dt:0,w,isNarrow);
    this.props.update(this.clock, dt, [w[0],w[1],w[2],w[3],w[4]+w[5]*.55,w[9],w[10]], isNarrow, this.pointerNDC,
      this.camera, this.renderer.domElement.height);

    let destX = isNarrow ? tgt.stagXMobile : tgt.stagXDesktop;
    let destZ = tgt.stagZ;
    let destSit = tgt.sit;
    let targetYaw = tgt.stagYaw;
    let sniffDip = 0;

    if (this.customWalkOverride && this.clock < this.customWalkOverride.until) {
      destX = this.customWalkOverride.x;
      destZ = this.customWalkOverride.z;
      destSit = 0;
    } else if ((this.chapterIdx === 3 || this.chapterIdx === 4) && !this.guideActive) {
      destX = (isNarrow ? 0.0 : -0.35) + Math.sin(this.clock * 0.22) * (isNarrow ? 0.72 : 1.75);
      destZ = 1.26 + Math.cos(this.clock * 0.16) * 0.1;
    }

    if (this.guideActive) {
      destX = this.guideTarget.x;
      destZ = this.guideTarget.y;
      destSit = 0;
    }

    this.sit += (destSit - this.sit) * -Math.expm1(-dt * 4.2);
    const dx = destX - this.stagPos.x;
    const dz = destZ - this.stagPos.y;
    const dist = Math.hypot(dx, dz);

    let walkSpeed = 0;
    let headLookYaw = 0;

    if (destSit > 0.5) {
      // Settle back onto the original resting spot even after a long walk.
      const settle = -Math.expm1(-dt * 3.2);
      this.stagPos.x += dx * settle;
      this.stagPos.y += dz * settle;
    } else if (dist > 0.06 && this.sit < 0.5) {
      const moveSpeed = this.guideActive ? 1.5 : 0.88;
      const step = Math.min(dist, moveSpeed * dt);
      this.stagPos.x += (dx / dist) * step;
      this.stagPos.y += (dz / dist) * step;
      walkSpeed = Math.min(1, dist * 1.15);
      targetYaw = Math.atan2(dx, dz);
      this.walkPhase += dt * (3.6 + walkSpeed * 1.9);

      const sign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;
      if (sign !== this.lastStepSign && this.clock - this.lastHoofRippleAt >= 1.25 && this.smoothMirror > 0.3) {
        this.lastStepSign = sign;
        this.lastHoofRippleAt = this.clock;
        this.mirror.emitRipple(
          this.stagPos.x + (Math.random() - 0.5) * 0.14,
          this.stagPos.y + (Math.random() - 0.5) * 0.12,
          0.34,
          0x9beee8
        );
      }
    } else if (this.guideActive && dist <= 0.06) {
      sniffDip = 0.65;
      headLookYaw = 0.16 * Math.sin(this.clock * 1.4);
      this.guideStayTimer -= dt;
      if (this.guideStayTimer < 3.85 && this.guideStayTimer + dt >= 3.85) {
        this.stag.showerPetals(0.65);
      }
      if (this.guideStayTimer <= 0) {
        this.guideActive = false;
        this.mirror.setLantern(0, 0, false);
      }
    }

    let yawDiff = targetYaw - this.stagYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.stagYaw += yawDiff * -Math.expm1(-dt * 3.7);

    const manualAge = performance.now() / 1000 - this.manualShakeAt;
    const jumpAge = performance.now() / 1000 - this.manualJumpAt;
    const manualJump = jumpAge >= 0 && jumpAge < 0.78 ? Math.sin((jumpAge / 0.78) * Math.PI) * 0.42 : 0;

    this.stag.root.position.set(this.stagPos.x, -2.72, this.stagPos.y);
    this.stag.root.rotation.y = this.stagYaw;

    this.stag.update(this.clock, dt, manualAge, {
      sitBlend: THREE.MathUtils.smoothstep(this.sit, 0, 1),
      walkPhase: this.walkPhase,
      walkSpeed,
      jumpHeight: manualJump,
      headLookYaw,
      sniffDip,
      blossomBloom: this.smoothBlossom,
      frostCover: this.smoothFrost,
      pointerLookX: this.pointerNDC.x,
      pointerLookY: this.pointerNDC.y,
    });
  }

  private loop = () => {
    if (this.disposed) return;
    this.rafId = window.requestAnimationFrame(this.loop);
    if (this.tabHidden) return;

    const now = performance.now();
    const rawDt = (now - this.lastPerf) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.lastPerf = now;

    this.fpsAcc += rawDt;
    this.fpsSamples++;
    if (this.fpsAcc >= 0.5) {
      this.currentFps = this.fpsSamples / this.fpsAcc;
      this.fpsAcc = 0;
      this.fpsSamples = 0;
    }

    if (this.playing) {
      this.clock += dt;
    }

    this.prevPointerWorld.copy(this.smoothPointerWorld);
    this.smoothPointerWorld.lerp(this.pointerWorld, 0.08);
    if (this.prevPointerWorld.x < 50 && this.smoothPointerWorld.x < 50) {
      const vx = Math.max(-2.4, Math.min(2.4, (this.smoothPointerWorld.x - this.prevPointerWorld.x) * 4.5));
      const vy = Math.max(-2.4, Math.min(2.4, (this.smoothPointerWorld.y - this.prevPointerWorld.y) * 4.5));
      this.tmpVelVec.set(vx, vy);
      this.smoothPointerVel.lerp(this.tmpVelVec, 0.12);
    } else {
      this.smoothPointerVel.multiplyScalar(0.88);
    }

    if (!this.orbitEnabled) {
      const tgt = CHAPTER_TARGETS[this.chapterIdx];
      const isNarrow = this.camera.aspect < 0.85;
      this.desiredCamPos.set(...(isNarrow ? tgt.camPosMobile : tgt.camPos));
      this.desiredCamPos.x += this.pointerNDC.x * 0.24;
      this.desiredCamPos.y += this.pointerNDC.y * 0.14;
      this.desiredCamTarget.set(...(isNarrow ? tgt.camTargetMobile : tgt.camTarget));

      this.transitionAge += dt;
      const ease = THREE.MathUtils.smoothstep(this.transitionAge, 0, 0.23);
      const follow = -Math.expm1(-dt * (0.42 + 2.06 * ease));
      this.smoothCamPos.lerp(this.desiredCamPos, follow);
      this.smoothCamTarget.lerp(this.desiredCamTarget, follow);
      this.camera.position.copy(this.smoothCamPos);
      const arc=Math.sin(Math.PI*Math.min(this.transitionAge/1.85,1))**2;
      this.camera.position.y+=arc*.51;
      this.camera.position.z-=arc*.52;
      this.controls.target.copy(this.smoothCamTarget);
    }

    this.applyScene(dt);
    this.controls.update();
    this.mirror.reflect(this.renderer,this.scene,this.camera);
    // Bypass EffectComposer FBO passes entirely when bloom is inactive (e.g. bright Ch 0)
    if (this.bloomPass.enabled) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.onFrame?.(this.clock, this.smoothClimax);
  };

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.renderer.domElement.removeEventListener('pointerdown', this.startTap);
    this.renderer.domElement.removeEventListener('pointerup', this.finishTap);
    this.controls.dispose();
    this.mirror.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
