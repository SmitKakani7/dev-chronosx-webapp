import { BufferAttribute, Color, ExtrudeGeometry, Shape } from 'three';

// Outline of public/assets/logo/smallLogo.png, traced in its 512px space.
const OUTLINE = [
  [60, 207], [155, 194], [232, 125], [275, 120], [400, 36], [422, 62], [405, 107], [412, 111],
  [430, 107], [433, 99], [448, 101], [448, 124], [400, 170], [387, 224], [365, 229], [338, 228],
  [366, 122], [360, 118], [249, 177], [245, 160], [248, 141], [239, 154], [235, 169], [238, 183],
  [172, 217], [178, 223], [240, 233], [298, 338], [307, 339], [333, 245], [360, 245], [385, 239],
  [388, 280], [376, 277], [384, 321], [370, 315], [384, 366], [354, 345], [314, 475], [190, 263],
  [110, 249],
];
const CENTER = [262, 250];
const UNIT = 1 / 440;

/** The Lunar Wolf emblem as a bevelled solid, about one unit tall. */
export function createWolfGeometry({ depth = 0.1, bevel = 0.012, segments = 3 } = {}) {
  const shape = new Shape();
  OUTLINE.forEach(([x, y], i) => {
    const px = (x - CENTER[0]) * UNIT;
    const py = -(y - CENTER[1]) * UNIT;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  });
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: segments,
  });
  geometry.translate(0, 0, -depth / 2);

  // The logo's own gradient: ice at the centre, blue at the tips. Lifted a little
  // from the flat artwork, because metal renders darker than its colour.
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  const centre = new Color('#d6f2ff');
  const tip = new Color('#4f8be6');
  const mix = new Color();
  for (let i = 0; i < position.count; i += 1) {
    const distance = Math.hypot(position.getX(i), position.getY(i));
    mix.copy(centre).lerp(tip, Math.min(1, Math.max(0, (distance - 0.08) / 0.46)));
    mix.toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}
