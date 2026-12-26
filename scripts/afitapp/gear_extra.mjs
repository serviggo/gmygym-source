// Gear the 3D animation generator has no model of yet, drawn the way its own models are
// (src/core/equipment.js there: the same builder, materials and frame). gear_render.mjs adds
// these to the generator's catalogue before it draws, and only where the generator does not
// have the type itself, so a generator that gains its own model wins.
//
// Local frame as in the generator: +Y up, floor at y = 0, metres.
export const EXTRA = {
  ankle_weight: {
    doc: 'Ankle weight: a padded cuff of sand-filled pockets, closed round the ankle by a hook-and-loop strap through a D-ring. Origin at the centre of the ring, on the floor.',
    use: 'Strapped round an ankle (or a wrist).',
    params: {},
    build(p, B) {
      const R = 0.064, N = 12, H = 0.072, T = 0.026, gap = 26;          // ring radius, pockets, height, thickness, opening (degrees)
      const step = (360 - gap) / N, wide = 2 * Math.PI * R * (step / 360) * 1.02;
      B.part('cuff', { held: true }).color('pad');
      for (let i = 0; i < N; i++) {
        B.push([0, 0, 0], [0, gap / 2 + (i + 0.5) * step, 0]).box([0, H / 2, R], [wide, H, T], 0.007).pop();
      }
      // The strap: a flat band round the outside over the middle of the pockets, carried on past the
      // opening to the D-ring, with the accent stitching along its edges.
      const S = 24, rs = R + T / 2 + 0.003, hs = 0.042;
      B.color('belt');
      for (let i = 0; i < S; i++) B.push([0, 0, 0], [0, -gap + i * (360 + gap) / S, 0]).box([0, H / 2, rs], [2 * Math.PI * rs / S * 1.06, hs, 0.005], 0.002).pop();
      B.color('accent');
      for (const y of [H / 2 - hs / 2 - 0.002, H / 2 + hs / 2 + 0.002]) {
        for (let i = 0; i < S; i++) B.push([0, 0, 0], [0, -gap + i * (360 + gap) / S, 0]).box([0, y, rs - 0.001], [2 * Math.PI * rs / S * 1.06, 0.004, 0.006], 0.0015).pop();
      }
      // The D-ring at the end of the cuff, the strap's way back.
      B.push([0, 0, 0], [0, gap / 2, 0]).color('steel');
      const d = [];
      for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + Math.PI * k / 12; d.push([0.012 + 0.016 * Math.cos(a), H / 2 + 0.024 * Math.sin(a), R + T / 2 + 0.004]); }
      B.tube([...d, [0.012, H / 2 - 0.024, R + T / 2 + 0.004]], 0.0032, 10).pop();
      B.anchor('center', [0, H / 2, 0], { doc: 'the middle of the cuff' });
    },
  },
};

/** Adds the models the generator lacks to its catalogue, `EQUIPMENT` from its equipment.js. */
export function addExtra(EQUIPMENT) {
  for (const [type, model] of Object.entries(EXTRA)) if (!Object.hasOwn(EQUIPMENT, type)) EQUIPMENT[type] = model;
}
