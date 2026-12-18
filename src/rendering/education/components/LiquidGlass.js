"use client";
import React, { useEffect, useId, useRef } from 'react';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAP_SCALE = 0.5;

/** Only Chromium can run an SVG filter on what is behind an element. Others keep the CSS blur. */
function canRefract() {
  return Boolean(window.chrome || navigator.userAgentData)
    && CSS.supports('backdrop-filter', 'url(#a)')
    && !window.matchMedia('(prefers-reduced-transparency: reduce), (max-width: 1024px)').matches;
}

/**
 * Draws the lens: flat in the middle, bending inwards along a rounded rim.
 * Red and green hold the horizontal and vertical shift of every pixel.
 */
function createLensMap(width, height, radius, bezel) {
  const w = Math.max(2, Math.round(width * MAP_SCALE));
  const h = Math.max(2, Math.round(height * MAP_SCALE));
  const r = Math.min(radius * MAP_SCALE, w / 2, h / 2);
  const rim = Math.min(bezel * MAP_SCALE, w / 2, h / 2);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d');
  const image = context.createImageData(w, h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const inCorner = qx > 0 && qy > 0;
      const reach = inCorner ? Math.hypot(qx, qy) : Math.max(qx, qy);
      const bend = Math.max(0, 1 - (r - reach) / rim) ** 2.2;
      let nx = 0;
      let ny = 0;
      if (inCorner) {
        nx = (qx / (reach || 1)) * Math.sign(px);
        ny = (qy / (reach || 1)) * Math.sign(py);
      } else if (qx > qy) nx = Math.sign(px);
      else ny = Math.sign(py);
      const i = (y * w + x) * 4;
      image.data[i] = 128 - nx * bend * 127;
      image.data[i + 1] = 128 - ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function createNode(name, attributes) {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

/**
 * A surface that refracts what is behind its edge, like a thick pane of glass.
 * The look itself (tint, rim light) comes from the `glass` mixin in `className`.
 */
export default function LiquidGlass({ as: Tag = 'div', bezel = 26, strength = 60, blur = 5, children, ...props }) {
  const root = useRef(null);
  const id = `lens-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    if (!canRefract()) return undefined;
    const element = root.current;
    const svg = createNode('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' });
    document.body.append(svg);
    let frame;

    const draw = () => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return;
      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
      const box = { x: 0, y: 0, width, height };
      const filter = createNode('filter', { id, ...box, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
      filter.append(
        createNode('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: blur, result: 'soft' }),
        createNode('feImage', { ...box, href: createLensMap(width, height, radius, bezel), preserveAspectRatio: 'none', result: 'lens' }),
        createNode('feDisplacementMap', { in: 'soft', in2: 'lens', scale: strength, xChannelSelector: 'R', yChannelSelector: 'G' }),
      );
      svg.replaceChildren(filter);
      element.style.backdropFilter = `url(#${id}) saturate(1.25)`;
    };

    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.style.backdropFilter = '';
      svg.remove();
    };
  }, [id, bezel, strength, blur]);

  return <Tag ref={root} {...props}>{children}</Tag>;
}
