/*
 * The cyclist sticker (scripts/build_rider_sticker.py → public/friends/rider/), used by EndRide at the end of the
 * home page. Body in 4 pedal positions (swapped like stop motion) over two spinning wheel stickers.
 * Per pedal position 3 layers: far leg (behind everything) · wheels · bare bike · rider with the near leg (front),
 * so the far leg disappears behind the frame and the wheels like on a real bike.
 */

export const RIDER = { w: 952, h: 902, frames: 4, wheel: 360, rear: [196, 700], front: [751, 700] } as const;
const TYRE_R = 180;
const STEP = 0.11; // a new pedal position every 11% of the rider's width ridden: stop motion, not video

/** one layer of the rider in all pedal positions, only the current one visible */
function layerFrames(layer: "far" | "bike" | "rider") {
  return Array.from({ length: RIDER.frames }, (_, i) => (
    // eslint-disable-next-line @next/next/no-img-element -- stop-motion frames, all loaded, one visible
    <img
      key={`${layer}-${i}`}
      data-frame={i}
      src={`/friends/rider/${layer}-${i}.webp`}
      alt=""
      className="absolute inset-0 h-full w-full"
      style={{ visibility: i ? "hidden" : "visible" }}
    />
  ));
}

/** the rider's picture; size it with the width of the element around it */
export function RiderSticker() {
  return (
    <div className="relative w-full" style={{ aspectRatio: `${RIDER.w} / ${RIDER.h}` }}>
      {layerFrames("far")}
      {(["rear", "front"] as const).map((k) => (
        // eslint-disable-next-line @next/next/no-img-element -- sticker layer, rotated every frame
        <img
          key={k}
          data-wheel
          src="/friends/rider/wheel.webp"
          alt=""
          className="absolute will-change-transform"
          style={{
            width: `${(RIDER.wheel / RIDER.w) * 100}%`,
            left: `${((RIDER[k][0] - RIDER.wheel / 2) / RIDER.w) * 100}%`,
            top: `${((RIDER[k][1] - RIDER.wheel / 2) / RIDER.h) * 100}%`,
          }}
        />
      ))}
      {layerFrames("bike")}
      {layerFrames("rider")}
    </div>
  );
}

/** returns a function that turns the wheels and steps the pedals for a distance ridden (in body-image pixels) */
export function riderDriver(root: HTMLElement) {
  const wheels = Array.from(root.querySelectorAll<HTMLElement>("[data-wheel]"));
  const bodies = Array.from(root.querySelectorAll<HTMLElement>("[data-frame]"));
  let frame = -1;
  return (dist: number) => {
    const deg = ((dist / TYRE_R) * 180) / Math.PI;
    for (const w of wheels) w.style.transform = `rotate(${deg}deg)`;
    const f = ((Math.floor(dist / (RIDER.w * STEP)) % RIDER.frames) + RIDER.frames) % RIDER.frames;
    if (f !== frame) {
      bodies.forEach((b) => (b.style.visibility = Number(b.dataset.frame) === f ? "visible" : "hidden"));
      frame = f;
    }
  };
}
