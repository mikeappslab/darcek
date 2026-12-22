// The two driving modes share a canvas. Touch input belongs to the driving
// controls; only a mouse drag can deliberately orbit the camera.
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
  const look = {
    yaw: 0,
    pitch: 0,
    reset() {
      targetYaw = targetPitch = 0;
      finger = -1;
      this.yaw = this.pitch = 0;
    },
    step(dt: number) {
      const blend = 1 - Math.exp(-dt * 12);
      this.yaw += (targetYaw - this.yaw) * blend;
      this.pitch += (targetPitch - this.pitch) * blend;
    },
  };
  const driving = () =>
    document.querySelector("#ui.drive,#ui.free") &&
    !document.querySelector("#rideOverlay:not([hidden])");

  // A touch on any part of the driving screen switches back to the normal
  // follow camera, including on devices that also have a mouse.
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (driving() && e.pointerType !== "mouse") look.reset();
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
      e.pointerType !== "mouse" ||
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
    if (!driving() || e.pointerType !== "mouse" || e.pointerId !== finger)
      return;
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
  });
  for (const name of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    canvas.addEventListener(name, (e) => {
      if (e.pointerId === finger) finger = -1;
    });
  window.addEventListener("blur", () => look.reset());
  return look;
}
