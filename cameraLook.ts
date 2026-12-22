// Both driving modes share the renderer's canvas. HUD buttons receive their
// own pointer events, leaving a second finger free to steer or accelerate.
const limit = (v: number, bound: number) =>
  Math.max(-bound, Math.min(bound, v));
export function cameraLook(canvas: HTMLCanvasElement) {
  let targetYaw = 0,
    targetPitch = 0,
    finger = -1,
    startX = 0,
    startY = 0,
    lastX = 0,
    lastY = 0,
    moved = false;
  const reset = () => {
    targetYaw = targetPitch = 0;
    finger = -1;
  };
  const driving = () =>
    document.querySelector("#ui.drive,#ui.free") &&
    !document.querySelector("#rideOverlay:not([hidden])");
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => {
    if (!driving() || e.button !== 0 || finger !== -1) return;
    finger = e.pointerId;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    moved = false;
    canvas.setPointerCapture(finger);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!driving()) return;
    if (e.pointerId === finger) {
      moved ||= Math.hypot(e.clientX - startX, e.clientY - startY) > 5;
      if (!moved) return;
      targetYaw = limit(
        targetYaw - ((e.clientX - lastX) * 4.6) / canvas.clientWidth,
        Math.PI,
      );
      targetPitch = limit(
        targetPitch + ((e.clientY - lastY) * 1.5) / canvas.clientHeight,
        0.58,
      );
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (e.pointerId !== finger) return;
    finger = -1;
    if (!moved && e.pointerType !== "mouse") reset();
  });
  canvas.addEventListener("pointercancel", (e) => {
    if (e.pointerId === finger) finger = -1;
  });
  canvas.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId === finger) finger = -1;
  });
  window.addEventListener("blur", reset);
  return {
    yaw: 0,
    pitch: 0,
    reset() {
      reset();
      this.yaw = this.pitch = 0;
    },
    step(dt: number) {
      const blend = 1 - Math.exp(-dt * 12);
      this.yaw += (targetYaw - this.yaw) * blend;
      this.pitch += (targetPitch - this.pitch) * blend;
    },
  };
}
