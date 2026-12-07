// Fuente única de zonas de la portada: el 3D y el HTML leen de aquí. Nada de texto sobre el 3D.
// Coordenadas en px CSS, origen arriba-izquierda del viewport.
export function getZones(side = 'right') {
  const W = innerWidth, H = innerHeight;
  const mobile = W < 900 || H > W * 1.15;
  const navH = 72;
  const mx = W < 900 ? 24 : 64;
  const bottom = mobile ? 56 + 52 : 76;      // barra WhatsApp (móvil) + HUD
  const usableH = H - navH - bottom;
  let text, stage;
  if (!mobile) {
    const textW = Math.min(W * 0.44, 640);
    const stageW = Math.min(W - textW - mx * 2 - 24, W * 0.5);
    const stageH = usableH - 8;
    const sy = navH + 4;
    if (side === 'right') {
      text = { x: mx, y: navH + 16, w: textW, h: usableH - 8 };
      stage = { x: W - mx * 0.5 - stageW, y: sy, w: stageW, h: stageH };
    } else {
      stage = { x: mx * 0.5, y: sy, w: stageW, h: stageH };
      text = { x: W - mx - textW, y: navH + 16, w: textW, h: usableH - 8 };
    }
  } else {
    const stageH = Math.round(usableH * 0.5);
    stage = { x: mx * 0.5, y: navH, w: W - mx, h: stageH };
    text = { x: mx, y: navH + stageH + 8, w: W - mx * 2, h: usableH - stageH - 8 };
  }
  return { W, H, mobile, text, stage, bottom, navH, mx };
}
export const cx = (r) => r.x + r.w / 2;
export const cy = (r) => r.y + r.h / 2;
// px viewport -> mundo (origen centro, y arriba)
export const toWorld = (r, W, H) => ({ x: cx(r) - W / 2, y: H / 2 - cy(r), w: r.w, h: r.h });
export function applyTextZone(el, r) {
  el.style.left = r.x + 'px'; el.style.top = r.y + 'px'; el.style.width = r.w + 'px'; el.style.height = r.h + 'px';
}
