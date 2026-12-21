export const qualityNames = {
  auto: "Automatická|Automatic",
  low: "Nízka|Low",
  medium: "Stredná|Medium",
  high: "Vysoká|High",
  ultra: "Ultra",
};
export type Quality = keyof typeof qualityNames;
export const options = {
  glow: "Žiara|Bloom",
  shadows: "Tiene|Shadows",
  focus: "Filmové zaostrenie|Cinematic focus",
  shafts: "Slnečné lúče|Light shafts",
  occlusion: "Kontaktné tiene|Ambient occlusion",
  replays: "Záznamy|Replays",
};
export type Preferences = {
  quality: Quality;
  cockpit: boolean;
  visual: Partial<Record<keyof typeof options, boolean>>;
};
export const profiles = {
  low: { rank: 0, height: 720, shadow: 0, particles: 350, trees: 0.4 },
  medium: { rank: 1, height: 900, shadow: 1024, particles: 800, trees: 0.65 },
  high: { rank: 2, height: 1080, shadow: 2048, particles: 2000, trees: 0.85 },
  ultra: { rank: 3, height: 1440, shadow: 4096, particles: 5000, trees: 1 },
};
export type GraphicsProfile = (typeof profiles)[keyof typeof profiles];
export function preset(q: Quality, touch: boolean) {
  return (
    profiles[q === "auto" ? (touch ? "low" : "medium") : q] ?? profiles.low
  );
}
export class AdaptiveResolution {
  scale = 1;
  economy = false;
  private sample = 0;
  private frames = 0;
  private cooldown = 0;
  private stable = 0;
  measure(ms: number, budget: number) {
    if (ms > 250 || ms <= 0) return false;
    if (this.cooldown > 0) {
      this.cooldown -= ms;
      return false;
    }
    this.sample += Math.min(ms, budget * 3);
    if (++this.frames < 60) return false;
    const ratio = this.sample / this.frames / budget;
    this.sample = this.frames = 0;
    this.stable = ratio < 1.035 ? this.stable + 1 : 0;
    if (ratio > 1.17) {
      if (this.scale > 0.61) this.scale = Math.max(0.6, this.scale - 0.1);
      else if (!this.economy) this.economy = true;
      else return false;
    } else if (this.stable >= 3 && (this.scale < 1 || this.economy)) {
      if (this.economy) this.economy = false;
      else this.scale = Math.min(1, this.scale + 0.05);
    } else return false;
    this.cooldown = ratio > 1.17 ? 900 : 2600;
    this.stable = 0;
    return true;
  }
}
