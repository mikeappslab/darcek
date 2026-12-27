import * as T from "three";
import { tankId } from "./content.ts";
export class AssetManager {
  wood?: T.Texture;
  private models = new Map<string, T.Group>();
  private jobs = new Map<string, Promise<void>>();
  async load(name: string) {
    if (this.jobs.has(name)) return this.jobs.get(name);
    const job = (async () => {
      try {
        if (name === "wood") {
          const textures = import.meta.glob<string>("./assets/*.jpg", {
            query: "?url",
            import: "default",
            eager: true,
          });
          this.wood = await new T.TextureLoader().loadAsync(
            textures["./assets/rough_wood_diff_1k.jpg"],
          );
          this.wood.wrapS = this.wood.wrapT = T.RepeatWrapping;
          this.wood.repeat.set(2, 1);
          this.wood.anisotropy = 4;
          return;
        }
        const urls = import.meta.glob<string>("./assets/*.glb", {
          query: "?url",
          import: "default",
          eager: true,
        });
        const { GLTFLoader } =
          await import("three/addons/loaders/GLTFLoader.js");
        const asset = await new GLTFLoader().loadAsync(
          urls["./assets/" + name + ".glb"],
        );
        asset.scene.traverse((o) => {
          if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
        });
        this.models.set(name, asset.scene);
      } catch (e) {
        console.warn("Using procedural " + name, e);
      }
    })();
    this.jobs.set(name, job);
    return job;
  }
  ready(v: number, quality: string) {
    if (v === tankId) return this.models.has("tank");
    return (
      this.models.has("engine" + v) &&
      (!["high", "ultra"].includes(quality) || this.models.has("trim" + v))
    );
  }
  async prepare(v = 0, quality = "auto") {
    const names = [
      "wood",
      "jurko",
      "bonnet",
      "snowball",
      v === tankId ? "tank" : "engine" + v,
    ];
    if (v !== tankId && (quality === "high" || quality === "ultra"))
      names.push("trim" + v);
    await Promise.all(names.map((k) => this.load(k)));
    if (v === tankId && !this.models.has("tank")) {
      this.jobs.delete("tank");
      throw new Error("Tank model unavailable");
    }
  }
  clone(name: string) {
    return this.models.get(name)?.clone();
  }
  dispose() {
    for (const model of this.models.values())
      model.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
    this.wood?.dispose();
    this.wood = undefined;
    this.models.clear();
    this.jobs.clear();
  }
}
export const assets = new AssetManager();
