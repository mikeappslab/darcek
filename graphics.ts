import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  AdaptiveResolution,
  preset,
  profiles,
  type Preferences,
} from "./profiles.ts";
const vertexShader =
  "varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}";
const occlusionShader = `
varying vec2 uv0;
uniform sampler2D depthMap;
uniform vec2 pixel;
uniform float nearZ,farZ;
float depth(vec2 p){return nearZ*farZ/(farZ-texture2D(depthMap,p).x*(farZ-nearZ));}
void main(){
 float z=depth(uv0),occ=0.;
 if(z<55.)for(int i=0;i<8;i++){
   float t=float(i)*2.39996;
   vec2 offset=vec2(cos(t),sin(t))*pixel*clamp(72./z,2.,18.)*(.38+float(i)*.11);
   float h=z-depth(uv0+offset);
   occ+=smoothstep(.018,.18,h)*(1.-smoothstep(.25,1.45,h));
 }
 gl_FragColor=vec4(vec3(1.-occ*.046),1.);
}`;
const fragmentShader = `
varying vec2 uv0;
uniform sampler2D frame,depthMap,occlusionMap;
uniform vec2 pixel,sun;
uniform vec3 grade;
uniform float bloom,ao,focus,rays,nearZ,farZ;
float depth(vec2 p){return nearZ*farZ/(farZ-texture2D(depthMap,p).x*(farZ-nearZ));}
vec3 bright(vec2 p){vec3 c=texture2D(frame,p).rgb;return max(c-vec3(.86),vec3(0.))*smoothstep(.85,1.3,max(c.r,max(c.b,c.g)));}
void main(){
 vec2 uv=uv0;
 vec3 c=texture2D(frame,uv).rgb;
 float z=depth(uv);
 vec3 a=texture2D(frame,uv+pixel*vec2(.5,.5)).rgb,b=texture2D(frame,uv-pixel*vec2(.5,.5)).rgb;
 vec3 d=texture2D(frame,uv+pixel*vec2(-.5,.5)).rgb,e=texture2D(frame,uv-pixel*vec2(-.5,.5)).rgb;
 vec2 edge=vec2(length(a-b),length(d-e));
 c=mix(c,(a+b+d+e)*.25,smoothstep(.13,.74,max(edge.x,edge.y))*.88);
 vec3 light=vec3(0.),blur=vec3(0.);
 float occ=0.,radius=clamp(abs(z-focus)/max(focus,1.)-.31,0.,1.);
 for(int i=0;i<8;i++){
 float t=float(i)*2.39996;vec2 v=vec2(cos(t),sin(t))*pixel;
 if(bloom>0.)light+=bright(uv+v*(2.+float(i)*.97));
 if(focus>0.&&radius>0.)blur+=texture2D(frame,uv+v*(1.+radius*4.)).rgb;
 if(ao>1.&&z<55.){
 vec2 p=uv+v*clamp(72./z,2.,18.)*(.38+float(i)*.11);
 float h=z-depth(p);
 occ+=smoothstep(.018,.18,h)*(1.-smoothstep(.25,1.45,h));
 if(ao>1.){h=z-depth(uv-v*3.);occ+=smoothstep(.01,.1,h)*(1.-smoothstep(.25,1.,h));}
 }
 }
 if(focus>0.&&radius>0.)c=mix(c,blur*.125,radius*.82);
 c*=ao==1.?texture2D(occlusionMap,uv).r:1.-occ*.046/max(ao,1.);
 if(rays>0.){
 vec2 delta=sun-uv; float amount=0.;
 for(int i=1;i<=8;i++){vec2 p=uv+delta*(float(i)*.064);amount+=step(.9996,texture2D(depthMap,p).x);}
 c+=vec3(1.,.79,.49)*rays*amount*.028*exp(-length(delta)*4.);
 }
 c=(c+light*.067*bloom)*grade;
 gl_FragColor=vec4(c,texture2D(frame,uv).a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export class RenderPipeline {
  profile = preset("low", false);
  private pref: Preferences = { quality: "low", visual: {}, cockpit: false };
  private touch = matchMedia("(pointer:coarse)").matches;
  private auto = new AdaptiveResolution();
  private target?: T.WebGLRenderTarget;
  private env?: T.WebGLRenderTarget;
  private off = false;
  private screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private contact?: T.WebGLRenderTarget;
  private occPass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader: occlusionShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        depthMap: { value: null },
        pixel: { value: new T.Vector2() },
        nearZ: { value: 0 },
        farZ: { value: 0 },
      },
    }),
  );
  private pass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        frame: { value: null },
        occlusionMap: { value: null },
        depthMap: { value: null },
        pixel: { value: new T.Vector2() },
        sun: { value: new T.Vector2() },
        grade: { value: new T.Color() },
        bloom: { value: 0 },
        ao: { value: 0 },
        focus: { value: 0 },
        rays: { value: 0 },
        nearZ: { value: 0 },
        farZ: { value: 0 },
      },
    }),
  );
  constructor(private renderer: T.WebGLRenderer) {
    renderer.info.autoReset = false;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.09;
  }
  configure(s: Preferences, scene: T.Scene, light?: T.DirectionalLight) {
    if (s.quality !== this.pref.quality) this.auto = new AdaptiveResolution();
    this.pref = { ...s };
    this.profile = this.off ? profiles.low : preset(s.quality, this.touch);
    const r = this.renderer;
    try {
      if (this.profile.rank && !this.env) {
        const generator = new T.PMREMGenerator(r),
          room = new RoomEnvironment();
        this.env = generator.fromScene(room, 0.05);
        generator.dispose();
        room.dispose();
      }
      scene.environment = this.profile.rank ? this.env!.texture : null;
      scene.environmentIntensity = [0, 0.29, 0.45, 0.56][this.profile.rank];
      this.shadows(light);
    } catch (err) {
      this.fallback(err, scene);
    }
  }
  private shadows(light?: T.DirectionalLight) {
    const n = this.profile.shadow;
    this.renderer.shadowMap.enabled =
      !!n && !this.auto.economy && this.pref.visual.shadows !== false;
    if (light && light.shadow.mapSize.x !== n && n) {
      light.shadow.map?.dispose();
      light.shadow.map = null;
      light.shadow.mapSize.set(n, n);
    }
  }
  resize(w: number, h: number) {
    const ratio =
      Math.min(
        devicePixelRatio,
        this.profile.height / Math.min(w, h),
        (this.profile.height * 16) / 9 / Math.max(w, h),
      ) * this.auto.scale;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
  }
  measure(ms: number) {
    if (
      this.pref.quality === "auto" &&
      this.auto.measure(ms, this.touch ? 33.34 : 16.67)
    ) {
      this.shadows();
      this.resize(innerWidth, innerHeight);
    }
  }
  private fallback(err: unknown, scene: T.Scene) {
    console.warn("Graphics fallback", err);
    this.off = true;
    this.profile = profiles.low;
    scene.environment = null;
    this.renderer.shadowMap.enabled = false;
    this.renderer.setRenderTarget(null);
    this.release();
  }
  release() {
    this.contact?.dispose();
    this.contact = undefined;
    this.target?.dispose();
    this.target = undefined;
  }
  dispose() {
    this.release();
    this.env?.dispose();
    this.occPass.geometry.dispose();
    this.occPass.material.dispose();
    this.pass.geometry.dispose();
    this.pass.material.dispose();
  }
  render(
    scene: T.Scene,
    camera: T.PerspectiveCamera | T.OrthographicCamera,
    focus = 0,
    stage = -1,
  ) {
    const r = this.renderer,
      q = this.profile.rank,
      fx = this.pref.visual;
    r.info.reset();
    if (!q || this.auto.economy || camera instanceof T.OrthographicCamera) {
      this.release();
      r.render(scene, camera);
      return;
    }
    try {
      const { width: w, height: h } = r.domElement;
      const rt = (this.target ??= new T.WebGLRenderTarget(w, h, {
        type: r.extensions.has("EXT_color_buffer_float")
          ? T.HalfFloatType
          : T.UnsignedByteType,
        depthTexture: new T.DepthTexture(w, h),
      }));
      rt.setSize(w, h);
      r.setRenderTarget(rt);
      r.render(scene, camera);
      r.setRenderTarget(null);
      const u = this.pass.material.uniforms;
      u.pixel.value.set(1 / w, 1 / h);
      u.frame.value = rt.texture;
      u.depthMap.value = rt.depthTexture;
      u.nearZ.value = camera.near;
      u.farZ.value = camera.far;
      u.bloom.value = fx.glow === false ? 0 : q === 1 ? 0.55 : 1;
      u.focus.value = q >= 2 && fx.focus !== false ? focus : 0;
      u.ao.value = fx.occlusion === false ? 0 : q - 1;
      if (u.ao.value === 1) {
        const buffer = (this.contact ??= new T.WebGLRenderTarget(1, 1, {
          depthBuffer: false,
        }));
        buffer.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
        const v = this.occPass.material.uniforms;
        v.depthMap.value = rt.depthTexture;
        v.pixel.value.copy(u.pixel.value);
        v.nearZ.value = camera.near;
        v.farZ.value = camera.far;
        r.setRenderTarget(buffer);
        r.render(this.occPass, this.screen);
        r.setRenderTarget(null);
        u.occlusionMap.value = buffer.texture;
      } else {
        u.occlusionMap.value = null;
        this.contact?.dispose();
        this.contact = undefined;
      }
      const sun = new T.Vector3(0.48, 0.38, -1)
        .normalize()
        .multiplyScalar(200)
        .add(camera.position)
        .project(camera);
      u.sun.value.set(0.5 + 0.5 * sun.x, 0.5 + 0.5 * sun.y);
      u.rays.value =
        stage >= 0 &&
        sun.z < 1 &&
        fx.shafts !== false &&
        q > 1 &&
        (q === 3 || [0, 2, 3, 8].includes(stage))
          ? 1
          : 0;
      u.grade.value.setRGB(
        ...((stage < 0
          ? [1.09, 1, 0.96]
          : [
              [1.04, 1, 0.99],
              [1, 0.99, 1.08],
              [1.06, 1, 0.97],
              [0.96, 1.02, 1.09],
            ][stage >> 2]) as [number, number, number]),
      );
      r.render(this.pass, this.screen);
    } catch (err) {
      this.fallback(err, scene);
      r.render(scene, camera);
    }
  }
}
