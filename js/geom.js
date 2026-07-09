// Small convex-polygon toolkit shared by engine + render.
// A polygon is an ordered array of [x, y] points.

export function polyArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

export function polyBBox(p) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of p) {
    if (x < x0) x0 = x; if (y < y0) y0 = y;
    if (x > x1) x1 = x; if (y > y1) y1 = y;
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export function centroid(p) {
  let x = 0, y = 0;
  for (const [a, b] of p) { x += a; y += b; }
  return [x / p.length, y / p.length];
}

// Clip a convex polygon to the half-plane where n·(X - P) has the kept sign.
// Sutherland–Hodgman against a single line. keepPos => keep side n·(X-P) >= 0.
export function clipHalf(poly, P, n, keepPos) {
  const out = [];
  const N = poly.length;
  const side = (s) => (keepPos ? s >= 0 : s < 0);
  for (let i = 0; i < N; i++) {
    const A = poly[i], B = poly[(i + 1) % N];
    const sa = n[0] * (A[0] - P[0]) + n[1] * (A[1] - P[1]);
    const sb = n[0] * (B[0] - P[0]) + n[1] * (B[1] - P[1]);
    const inA = side(sa), inB = side(sb);
    if (inA) out.push(A);
    if (inA !== inB) {
      const t = sa / (sa - sb);
      out.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]);
    }
  }
  return out;
}
