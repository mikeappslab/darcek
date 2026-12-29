// The two driving modes share a canvas. Touch input belongs to the driving
// controls except when dragging the tank sight.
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
  const aiming = () => !!document.getElementById("tankFire");
  let queued = false;
  const look = {
    requestFire() {
      queued = true;
    },
    consumeFire() {
      const fire = queued;
      queued = false;
      return fire;
    },
    clearFire() {
      queued = false;
    },
    yaw: 0,
    pitch: 0,
    faceRange(heading: number) {
      queued = false;
      targetYaw =
        this.yaw +
        Math.atan2(
          Math.sin(-heading - this.yaw),
          Math.cos(-heading - this.yaw),
        );
      targetPitch = 0;
    },
    reset() {
      queued = false;
      targetYaw = targetPitch = 0;
      finger = -1;
      this.yaw = this.pitch = 0;
    },
    step(dt: number, held?: (...keys: string[]) => boolean) {
      if (aiming()) {
        if (held) {
          targetYaw += (+held("KeyO") - +held("KeyU")) * dt * 1.35;
          targetPitch = Math.max(
            -0.121,
            Math.min(
              0.4,
              targetPitch + (+held("KeyI") - +held("KeyK")) * dt * 0.36,
            ),
          );
        }
        this.yaw += limit(
          (targetYaw - this.yaw) * (1 - Math.exp(-dt * 15)),
          dt * 2.15,
        );
        this.pitch += limit(
          (targetPitch - this.pitch) * (1 - Math.exp(-dt * 14)),
          dt * 0.72,
        );
        return;
      }
      const blend = 1 - Math.exp(-dt * 12);
      this.yaw += (targetYaw - this.yaw) * blend;
      this.pitch += (targetPitch - this.pitch) * blend;
    },
  };
  const driving = () =>
    document.querySelector("#ui.drive,#ui.free") &&
    !document.querySelector("#rideOverlay:not([hidden])");

  // Keep the gun bearing when a second finger operates a pedal or fires.
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!aiming() && driving() && e.pointerType !== "mouse") look.reset();
    },
    { capture: true },
  );

  // Safari can treat two independently held controls as a page pinch. Block
  // that gesture during driving even when the touches start on different elements.
  const preventPinch = (e: TouchEvent) => {
    if (e.touches.length > 1 && driving() && e.cancelable) e.preventDefault();
  };
  document.addEventListener("touchstart", preventPinch, {
    capture: true,
    passive: false,
  });
  document.addEventListener("touchmove", preventPinch, {
    capture: true,
    passive: false,
  });
  for (const name of ["gesturestart", "gesturechange", "gestureend"])
    document.addEventListener(
      name,
      (e) => {
        if (driving() && e.cancelable) e.preventDefault();
      },
      { capture: true, passive: false },
    );

  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", (e) => {
    if (
      !driving() ||
      (!aiming() && e.pointerType !== "mouse") ||
      e.button !== 0 ||
      finger !== -1
    )
      return;
    finger = e.pointerId;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    moved = false;
    canvas.setPointerCapture(finger);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (
      !driving() ||
      (!aiming() && e.pointerType !== "mouse") ||
      e.pointerId !== finger
    )
      return;
    moved ||= Math.hypot(e.clientX - startX, e.clientY - startY) > 5;
    if (!moved) return;
    if (aiming()) {
      targetYaw += ((e.clientX - lastX) * 3.9) / canvas.clientWidth;
      targetPitch = Math.max(
        -0.121,
        Math.min(
          0.4,
          targetPitch - ((e.clientY - lastY) * 0.63) / canvas.clientHeight,
        ),
      );
      lastX = e.clientX;
      lastY = e.clientY;
      return;
    }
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
  });
  for (const name of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    canvas.addEventListener(name, (e) => {
      if (e.pointerId === finger) {
        if (
          aiming() &&
          !moved &&
          name === "pointerup" &&
          e.pointerType === "mouse"
        )
          queued = true;
        finger = -1;
      }
    });
  window.addEventListener("blur", () => look.reset());
  return look;
}
