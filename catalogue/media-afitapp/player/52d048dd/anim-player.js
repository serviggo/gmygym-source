/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */
const Wi = { ROTATE: 0, DOLLY: 1, PAN: 2 }, ki = { ROTATE: 0, PAN: 1, DOLLY_PAN: 2, DOLLY_ROTATE: 3 }, _0 = 0, Ta = 1, x0 = 2, rc = 1, ac = 2, En = 3, Pn = 0, Ot = 1, ln = 2, jn = 0, Xi = 1, Aa = 2, Ra = 3, Ca = 4, b0 = 5, si = 100, v0 = 101, y0 = 102, M0 = 103, S0 = 104, w0 = 200, E0 = 201, T0 = 202, A0 = 203, lr = 204, cr = 205, R0 = 206, C0 = 207, P0 = 208, L0 = 209, D0 = 210, I0 = 211, U0 = 212, N0 = 213, O0 = 214, hr = 0, dr = 1, ur = 2, Yi = 3, fr = 4, pr = 5, mr = 6, gr = 7, lc = 0, k0 = 1, F0 = 2, Bn = 0, z0 = 1, H0 = 2, V0 = 3, G0 = 4, W0 = 5, X0 = 6, cc = 7, hc = 300, Zi = 301, Ki = 302, _r = 303, xr = 304, fs = 306, br = 1e3, ai = 1001, vr = 1002, Kt = 1003, q0 = 1004, To = 1005, fn = 1006, bs = 1007, li = 1008, gn = 1009, dc = 1010, uc = 1011, bo = 1012, ta = 1013, di = 1014, hn = 1015, yo = 1016, na = 1017, ia = 1018, Ji = 1020, fc = 35902, pc = 1021, mc = 1022, Gt = 1023, gc = 1024, _c = 1025, qi = 1026, Qi = 1027, xc = 1028, oa = 1029, bc = 1030, sa = 1031, ra = 1033, Ko = 33776, Jo = 33777, Qo = 33778, es = 33779, yr = 35840, Mr = 35841, Sr = 35842, wr = 35843, Er = 36196, Tr = 37492, Ar = 37496, Rr = 37808, Cr = 37809, Pr = 37810, Lr = 37811, Dr = 37812, Ir = 37813, Ur = 37814, Nr = 37815, Or = 37816, kr = 37817, Fr = 37818, zr = 37819, Hr = 37820, Vr = 37821, ts = 36492, Gr = 36494, Wr = 36495, vc = 36283, Xr = 36284, qr = 36285, $r = 36286, $0 = 3200, ns = 3201, yc = 0, j0 = 1, Gn = "", Ut = "srgb", to = "srgb-linear", ps = "linear", dt = "srgb", xi = 7680, Pa = 519, B0 = 512, Y0 = 513, Z0 = 514, Mc = 515, K0 = 516, J0 = 517, Q0 = 518, eh = 519, La = 35044, Da = "300 es", Rn = 2e3, as = 2001;
class gi {
  addEventListener(e, t) {
    this._listeners === void 0 && (this._listeners = {});
    const n = this._listeners;
    n[e] === void 0 && (n[e] = []), n[e].indexOf(t) === -1 && n[e].push(t);
  }
  hasEventListener(e, t) {
    if (this._listeners === void 0) return !1;
    const n = this._listeners;
    return n[e] !== void 0 && n[e].indexOf(t) !== -1;
  }
  removeEventListener(e, t) {
    if (this._listeners === void 0) return;
    const o = this._listeners[e];
    if (o !== void 0) {
      const s = o.indexOf(t);
      s !== -1 && o.splice(s, 1);
    }
  }
  dispatchEvent(e) {
    if (this._listeners === void 0) return;
    const n = this._listeners[e.type];
    if (n !== void 0) {
      e.target = this;
      const o = n.slice(0);
      for (let s = 0, r = o.length; s < r; s++)
        o[s].call(this, e);
      e.target = null;
    }
  }
}
const Lt = ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "0a", "0b", "0c", "0d", "0e", "0f", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "1a", "1b", "1c", "1d", "1e", "1f", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "2a", "2b", "2c", "2d", "2e", "2f", "30", "31", "32", "33", "34", "35", "36", "37", "38", "39", "3a", "3b", "3c", "3d", "3e", "3f", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49", "4a", "4b", "4c", "4d", "4e", "4f", "50", "51", "52", "53", "54", "55", "56", "57", "58", "59", "5a", "5b", "5c", "5d", "5e", "5f", "60", "61", "62", "63", "64", "65", "66", "67", "68", "69", "6a", "6b", "6c", "6d", "6e", "6f", "70", "71", "72", "73", "74", "75", "76", "77", "78", "79", "7a", "7b", "7c", "7d", "7e", "7f", "80", "81", "82", "83", "84", "85", "86", "87", "88", "89", "8a", "8b", "8c", "8d", "8e", "8f", "90", "91", "92", "93", "94", "95", "96", "97", "98", "99", "9a", "9b", "9c", "9d", "9e", "9f", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "aa", "ab", "ac", "ad", "ae", "af", "b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "ba", "bb", "bc", "bd", "be", "bf", "c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "ca", "cb", "cc", "cd", "ce", "cf", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "da", "db", "dc", "dd", "de", "df", "e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "ea", "eb", "ec", "ed", "ee", "ef", "f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "fa", "fb", "fc", "fd", "fe", "ff"], is = Math.PI / 180, jr = 180 / Math.PI;
function Mo() {
  const i = Math.random() * 4294967295 | 0, e = Math.random() * 4294967295 | 0, t = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0;
  return (Lt[i & 255] + Lt[i >> 8 & 255] + Lt[i >> 16 & 255] + Lt[i >> 24 & 255] + "-" + Lt[e & 255] + Lt[e >> 8 & 255] + "-" + Lt[e >> 16 & 15 | 64] + Lt[e >> 24 & 255] + "-" + Lt[t & 63 | 128] + Lt[t >> 8 & 255] + "-" + Lt[t >> 16 & 255] + Lt[t >> 24 & 255] + Lt[n & 255] + Lt[n >> 8 & 255] + Lt[n >> 16 & 255] + Lt[n >> 24 & 255]).toLowerCase();
}
function Nt(i, e, t) {
  return Math.max(e, Math.min(t, i));
}
function th(i, e) {
  return (i % e + e) % e;
}
function vs(i, e, t) {
  return (1 - t) * i + t * e;
}
function lo(i, e) {
  switch (e.constructor) {
    case Float32Array:
      return i;
    case Uint32Array:
      return i / 4294967295;
    case Uint16Array:
      return i / 65535;
    case Uint8Array:
      return i / 255;
    case Int32Array:
      return Math.max(i / 2147483647, -1);
    case Int16Array:
      return Math.max(i / 32767, -1);
    case Int8Array:
      return Math.max(i / 127, -1);
    default:
      throw new Error("Invalid component type.");
  }
}
function zt(i, e) {
  switch (e.constructor) {
    case Float32Array:
      return i;
    case Uint32Array:
      return Math.round(i * 4294967295);
    case Uint16Array:
      return Math.round(i * 65535);
    case Uint8Array:
      return Math.round(i * 255);
    case Int32Array:
      return Math.round(i * 2147483647);
    case Int16Array:
      return Math.round(i * 32767);
    case Int8Array:
      return Math.round(i * 127);
    default:
      throw new Error("Invalid component type.");
  }
}
const nh = {
  DEG2RAD: is
};
class Ye {
  constructor(e = 0, t = 0) {
    Ye.prototype.isVector2 = !0, this.x = e, this.y = t;
  }
  get width() {
    return this.x;
  }
  set width(e) {
    this.x = e;
  }
  get height() {
    return this.y;
  }
  set height(e) {
    this.y = e;
  }
  set(e, t) {
    return this.x = e, this.y = t, this;
  }
  setScalar(e) {
    return this.x = e, this.y = e, this;
  }
  setX(e) {
    return this.x = e, this;
  }
  setY(e) {
    return this.y = e, this;
  }
  setComponent(e, t) {
    switch (e) {
      case 0:
        this.x = t;
        break;
      case 1:
        this.y = t;
        break;
      default:
        throw new Error("index is out of range: " + e);
    }
    return this;
  }
  getComponent(e) {
    switch (e) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      default:
        throw new Error("index is out of range: " + e);
    }
  }
  clone() {
    return new this.constructor(this.x, this.y);
  }
  copy(e) {
    return this.x = e.x, this.y = e.y, this;
  }
  add(e) {
    return this.x += e.x, this.y += e.y, this;
  }
  addScalar(e) {
    return this.x += e, this.y += e, this;
  }
  addVectors(e, t) {
    return this.x = e.x + t.x, this.y = e.y + t.y, this;
  }
  addScaledVector(e, t) {
    return this.x += e.x * t, this.y += e.y * t, this;
  }
  sub(e) {
    return this.x -= e.x, this.y -= e.y, this;
  }
  subScalar(e) {
    return this.x -= e, this.y -= e, this;
  }
  subVectors(e, t) {
    return this.x = e.x - t.x, this.y = e.y - t.y, this;
  }
  multiply(e) {
    return this.x *= e.x, this.y *= e.y, this;
  }
  multiplyScalar(e) {
    return this.x *= e, this.y *= e, this;
  }
  divide(e) {
    return this.x /= e.x, this.y /= e.y, this;
  }
  divideScalar(e) {
    return this.multiplyScalar(1 / e);
  }
  applyMatrix3(e) {
    const t = this.x, n = this.y, o = e.elements;
    return this.x = o[0] * t + o[3] * n + o[6], this.y = o[1] * t + o[4] * n + o[7], this;
  }
  min(e) {
    return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this;
  }
  max(e) {
    return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this;
  }
  clamp(e, t) {
    return this.x = Math.max(e.x, Math.min(t.x, this.x)), this.y = Math.max(e.y, Math.min(t.y, this.y)), this;
  }
  clampScalar(e, t) {
    return this.x = Math.max(e, Math.min(t, this.x)), this.y = Math.max(e, Math.min(t, this.y)), this;
  }
  clampLength(e, t) {
    const n = this.length();
    return this.divideScalar(n || 1).multiplyScalar(Math.max(e, Math.min(t, n)));
  }
  floor() {
    return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this;
  }
  ceil() {
    return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this;
  }
  round() {
    return this.x = Math.round(this.x), this.y = Math.round(this.y), this;
  }
  roundToZero() {
    return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this;
  }
  negate() {
    return this.x = -this.x, this.y = -this.y, this;
  }
  dot(e) {
    return this.x * e.x + this.y * e.y;
  }
  cross(e) {
    return this.x * e.y - this.y * e.x;
  }
  lengthSq() {
    return this.x * this.x + this.y * this.y;
  }
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y);
  }
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  angle() {
    return Math.atan2(-this.y, -this.x) + Math.PI;
  }
  angleTo(e) {
    const t = Math.sqrt(this.lengthSq() * e.lengthSq());
    if (t === 0) return Math.PI / 2;
    const n = this.dot(e) / t;
    return Math.acos(Nt(n, -1, 1));
  }
  distanceTo(e) {
    return Math.sqrt(this.distanceToSquared(e));
  }
  distanceToSquared(e) {
    const t = this.x - e.x, n = this.y - e.y;
    return t * t + n * n;
  }
  manhattanDistanceTo(e) {
    return Math.abs(this.x - e.x) + Math.abs(this.y - e.y);
  }
  setLength(e) {
    return this.normalize().multiplyScalar(e);
  }
  lerp(e, t) {
    return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this;
  }
  lerpVectors(e, t, n) {
    return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this;
  }
  equals(e) {
    return e.x === this.x && e.y === this.y;
  }
  fromArray(e, t = 0) {
    return this.x = e[t], this.y = e[t + 1], this;
  }
  toArray(e = [], t = 0) {
    return e[t] = this.x, e[t + 1] = this.y, e;
  }
  fromBufferAttribute(e, t) {
    return this.x = e.getX(t), this.y = e.getY(t), this;
  }
  rotateAround(e, t) {
    const n = Math.cos(t), o = Math.sin(t), s = this.x - e.x, r = this.y - e.y;
    return this.x = s * n - r * o + e.x, this.y = s * o + r * n + e.y, this;
  }
  random() {
    return this.x = Math.random(), this.y = Math.random(), this;
  }
  *[Symbol.iterator]() {
    yield this.x, yield this.y;
  }
}
class Ke {
  constructor(e, t, n, o, s, r, a, l, c) {
    Ke.prototype.isMatrix3 = !0, this.elements = [
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1
    ], e !== void 0 && this.set(e, t, n, o, s, r, a, l, c);
  }
  set(e, t, n, o, s, r, a, l, c) {
    const h = this.elements;
    return h[0] = e, h[1] = o, h[2] = a, h[3] = t, h[4] = s, h[5] = l, h[6] = n, h[7] = r, h[8] = c, this;
  }
  identity() {
    return this.set(
      1,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      1
    ), this;
  }
  copy(e) {
    const t = this.elements, n = e.elements;
    return t[0] = n[0], t[1] = n[1], t[2] = n[2], t[3] = n[3], t[4] = n[4], t[5] = n[5], t[6] = n[6], t[7] = n[7], t[8] = n[8], this;
  }
  extractBasis(e, t, n) {
    return e.setFromMatrix3Column(this, 0), t.setFromMatrix3Column(this, 1), n.setFromMatrix3Column(this, 2), this;
  }
  setFromMatrix4(e) {
    const t = e.elements;
    return this.set(
      t[0],
      t[4],
      t[8],
      t[1],
      t[5],
      t[9],
      t[2],
      t[6],
      t[10]
    ), this;
  }
  multiply(e) {
    return this.multiplyMatrices(this, e);
  }
  premultiply(e) {
    return this.multiplyMatrices(e, this);
  }
  multiplyMatrices(e, t) {
    const n = e.elements, o = t.elements, s = this.elements, r = n[0], a = n[3], l = n[6], c = n[1], h = n[4], d = n[7], u = n[2], m = n[5], _ = n[8], g = o[0], p = o[3], f = o[6], y = o[1], v = o[4], b = o[7], A = o[2], E = o[5], T = o[8];
    return s[0] = r * g + a * y + l * A, s[3] = r * p + a * v + l * E, s[6] = r * f + a * b + l * T, s[1] = c * g + h * y + d * A, s[4] = c * p + h * v + d * E, s[7] = c * f + h * b + d * T, s[2] = u * g + m * y + _ * A, s[5] = u * p + m * v + _ * E, s[8] = u * f + m * b + _ * T, this;
  }
  multiplyScalar(e) {
    const t = this.elements;
    return t[0] *= e, t[3] *= e, t[6] *= e, t[1] *= e, t[4] *= e, t[7] *= e, t[2] *= e, t[5] *= e, t[8] *= e, this;
  }
  determinant() {
    const e = this.elements, t = e[0], n = e[1], o = e[2], s = e[3], r = e[4], a = e[5], l = e[6], c = e[7], h = e[8];
    return t * r * h - t * a * c - n * s * h + n * a * l + o * s * c - o * r * l;
  }
  invert() {
    const e = this.elements, t = e[0], n = e[1], o = e[2], s = e[3], r = e[4], a = e[5], l = e[6], c = e[7], h = e[8], d = h * r - a * c, u = a * l - h * s, m = c * s - r * l, _ = t * d + n * u + o * m;
    if (_ === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
    const g = 1 / _;
    return e[0] = d * g, e[1] = (o * c - h * n) * g, e[2] = (a * n - o * r) * g, e[3] = u * g, e[4] = (h * t - o * l) * g, e[5] = (o * s - a * t) * g, e[6] = m * g, e[7] = (n * l - c * t) * g, e[8] = (r * t - n * s) * g, this;
  }
  transpose() {
    let e;
    const t = this.elements;
    return e = t[1], t[1] = t[3], t[3] = e, e = t[2], t[2] = t[6], t[6] = e, e = t[5], t[5] = t[7], t[7] = e, this;
  }
  getNormalMatrix(e) {
    return this.setFromMatrix4(e).invert().transpose();
  }
  transposeIntoArray(e) {
    const t = this.elements;
    return e[0] = t[0], e[1] = t[3], e[2] = t[6], e[3] = t[1], e[4] = t[4], e[5] = t[7], e[6] = t[2], e[7] = t[5], e[8] = t[8], this;
  }
  setUvTransform(e, t, n, o, s, r, a) {
    const l = Math.cos(s), c = Math.sin(s);
    return this.set(
      n * l,
      n * c,
      -n * (l * r + c * a) + r + e,
      -o * c,
      o * l,
      -o * (-c * r + l * a) + a + t,
      0,
      0,
      1
    ), this;
  }
  //
  scale(e, t) {
    return this.premultiply(ys.makeScale(e, t)), this;
  }
  rotate(e) {
    return this.premultiply(ys.makeRotation(-e)), this;
  }
  translate(e, t) {
    return this.premultiply(ys.makeTranslation(e, t)), this;
  }
  // for 2D Transforms
  makeTranslation(e, t) {
    return e.isVector2 ? this.set(
      1,
      0,
      e.x,
      0,
      1,
      e.y,
      0,
      0,
      1
    ) : this.set(
      1,
      0,
      e,
      0,
      1,
      t,
      0,
      0,
      1
    ), this;
  }
  makeRotation(e) {
    const t = Math.cos(e), n = Math.sin(e);
    return this.set(
      t,
      -n,
      0,
      n,
      t,
      0,
      0,
      0,
      1
    ), this;
  }
  makeScale(e, t) {
    return this.set(
      e,
      0,
      0,
      0,
      t,
      0,
      0,
      0,
      1
    ), this;
  }
  //
  equals(e) {
    const t = this.elements, n = e.elements;
    for (let o = 0; o < 9; o++)
      if (t[o] !== n[o]) return !1;
    return !0;
  }
  fromArray(e, t = 0) {
    for (let n = 0; n < 9; n++)
      this.elements[n] = e[n + t];
    return this;
  }
  toArray(e = [], t = 0) {
    const n = this.elements;
    return e[t] = n[0], e[t + 1] = n[1], e[t + 2] = n[2], e[t + 3] = n[3], e[t + 4] = n[4], e[t + 5] = n[5], e[t + 6] = n[6], e[t + 7] = n[7], e[t + 8] = n[8], e;
  }
  clone() {
    return new this.constructor().fromArray(this.elements);
  }
}
const ys = /* @__PURE__ */ new Ke();
function Sc(i) {
  for (let e = i.length - 1; e >= 0; --e)
    if (i[e] >= 65535) return !0;
  return !1;
}
function vo(i) {
  return document.createElementNS("http://www.w3.org/1999/xhtml", i);
}
function ih() {
  const i = vo("canvas");
  return i.style.display = "block", i;
}
const Ia = {};
function go(i) {
  i in Ia || (Ia[i] = !0, console.warn(i));
}
function oh(i, e, t) {
  return new Promise(function(n, o) {
    function s() {
      switch (i.clientWaitSync(e, i.SYNC_FLUSH_COMMANDS_BIT, 0)) {
        case i.WAIT_FAILED:
          o();
          break;
        case i.TIMEOUT_EXPIRED:
          setTimeout(s, t);
          break;
        default:
          n();
      }
    }
    setTimeout(s, t);
  });
}
function sh(i) {
  const e = i.elements;
  e[2] = 0.5 * e[2] + 0.5 * e[3], e[6] = 0.5 * e[6] + 0.5 * e[7], e[10] = 0.5 * e[10] + 0.5 * e[11], e[14] = 0.5 * e[14] + 0.5 * e[15];
}
function rh(i) {
  const e = i.elements;
  e[11] === -1 ? (e[10] = -e[10] - 1, e[14] = -e[14]) : (e[10] = -e[10], e[14] = -e[14] + 1);
}
const st = {
  enabled: !0,
  workingColorSpace: to,
  /**
   * Implementations of supported color spaces.
   *
   * Required:
   *	- primaries: chromaticity coordinates [ rx ry gx gy bx by ]
   *	- whitePoint: reference white [ x y ]
   *	- transfer: transfer function (pre-defined)
   *	- toXYZ: Matrix3 RGB to XYZ transform
   *	- fromXYZ: Matrix3 XYZ to RGB transform
   *	- luminanceCoefficients: RGB luminance coefficients
   *
   * Optional:
   *  - outputColorSpaceConfig: { drawingBufferColorSpace: ColorSpace }
   *  - workingColorSpaceConfig: { unpackColorSpace: ColorSpace }
   *
   * Reference:
   * - https://www.russellcottrell.com/photo/matrixCalculator.htm
   */
  spaces: {},
  convert: function(i, e, t) {
    return this.enabled === !1 || e === t || !e || !t || (this.spaces[e].transfer === dt && (i.r = Cn(i.r), i.g = Cn(i.g), i.b = Cn(i.b)), this.spaces[e].primaries !== this.spaces[t].primaries && (i.applyMatrix3(this.spaces[e].toXYZ), i.applyMatrix3(this.spaces[t].fromXYZ)), this.spaces[t].transfer === dt && (i.r = $i(i.r), i.g = $i(i.g), i.b = $i(i.b))), i;
  },
  fromWorkingColorSpace: function(i, e) {
    return this.convert(i, this.workingColorSpace, e);
  },
  toWorkingColorSpace: function(i, e) {
    return this.convert(i, e, this.workingColorSpace);
  },
  getPrimaries: function(i) {
    return this.spaces[i].primaries;
  },
  getTransfer: function(i) {
    return i === Gn ? ps : this.spaces[i].transfer;
  },
  getLuminanceCoefficients: function(i, e = this.workingColorSpace) {
    return i.fromArray(this.spaces[e].luminanceCoefficients);
  },
  define: function(i) {
    Object.assign(this.spaces, i);
  },
  // Internal APIs
  _getMatrix: function(i, e, t) {
    return i.copy(this.spaces[e].toXYZ).multiply(this.spaces[t].fromXYZ);
  },
  _getDrawingBufferColorSpace: function(i) {
    return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace;
  },
  _getUnpackColorSpace: function(i = this.workingColorSpace) {
    return this.spaces[i].workingColorSpaceConfig.unpackColorSpace;
  }
};
function Cn(i) {
  return i < 0.04045 ? i * 0.0773993808 : Math.pow(i * 0.9478672986 + 0.0521327014, 2.4);
}
function $i(i) {
  return i < 31308e-7 ? i * 12.92 : 1.055 * Math.pow(i, 0.41666) - 0.055;
}
const Ua = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06], Na = [0.2126, 0.7152, 0.0722], Oa = [0.3127, 0.329], ka = /* @__PURE__ */ new Ke().set(
  0.4123908,
  0.3575843,
  0.1804808,
  0.212639,
  0.7151687,
  0.0721923,
  0.0193308,
  0.1191948,
  0.9505322
), Fa = /* @__PURE__ */ new Ke().set(
  3.2409699,
  -1.5373832,
  -0.4986108,
  -0.9692436,
  1.8759675,
  0.0415551,
  0.0556301,
  -0.203977,
  1.0569715
);
st.define({
  [to]: {
    primaries: Ua,
    whitePoint: Oa,
    transfer: ps,
    toXYZ: ka,
    fromXYZ: Fa,
    luminanceCoefficients: Na,
    workingColorSpaceConfig: { unpackColorSpace: Ut },
    outputColorSpaceConfig: { drawingBufferColorSpace: Ut }
  },
  [Ut]: {
    primaries: Ua,
    whitePoint: Oa,
    transfer: dt,
    toXYZ: ka,
    fromXYZ: Fa,
    luminanceCoefficients: Na,
    outputColorSpaceConfig: { drawingBufferColorSpace: Ut }
  }
});
let bi;
class ah {
  static getDataURL(e) {
    if (/^data:/i.test(e.src) || typeof HTMLCanvasElement > "u")
      return e.src;
    let t;
    if (e instanceof HTMLCanvasElement)
      t = e;
    else {
      bi === void 0 && (bi = vo("canvas")), bi.width = e.width, bi.height = e.height;
      const n = bi.getContext("2d");
      e instanceof ImageData ? n.putImageData(e, 0, 0) : n.drawImage(e, 0, 0, e.width, e.height), t = bi;
    }
    return t.width > 2048 || t.height > 2048 ? (console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons", e), t.toDataURL("image/jpeg", 0.6)) : t.toDataURL("image/png");
  }
  static sRGBToLinear(e) {
    if (typeof HTMLImageElement < "u" && e instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && e instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && e instanceof ImageBitmap) {
      const t = vo("canvas");
      t.width = e.width, t.height = e.height;
      const n = t.getContext("2d");
      n.drawImage(e, 0, 0, e.width, e.height);
      const o = n.getImageData(0, 0, e.width, e.height), s = o.data;
      for (let r = 0; r < s.length; r++)
        s[r] = Cn(s[r] / 255) * 255;
      return n.putImageData(o, 0, 0), t;
    } else if (e.data) {
      const t = e.data.slice(0);
      for (let n = 0; n < t.length; n++)
        t instanceof Uint8Array || t instanceof Uint8ClampedArray ? t[n] = Math.floor(Cn(t[n] / 255) * 255) : t[n] = Cn(t[n]);
      return {
        data: t,
        width: e.width,
        height: e.height
      };
    } else
      return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."), e;
  }
}
let lh = 0;
class wc {
  constructor(e = null) {
    this.isSource = !0, Object.defineProperty(this, "id", { value: lh++ }), this.uuid = Mo(), this.data = e, this.dataReady = !0, this.version = 0;
  }
  set needsUpdate(e) {
    e === !0 && this.version++;
  }
  toJSON(e) {
    const t = e === void 0 || typeof e == "string";
    if (!t && e.images[this.uuid] !== void 0)
      return e.images[this.uuid];
    const n = {
      uuid: this.uuid,
      url: ""
    }, o = this.data;
    if (o !== null) {
      let s;
      if (Array.isArray(o)) {
        s = [];
        for (let r = 0, a = o.length; r < a; r++)
          o[r].isDataTexture ? s.push(Ms(o[r].image)) : s.push(Ms(o[r]));
      } else
        s = Ms(o);
      n.url = s;
    }
    return t || (e.images[this.uuid] = n), n;
  }
}
function Ms(i) {
  return typeof HTMLImageElement < "u" && i instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && i instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && i instanceof ImageBitmap ? ah.getDataURL(i) : i.data ? {
    data: Array.from(i.data),
    width: i.width,
    height: i.height,
    type: i.data.constructor.name
  } : (console.warn("THREE.Texture: Unable to serialize Texture."), {});
}
let ch = 0;
class Ct extends gi {
  constructor(e = Ct.DEFAULT_IMAGE, t = Ct.DEFAULT_MAPPING, n = ai, o = ai, s = fn, r = li, a = Gt, l = gn, c = Ct.DEFAULT_ANISOTROPY, h = Gn) {
    super(), this.isTexture = !0, Object.defineProperty(this, "id", { value: ch++ }), this.uuid = Mo(), this.name = "", this.source = new wc(e), this.mipmaps = [], this.mapping = t, this.channel = 0, this.wrapS = n, this.wrapT = o, this.magFilter = s, this.minFilter = r, this.anisotropy = c, this.format = a, this.internalFormat = null, this.type = l, this.offset = new Ye(0, 0), this.repeat = new Ye(1, 1), this.center = new Ye(0, 0), this.rotation = 0, this.matrixAutoUpdate = !0, this.matrix = new Ke(), this.generateMipmaps = !0, this.premultiplyAlpha = !1, this.flipY = !0, this.unpackAlignment = 4, this.colorSpace = h, this.userData = {}, this.version = 0, this.onUpdate = null, this.isRenderTargetTexture = !1, this.pmremVersion = 0;
  }
  get image() {
    return this.source.data;
  }
  set image(e = null) {
    this.source.data = e;
  }
  updateMatrix() {
    this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(e) {
    return this.name = e.name, this.source = e.source, this.mipmaps = e.mipmaps.slice(0), this.mapping = e.mapping, this.channel = e.channel, this.wrapS = e.wrapS, this.wrapT = e.wrapT, this.magFilter = e.magFilter, this.minFilter = e.minFilter, this.anisotropy = e.anisotropy, this.format = e.format, this.internalFormat = e.internalFormat, this.type = e.type, this.offset.copy(e.offset), this.repeat.copy(e.repeat), this.center.copy(e.center), this.rotation = e.rotation, this.matrixAutoUpdate = e.matrixAutoUpdate, this.matrix.copy(e.matrix), this.generateMipmaps = e.generateMipmaps, this.premultiplyAlpha = e.premultiplyAlpha, this.flipY = e.flipY, this.unpackAlignment = e.unpackAlignment, this.colorSpace = e.colorSpace, this.userData = JSON.parse(JSON.stringify(e.userData)), this.needsUpdate = !0, this;
  }
  toJSON(e) {
    const t = e === void 0 || typeof e == "string";
    if (!t && e.textures[this.uuid] !== void 0)
      return e.textures[this.uuid];
    const n = {
      metadata: {
        version: 4.6,
        type: "Texture",
        generator: "Texture.toJSON"
      },
      uuid: this.uuid,
      name: this.name,
      image: this.source.toJSON(e).uuid,
      mapping: this.mapping,
      channel: this.channel,
      repeat: [this.repeat.x, this.repeat.y],
      offset: [this.offset.x, this.offset.y],
      center: [this.center.x, this.center.y],
      rotation: this.rotation,
      wrap: [this.wrapS, this.wrapT],
      format: this.format,
      internalFormat: this.internalFormat,
      type: this.type,
      colorSpace: this.colorSpace,
      minFilter: this.minFilter,
      magFilter: this.magFilter,
      anisotropy: this.anisotropy,
      flipY: this.flipY,
      generateMipmaps: this.generateMipmaps,
      premultiplyAlpha: this.premultiplyAlpha,
      unpackAlignment: this.unpackAlignment
    };
    return Object.keys(this.userData).length > 0 && (n.userData = this.userData), t || (e.textures[this.uuid] = n), n;
  }
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
  transformUv(e) {
    if (this.mapping !== hc) return e;
    if (e.applyMatrix3(this.matrix), e.x < 0 || e.x > 1)
      switch (this.wrapS) {
        case br:
          e.x = e.x - Math.floor(e.x);
          break;
        case ai:
          e.x = e.x < 0 ? 0 : 1;
          break;
        case vr:
          Math.abs(Math.floor(e.x) % 2) === 1 ? e.x = Math.ceil(e.x) - e.x : e.x = e.x - Math.floor(e.x);
          break;
      }
    if (e.y < 0 || e.y > 1)
      switch (this.wrapT) {
        case br:
          e.y = e.y - Math.floor(e.y);
          break;
        case ai:
          e.y = e.y < 0 ? 0 : 1;
          break;
        case vr:
          Math.abs(Math.floor(e.y) % 2) === 1 ? e.y = Math.ceil(e.y) - e.y : e.y = e.y - Math.floor(e.y);
          break;
      }
    return this.flipY && (e.y = 1 - e.y), e;
  }
  set needsUpdate(e) {
    e === !0 && (this.version++, this.source.needsUpdate = !0);
  }
  set needsPMREMUpdate(e) {
    e === !0 && this.pmremVersion++;
  }
}
Ct.DEFAULT_IMAGE = null;
Ct.DEFAULT_MAPPING = hc;
Ct.DEFAULT_ANISOTROPY = 1;
class ft {
  constructor(e = 0, t = 0, n = 0, o = 1) {
    ft.prototype.isVector4 = !0, this.x = e, this.y = t, this.z = n, this.w = o;
  }
  get width() {
    return this.z;
  }
  set width(e) {
    this.z = e;
  }
  get height() {
    return this.w;
  }
  set height(e) {
    this.w = e;
  }
  set(e, t, n, o) {
    return this.x = e, this.y = t, this.z = n, this.w = o, this;
  }
  setScalar(e) {
    return this.x = e, this.y = e, this.z = e, this.w = e, this;
  }
  setX(e) {
    return this.x = e, this;
  }
  setY(e) {
    return this.y = e, this;
  }
  setZ(e) {
    return this.z = e, this;
  }
  setW(e) {
    return this.w = e, this;
  }
  setComponent(e, t) {
    switch (e) {
      case 0:
        this.x = t;
        break;
      case 1:
        this.y = t;
        break;
      case 2:
        this.z = t;
        break;
      case 3:
        this.w = t;
        break;
      default:
        throw new Error("index is out of range: " + e);
    }
    return this;
  }
  getComponent(e) {
    switch (e) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      case 2:
        return this.z;
      case 3:
        return this.w;
      default:
        throw new Error("index is out of range: " + e);
    }
  }
  clone() {
    return new this.constructor(this.x, this.y, this.z, this.w);
  }
  copy(e) {
    return this.x = e.x, this.y = e.y, this.z = e.z, this.w = e.w !== void 0 ? e.w : 1, this;
  }
  add(e) {
    return this.x += e.x, this.y += e.y, this.z += e.z, this.w += e.w, this;
  }
  addScalar(e) {
    return this.x += e, this.y += e, this.z += e, this.w += e, this;
  }
  addVectors(e, t) {
    return this.x = e.x + t.x, this.y = e.y + t.y, this.z = e.z + t.z, this.w = e.w + t.w, this;
  }
  addScaledVector(e, t) {
    return this.x += e.x * t, this.y += e.y * t, this.z += e.z * t, this.w += e.w * t, this;
  }
  sub(e) {
    return this.x -= e.x, this.y -= e.y, this.z -= e.z, this.w -= e.w, this;
  }
  subScalar(e) {
    return this.x -= e, this.y -= e, this.z -= e, this.w -= e, this;
  }
  subVectors(e, t) {
    return this.x = e.x - t.x, this.y = e.y - t.y, this.z = e.z - t.z, this.w = e.w - t.w, this;
  }
  multiply(e) {
    return this.x *= e.x, this.y *= e.y, this.z *= e.z, this.w *= e.w, this;
  }
  multiplyScalar(e) {
    return this.x *= e, this.y *= e, this.z *= e, this.w *= e, this;
  }
  applyMatrix4(e) {
    const t = this.x, n = this.y, o = this.z, s = this.w, r = e.elements;
    return this.x = r[0] * t + r[4] * n + r[8] * o + r[12] * s, this.y = r[1] * t + r[5] * n + r[9] * o + r[13] * s, this.z = r[2] * t + r[6] * n + r[10] * o + r[14] * s, this.w = r[3] * t + r[7] * n + r[11] * o + r[15] * s, this;
  }
  divide(e) {
    return this.x /= e.x, this.y /= e.y, this.z /= e.z, this.w /= e.w, this;
  }
  divideScalar(e) {
    return this.multiplyScalar(1 / e);
  }
  setAxisAngleFromQuaternion(e) {
    this.w = 2 * Math.acos(e.w);
    const t = Math.sqrt(1 - e.w * e.w);
    return t < 1e-4 ? (this.x = 1, this.y = 0, this.z = 0) : (this.x = e.x / t, this.y = e.y / t, this.z = e.z / t), this;
  }
  setAxisAngleFromRotationMatrix(e) {
    let t, n, o, s;
    const l = e.elements, c = l[0], h = l[4], d = l[8], u = l[1], m = l[5], _ = l[9], g = l[2], p = l[6], f = l[10];
    if (Math.abs(h - u) < 0.01 && Math.abs(d - g) < 0.01 && Math.abs(_ - p) < 0.01) {
      if (Math.abs(h + u) < 0.1 && Math.abs(d + g) < 0.1 && Math.abs(_ + p) < 0.1 && Math.abs(c + m + f - 3) < 0.1)
        return this.set(1, 0, 0, 0), this;
      t = Math.PI;
      const v = (c + 1) / 2, b = (m + 1) / 2, A = (f + 1) / 2, E = (h + u) / 4, T = (d + g) / 4, C = (_ + p) / 4;
      return v > b && v > A ? v < 0.01 ? (n = 0, o = 0.707106781, s = 0.707106781) : (n = Math.sqrt(v), o = E / n, s = T / n) : b > A ? b < 0.01 ? (n = 0.707106781, o = 0, s = 0.707106781) : (o = Math.sqrt(b), n = E / o, s = C / o) : A < 0.01 ? (n = 0.707106781, o = 0.707106781, s = 0) : (s = Math.sqrt(A), n = T / s, o = C / s), this.set(n, o, s, t), this;
    }
    let y = Math.sqrt((p - _) * (p - _) + (d - g) * (d - g) + (u - h) * (u - h));
    return Math.abs(y) < 1e-3 && (y = 1), this.x = (p - _) / y, this.y = (d - g) / y, this.z = (u - h) / y, this.w = Math.acos((c + m + f - 1) / 2), this;
  }
  setFromMatrixPosition(e) {
    const t = e.elements;
    return this.x = t[12], this.y = t[13], this.z = t[14], this.w = t[15], this;
  }
  min(e) {
    return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this.z = Math.min(this.z, e.z), this.w = Math.min(this.w, e.w), this;
  }
  max(e) {
    return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this.z = Math.max(this.z, e.z), this.w = Math.max(this.w, e.w), this;
  }
  clamp(e, t) {
    return this.x = Math.max(e.x, Math.min(t.x, this.x)), this.y = Math.max(e.y, Math.min(t.y, this.y)), this.z = Math.max(e.z, Math.min(t.z, this.z)), this.w = Math.max(e.w, Math.min(t.w, this.w)), this;
  }
  clampScalar(e, t) {
    return this.x = Math.max(e, Math.min(t, this.x)), this.y = Math.max(e, Math.min(t, this.y)), this.z = Math.max(e, Math.min(t, this.z)), this.w = Math.max(e, Math.min(t, this.w)), this;
  }
  clampLength(e, t) {
    const n = this.length();
    return this.divideScalar(n || 1).multiplyScalar(Math.max(e, Math.min(t, n)));
  }
  floor() {
    return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this.w = Math.floor(this.w), this;
  }
  ceil() {
    return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this.w = Math.ceil(this.w), this;
  }
  round() {
    return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this.w = Math.round(this.w), this;
  }
  roundToZero() {
    return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this.w = Math.trunc(this.w), this;
  }
  negate() {
    return this.x = -this.x, this.y = -this.y, this.z = -this.z, this.w = -this.w, this;
  }
  dot(e) {
    return this.x * e.x + this.y * e.y + this.z * e.z + this.w * e.w;
  }
  lengthSq() {
    return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
  }
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
  }
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
  }
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  setLength(e) {
    return this.normalize().multiplyScalar(e);
  }
  lerp(e, t) {
    return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this.z += (e.z - this.z) * t, this.w += (e.w - this.w) * t, this;
  }
  lerpVectors(e, t, n) {
    return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this.z = e.z + (t.z - e.z) * n, this.w = e.w + (t.w - e.w) * n, this;
  }
  equals(e) {
    return e.x === this.x && e.y === this.y && e.z === this.z && e.w === this.w;
  }
  fromArray(e, t = 0) {
    return this.x = e[t], this.y = e[t + 1], this.z = e[t + 2], this.w = e[t + 3], this;
  }
  toArray(e = [], t = 0) {
    return e[t] = this.x, e[t + 1] = this.y, e[t + 2] = this.z, e[t + 3] = this.w, e;
  }
  fromBufferAttribute(e, t) {
    return this.x = e.getX(t), this.y = e.getY(t), this.z = e.getZ(t), this.w = e.getW(t), this;
  }
  random() {
    return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this.w = Math.random(), this;
  }
  *[Symbol.iterator]() {
    yield this.x, yield this.y, yield this.z, yield this.w;
  }
}
class hh extends gi {
  constructor(e = 1, t = 1, n = {}) {
    super(), this.isRenderTarget = !0, this.width = e, this.height = t, this.depth = 1, this.scissor = new ft(0, 0, e, t), this.scissorTest = !1, this.viewport = new ft(0, 0, e, t);
    const o = { width: e, height: t, depth: 1 };
    n = Object.assign({
      generateMipmaps: !1,
      internalFormat: null,
      minFilter: fn,
      depthBuffer: !0,
      stencilBuffer: !1,
      resolveDepthBuffer: !0,
      resolveStencilBuffer: !0,
      depthTexture: null,
      samples: 0,
      count: 1
    }, n);
    const s = new Ct(o, n.mapping, n.wrapS, n.wrapT, n.magFilter, n.minFilter, n.format, n.type, n.anisotropy, n.colorSpace);
    s.flipY = !1, s.generateMipmaps = n.generateMipmaps, s.internalFormat = n.internalFormat, this.textures = [];
    const r = n.count;
    for (let a = 0; a < r; a++)
      this.textures[a] = s.clone(), this.textures[a].isRenderTargetTexture = !0;
    this.depthBuffer = n.depthBuffer, this.stencilBuffer = n.stencilBuffer, this.resolveDepthBuffer = n.resolveDepthBuffer, this.resolveStencilBuffer = n.resolveStencilBuffer, this.depthTexture = n.depthTexture, this.samples = n.samples;
  }
  get texture() {
    return this.textures[0];
  }
  set texture(e) {
    this.textures[0] = e;
  }
  setSize(e, t, n = 1) {
    if (this.width !== e || this.height !== t || this.depth !== n) {
      this.width = e, this.height = t, this.depth = n;
      for (let o = 0, s = this.textures.length; o < s; o++)
        this.textures[o].image.width = e, this.textures[o].image.height = t, this.textures[o].image.depth = n;
      this.dispose();
    }
    this.viewport.set(0, 0, e, t), this.scissor.set(0, 0, e, t);
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(e) {
    this.width = e.width, this.height = e.height, this.depth = e.depth, this.scissor.copy(e.scissor), this.scissorTest = e.scissorTest, this.viewport.copy(e.viewport), this.textures.length = 0;
    for (let n = 0, o = e.textures.length; n < o; n++)
      this.textures[n] = e.textures[n].clone(), this.textures[n].isRenderTargetTexture = !0;
    const t = Object.assign({}, e.texture.image);
    return this.texture.source = new wc(t), this.depthBuffer = e.depthBuffer, this.stencilBuffer = e.stencilBuffer, this.resolveDepthBuffer = e.resolveDepthBuffer, this.resolveStencilBuffer = e.resolveStencilBuffer, e.depthTexture !== null && (this.depthTexture = e.depthTexture.clone()), this.samples = e.samples, this;
  }
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
}
class ui extends hh {
  constructor(e = 1, t = 1, n = {}) {
    super(e, t, n), this.isWebGLRenderTarget = !0;
  }
}
class Ec extends Ct {
  constructor(e = null, t = 1, n = 1, o = 1) {
    super(null), this.isDataArrayTexture = !0, this.image = { data: e, width: t, height: n, depth: o }, this.magFilter = Kt, this.minFilter = Kt, this.wrapR = ai, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1, this.layerUpdates = /* @__PURE__ */ new Set();
  }
  addLayerUpdate(e) {
    this.layerUpdates.add(e);
  }
  clearLayerUpdates() {
    this.layerUpdates.clear();
  }
}
class dh extends Ct {
  constructor(e = null, t = 1, n = 1, o = 1) {
    super(null), this.isData3DTexture = !0, this.image = { data: e, width: t, height: n, depth: o }, this.magFilter = Kt, this.minFilter = Kt, this.wrapR = ai, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
  }
}
class fi {
  constructor(e = 0, t = 0, n = 0, o = 1) {
    this.isQuaternion = !0, this._x = e, this._y = t, this._z = n, this._w = o;
  }
  static slerpFlat(e, t, n, o, s, r, a) {
    let l = n[o + 0], c = n[o + 1], h = n[o + 2], d = n[o + 3];
    const u = s[r + 0], m = s[r + 1], _ = s[r + 2], g = s[r + 3];
    if (a === 0) {
      e[t + 0] = l, e[t + 1] = c, e[t + 2] = h, e[t + 3] = d;
      return;
    }
    if (a === 1) {
      e[t + 0] = u, e[t + 1] = m, e[t + 2] = _, e[t + 3] = g;
      return;
    }
    if (d !== g || l !== u || c !== m || h !== _) {
      let p = 1 - a;
      const f = l * u + c * m + h * _ + d * g, y = f >= 0 ? 1 : -1, v = 1 - f * f;
      if (v > Number.EPSILON) {
        const A = Math.sqrt(v), E = Math.atan2(A, f * y);
        p = Math.sin(p * E) / A, a = Math.sin(a * E) / A;
      }
      const b = a * y;
      if (l = l * p + u * b, c = c * p + m * b, h = h * p + _ * b, d = d * p + g * b, p === 1 - a) {
        const A = 1 / Math.sqrt(l * l + c * c + h * h + d * d);
        l *= A, c *= A, h *= A, d *= A;
      }
    }
    e[t] = l, e[t + 1] = c, e[t + 2] = h, e[t + 3] = d;
  }
  static multiplyQuaternionsFlat(e, t, n, o, s, r) {
    const a = n[o], l = n[o + 1], c = n[o + 2], h = n[o + 3], d = s[r], u = s[r + 1], m = s[r + 2], _ = s[r + 3];
    return e[t] = a * _ + h * d + l * m - c * u, e[t + 1] = l * _ + h * u + c * d - a * m, e[t + 2] = c * _ + h * m + a * u - l * d, e[t + 3] = h * _ - a * d - l * u - c * m, e;
  }
  get x() {
    return this._x;
  }
  set x(e) {
    this._x = e, this._onChangeCallback();
  }
  get y() {
    return this._y;
  }
  set y(e) {
    this._y = e, this._onChangeCallback();
  }
  get z() {
    return this._z;
  }
  set z(e) {
    this._z = e, this._onChangeCallback();
  }
  get w() {
    return this._w;
  }
  set w(e) {
    this._w = e, this._onChangeCallback();
  }
  set(e, t, n, o) {
    return this._x = e, this._y = t, this._z = n, this._w = o, this._onChangeCallback(), this;
  }
  clone() {
    return new this.constructor(this._x, this._y, this._z, this._w);
  }
  copy(e) {
    return this._x = e.x, this._y = e.y, this._z = e.z, this._w = e.w, this._onChangeCallback(), this;
  }
  setFromEuler(e, t = !0) {
    const n = e._x, o = e._y, s = e._z, r = e._order, a = Math.cos, l = Math.sin, c = a(n / 2), h = a(o / 2), d = a(s / 2), u = l(n / 2), m = l(o / 2), _ = l(s / 2);
    switch (r) {
      case "XYZ":
        this._x = u * h * d + c * m * _, this._y = c * m * d - u * h * _, this._z = c * h * _ + u * m * d, this._w = c * h * d - u * m * _;
        break;
      case "YXZ":
        this._x = u * h * d + c * m * _, this._y = c * m * d - u * h * _, this._z = c * h * _ - u * m * d, this._w = c * h * d + u * m * _;
        break;
      case "ZXY":
        this._x = u * h * d - c * m * _, this._y = c * m * d + u * h * _, this._z = c * h * _ + u * m * d, this._w = c * h * d - u * m * _;
        break;
      case "ZYX":
        this._x = u * h * d - c * m * _, this._y = c * m * d + u * h * _, this._z = c * h * _ - u * m * d, this._w = c * h * d + u * m * _;
        break;
      case "YZX":
        this._x = u * h * d + c * m * _, this._y = c * m * d + u * h * _, this._z = c * h * _ - u * m * d, this._w = c * h * d - u * m * _;
        break;
      case "XZY":
        this._x = u * h * d - c * m * _, this._y = c * m * d - u * h * _, this._z = c * h * _ + u * m * d, this._w = c * h * d + u * m * _;
        break;
      default:
        console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: " + r);
    }
    return t === !0 && this._onChangeCallback(), this;
  }
  setFromAxisAngle(e, t) {
    const n = t / 2, o = Math.sin(n);
    return this._x = e.x * o, this._y = e.y * o, this._z = e.z * o, this._w = Math.cos(n), this._onChangeCallback(), this;
  }
  setFromRotationMatrix(e) {
    const t = e.elements, n = t[0], o = t[4], s = t[8], r = t[1], a = t[5], l = t[9], c = t[2], h = t[6], d = t[10], u = n + a + d;
    if (u > 0) {
      const m = 0.5 / Math.sqrt(u + 1);
      this._w = 0.25 / m, this._x = (h - l) * m, this._y = (s - c) * m, this._z = (r - o) * m;
    } else if (n > a && n > d) {
      const m = 2 * Math.sqrt(1 + n - a - d);
      this._w = (h - l) / m, this._x = 0.25 * m, this._y = (o + r) / m, this._z = (s + c) / m;
    } else if (a > d) {
      const m = 2 * Math.sqrt(1 + a - n - d);
      this._w = (s - c) / m, this._x = (o + r) / m, this._y = 0.25 * m, this._z = (l + h) / m;
    } else {
      const m = 2 * Math.sqrt(1 + d - n - a);
      this._w = (r - o) / m, this._x = (s + c) / m, this._y = (l + h) / m, this._z = 0.25 * m;
    }
    return this._onChangeCallback(), this;
  }
  setFromUnitVectors(e, t) {
    let n = e.dot(t) + 1;
    return n < Number.EPSILON ? (n = 0, Math.abs(e.x) > Math.abs(e.z) ? (this._x = -e.y, this._y = e.x, this._z = 0, this._w = n) : (this._x = 0, this._y = -e.z, this._z = e.y, this._w = n)) : (this._x = e.y * t.z - e.z * t.y, this._y = e.z * t.x - e.x * t.z, this._z = e.x * t.y - e.y * t.x, this._w = n), this.normalize();
  }
  angleTo(e) {
    return 2 * Math.acos(Math.abs(Nt(this.dot(e), -1, 1)));
  }
  rotateTowards(e, t) {
    const n = this.angleTo(e);
    if (n === 0) return this;
    const o = Math.min(1, t / n);
    return this.slerp(e, o), this;
  }
  identity() {
    return this.set(0, 0, 0, 1);
  }
  invert() {
    return this.conjugate();
  }
  conjugate() {
    return this._x *= -1, this._y *= -1, this._z *= -1, this._onChangeCallback(), this;
  }
  dot(e) {
    return this._x * e._x + this._y * e._y + this._z * e._z + this._w * e._w;
  }
  lengthSq() {
    return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
  }
  length() {
    return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
  }
  normalize() {
    let e = this.length();
    return e === 0 ? (this._x = 0, this._y = 0, this._z = 0, this._w = 1) : (e = 1 / e, this._x = this._x * e, this._y = this._y * e, this._z = this._z * e, this._w = this._w * e), this._onChangeCallback(), this;
  }
  multiply(e) {
    return this.multiplyQuaternions(this, e);
  }
  premultiply(e) {
    return this.multiplyQuaternions(e, this);
  }
  multiplyQuaternions(e, t) {
    const n = e._x, o = e._y, s = e._z, r = e._w, a = t._x, l = t._y, c = t._z, h = t._w;
    return this._x = n * h + r * a + o * c - s * l, this._y = o * h + r * l + s * a - n * c, this._z = s * h + r * c + n * l - o * a, this._w = r * h - n * a - o * l - s * c, this._onChangeCallback(), this;
  }
  slerp(e, t) {
    if (t === 0) return this;
    if (t === 1) return this.copy(e);
    const n = this._x, o = this._y, s = this._z, r = this._w;
    let a = r * e._w + n * e._x + o * e._y + s * e._z;
    if (a < 0 ? (this._w = -e._w, this._x = -e._x, this._y = -e._y, this._z = -e._z, a = -a) : this.copy(e), a >= 1)
      return this._w = r, this._x = n, this._y = o, this._z = s, this;
    const l = 1 - a * a;
    if (l <= Number.EPSILON) {
      const m = 1 - t;
      return this._w = m * r + t * this._w, this._x = m * n + t * this._x, this._y = m * o + t * this._y, this._z = m * s + t * this._z, this.normalize(), this;
    }
    const c = Math.sqrt(l), h = Math.atan2(c, a), d = Math.sin((1 - t) * h) / c, u = Math.sin(t * h) / c;
    return this._w = r * d + this._w * u, this._x = n * d + this._x * u, this._y = o * d + this._y * u, this._z = s * d + this._z * u, this._onChangeCallback(), this;
  }
  slerpQuaternions(e, t, n) {
    return this.copy(e).slerp(t, n);
  }
  random() {
    const e = 2 * Math.PI * Math.random(), t = 2 * Math.PI * Math.random(), n = Math.random(), o = Math.sqrt(1 - n), s = Math.sqrt(n);
    return this.set(
      o * Math.sin(e),
      o * Math.cos(e),
      s * Math.sin(t),
      s * Math.cos(t)
    );
  }
  equals(e) {
    return e._x === this._x && e._y === this._y && e._z === this._z && e._w === this._w;
  }
  fromArray(e, t = 0) {
    return this._x = e[t], this._y = e[t + 1], this._z = e[t + 2], this._w = e[t + 3], this._onChangeCallback(), this;
  }
  toArray(e = [], t = 0) {
    return e[t] = this._x, e[t + 1] = this._y, e[t + 2] = this._z, e[t + 3] = this._w, e;
  }
  fromBufferAttribute(e, t) {
    return this._x = e.getX(t), this._y = e.getY(t), this._z = e.getZ(t), this._w = e.getW(t), this._onChangeCallback(), this;
  }
  toJSON() {
    return this.toArray();
  }
  _onChange(e) {
    return this._onChangeCallback = e, this;
  }
  _onChangeCallback() {
  }
  *[Symbol.iterator]() {
    yield this._x, yield this._y, yield this._z, yield this._w;
  }
}
class V {
  constructor(e = 0, t = 0, n = 0) {
    V.prototype.isVector3 = !0, this.x = e, this.y = t, this.z = n;
  }
  set(e, t, n) {
    return n === void 0 && (n = this.z), this.x = e, this.y = t, this.z = n, this;
  }
  setScalar(e) {
    return this.x = e, this.y = e, this.z = e, this;
  }
  setX(e) {
    return this.x = e, this;
  }
  setY(e) {
    return this.y = e, this;
  }
  setZ(e) {
    return this.z = e, this;
  }
  setComponent(e, t) {
    switch (e) {
      case 0:
        this.x = t;
        break;
      case 1:
        this.y = t;
        break;
      case 2:
        this.z = t;
        break;
      default:
        throw new Error("index is out of range: " + e);
    }
    return this;
  }
  getComponent(e) {
    switch (e) {
      case 0:
        return this.x;
      case 1:
        return this.y;
      case 2:
        return this.z;
      default:
        throw new Error("index is out of range: " + e);
    }
  }
  clone() {
    return new this.constructor(this.x, this.y, this.z);
  }
  copy(e) {
    return this.x = e.x, this.y = e.y, this.z = e.z, this;
  }
  add(e) {
    return this.x += e.x, this.y += e.y, this.z += e.z, this;
  }
  addScalar(e) {
    return this.x += e, this.y += e, this.z += e, this;
  }
  addVectors(e, t) {
    return this.x = e.x + t.x, this.y = e.y + t.y, this.z = e.z + t.z, this;
  }
  addScaledVector(e, t) {
    return this.x += e.x * t, this.y += e.y * t, this.z += e.z * t, this;
  }
  sub(e) {
    return this.x -= e.x, this.y -= e.y, this.z -= e.z, this;
  }
  subScalar(e) {
    return this.x -= e, this.y -= e, this.z -= e, this;
  }
  subVectors(e, t) {
    return this.x = e.x - t.x, this.y = e.y - t.y, this.z = e.z - t.z, this;
  }
  multiply(e) {
    return this.x *= e.x, this.y *= e.y, this.z *= e.z, this;
  }
  multiplyScalar(e) {
    return this.x *= e, this.y *= e, this.z *= e, this;
  }
  multiplyVectors(e, t) {
    return this.x = e.x * t.x, this.y = e.y * t.y, this.z = e.z * t.z, this;
  }
  applyEuler(e) {
    return this.applyQuaternion(za.setFromEuler(e));
  }
  applyAxisAngle(e, t) {
    return this.applyQuaternion(za.setFromAxisAngle(e, t));
  }
  applyMatrix3(e) {
    const t = this.x, n = this.y, o = this.z, s = e.elements;
    return this.x = s[0] * t + s[3] * n + s[6] * o, this.y = s[1] * t + s[4] * n + s[7] * o, this.z = s[2] * t + s[5] * n + s[8] * o, this;
  }
  applyNormalMatrix(e) {
    return this.applyMatrix3(e).normalize();
  }
  applyMatrix4(e) {
    const t = this.x, n = this.y, o = this.z, s = e.elements, r = 1 / (s[3] * t + s[7] * n + s[11] * o + s[15]);
    return this.x = (s[0] * t + s[4] * n + s[8] * o + s[12]) * r, this.y = (s[1] * t + s[5] * n + s[9] * o + s[13]) * r, this.z = (s[2] * t + s[6] * n + s[10] * o + s[14]) * r, this;
  }
  applyQuaternion(e) {
    const t = this.x, n = this.y, o = this.z, s = e.x, r = e.y, a = e.z, l = e.w, c = 2 * (r * o - a * n), h = 2 * (a * t - s * o), d = 2 * (s * n - r * t);
    return this.x = t + l * c + r * d - a * h, this.y = n + l * h + a * c - s * d, this.z = o + l * d + s * h - r * c, this;
  }
  project(e) {
    return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix);
  }
  unproject(e) {
    return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld);
  }
  transformDirection(e) {
    const t = this.x, n = this.y, o = this.z, s = e.elements;
    return this.x = s[0] * t + s[4] * n + s[8] * o, this.y = s[1] * t + s[5] * n + s[9] * o, this.z = s[2] * t + s[6] * n + s[10] * o, this.normalize();
  }
  divide(e) {
    return this.x /= e.x, this.y /= e.y, this.z /= e.z, this;
  }
  divideScalar(e) {
    return this.multiplyScalar(1 / e);
  }
  min(e) {
    return this.x = Math.min(this.x, e.x), this.y = Math.min(this.y, e.y), this.z = Math.min(this.z, e.z), this;
  }
  max(e) {
    return this.x = Math.max(this.x, e.x), this.y = Math.max(this.y, e.y), this.z = Math.max(this.z, e.z), this;
  }
  clamp(e, t) {
    return this.x = Math.max(e.x, Math.min(t.x, this.x)), this.y = Math.max(e.y, Math.min(t.y, this.y)), this.z = Math.max(e.z, Math.min(t.z, this.z)), this;
  }
  clampScalar(e, t) {
    return this.x = Math.max(e, Math.min(t, this.x)), this.y = Math.max(e, Math.min(t, this.y)), this.z = Math.max(e, Math.min(t, this.z)), this;
  }
  clampLength(e, t) {
    const n = this.length();
    return this.divideScalar(n || 1).multiplyScalar(Math.max(e, Math.min(t, n)));
  }
  floor() {
    return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this;
  }
  ceil() {
    return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this;
  }
  round() {
    return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this;
  }
  roundToZero() {
    return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this;
  }
  negate() {
    return this.x = -this.x, this.y = -this.y, this.z = -this.z, this;
  }
  dot(e) {
    return this.x * e.x + this.y * e.y + this.z * e.z;
  }
  // TODO lengthSquared?
  lengthSq() {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  length() {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }
  manhattanLength() {
    return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
  }
  normalize() {
    return this.divideScalar(this.length() || 1);
  }
  setLength(e) {
    return this.normalize().multiplyScalar(e);
  }
  lerp(e, t) {
    return this.x += (e.x - this.x) * t, this.y += (e.y - this.y) * t, this.z += (e.z - this.z) * t, this;
  }
  lerpVectors(e, t, n) {
    return this.x = e.x + (t.x - e.x) * n, this.y = e.y + (t.y - e.y) * n, this.z = e.z + (t.z - e.z) * n, this;
  }
  cross(e) {
    return this.crossVectors(this, e);
  }
  crossVectors(e, t) {
    const n = e.x, o = e.y, s = e.z, r = t.x, a = t.y, l = t.z;
    return this.x = o * l - s * a, this.y = s * r - n * l, this.z = n * a - o * r, this;
  }
  projectOnVector(e) {
    const t = e.lengthSq();
    if (t === 0) return this.set(0, 0, 0);
    const n = e.dot(this) / t;
    return this.copy(e).multiplyScalar(n);
  }
  projectOnPlane(e) {
    return Ss.copy(this).projectOnVector(e), this.sub(Ss);
  }
  reflect(e) {
    return this.sub(Ss.copy(e).multiplyScalar(2 * this.dot(e)));
  }
  angleTo(e) {
    const t = Math.sqrt(this.lengthSq() * e.lengthSq());
    if (t === 0) return Math.PI / 2;
    const n = this.dot(e) / t;
    return Math.acos(Nt(n, -1, 1));
  }
  distanceTo(e) {
    return Math.sqrt(this.distanceToSquared(e));
  }
  distanceToSquared(e) {
    const t = this.x - e.x, n = this.y - e.y, o = this.z - e.z;
    return t * t + n * n + o * o;
  }
  manhattanDistanceTo(e) {
    return Math.abs(this.x - e.x) + Math.abs(this.y - e.y) + Math.abs(this.z - e.z);
  }
  setFromSpherical(e) {
    return this.setFromSphericalCoords(e.radius, e.phi, e.theta);
  }
  setFromSphericalCoords(e, t, n) {
    const o = Math.sin(t) * e;
    return this.x = o * Math.sin(n), this.y = Math.cos(t) * e, this.z = o * Math.cos(n), this;
  }
  setFromCylindrical(e) {
    return this.setFromCylindricalCoords(e.radius, e.theta, e.y);
  }
  setFromCylindricalCoords(e, t, n) {
    return this.x = e * Math.sin(t), this.y = n, this.z = e * Math.cos(t), this;
  }
  setFromMatrixPosition(e) {
    const t = e.elements;
    return this.x = t[12], this.y = t[13], this.z = t[14], this;
  }
  setFromMatrixScale(e) {
    const t = this.setFromMatrixColumn(e, 0).length(), n = this.setFromMatrixColumn(e, 1).length(), o = this.setFromMatrixColumn(e, 2).length();
    return this.x = t, this.y = n, this.z = o, this;
  }
  setFromMatrixColumn(e, t) {
    return this.fromArray(e.elements, t * 4);
  }
  setFromMatrix3Column(e, t) {
    return this.fromArray(e.elements, t * 3);
  }
  setFromEuler(e) {
    return this.x = e._x, this.y = e._y, this.z = e._z, this;
  }
  setFromColor(e) {
    return this.x = e.r, this.y = e.g, this.z = e.b, this;
  }
  equals(e) {
    return e.x === this.x && e.y === this.y && e.z === this.z;
  }
  fromArray(e, t = 0) {
    return this.x = e[t], this.y = e[t + 1], this.z = e[t + 2], this;
  }
  toArray(e = [], t = 0) {
    return e[t] = this.x, e[t + 1] = this.y, e[t + 2] = this.z, e;
  }
  fromBufferAttribute(e, t) {
    return this.x = e.getX(t), this.y = e.getY(t), this.z = e.getZ(t), this;
  }
  random() {
    return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this;
  }
  randomDirection() {
    const e = Math.random() * Math.PI * 2, t = Math.random() * 2 - 1, n = Math.sqrt(1 - t * t);
    return this.x = n * Math.cos(e), this.y = t, this.z = n * Math.sin(e), this;
  }
  *[Symbol.iterator]() {
    yield this.x, yield this.y, yield this.z;
  }
}
const Ss = /* @__PURE__ */ new V(), za = /* @__PURE__ */ new fi();
class no {
  constructor(e = new V(1 / 0, 1 / 0, 1 / 0), t = new V(-1 / 0, -1 / 0, -1 / 0)) {
    this.isBox3 = !0, this.min = e, this.max = t;
  }
  set(e, t) {
    return this.min.copy(e), this.max.copy(t), this;
  }
  setFromArray(e) {
    this.makeEmpty();
    for (let t = 0, n = e.length; t < n; t += 3)
      this.expandByPoint(sn.fromArray(e, t));
    return this;
  }
  setFromBufferAttribute(e) {
    this.makeEmpty();
    for (let t = 0, n = e.count; t < n; t++)
      this.expandByPoint(sn.fromBufferAttribute(e, t));
    return this;
  }
  setFromPoints(e) {
    this.makeEmpty();
    for (let t = 0, n = e.length; t < n; t++)
      this.expandByPoint(e[t]);
    return this;
  }
  setFromCenterAndSize(e, t) {
    const n = sn.copy(t).multiplyScalar(0.5);
    return this.min.copy(e).sub(n), this.max.copy(e).add(n), this;
  }
  setFromObject(e, t = !1) {
    return this.makeEmpty(), this.expandByObject(e, t);
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(e) {
    return this.min.copy(e.min), this.max.copy(e.max), this;
  }
  makeEmpty() {
    return this.min.x = this.min.y = this.min.z = 1 / 0, this.max.x = this.max.y = this.max.z = -1 / 0, this;
  }
  isEmpty() {
    return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
  }
  getCenter(e) {
    return this.isEmpty() ? e.set(0, 0, 0) : e.addVectors(this.min, this.max).multiplyScalar(0.5);
  }
  getSize(e) {
    return this.isEmpty() ? e.set(0, 0, 0) : e.subVectors(this.max, this.min);
  }
  expandByPoint(e) {
    return this.min.min(e), this.max.max(e), this;
  }
  expandByVector(e) {
    return this.min.sub(e), this.max.add(e), this;
  }
  expandByScalar(e) {
    return this.min.addScalar(-e), this.max.addScalar(e), this;
  }
  expandByObject(e, t = !1) {
    e.updateWorldMatrix(!1, !1);
    const n = e.geometry;
    if (n !== void 0) {
      const s = n.getAttribute("position");
      if (t === !0 && s !== void 0 && e.isInstancedMesh !== !0)
        for (let r = 0, a = s.count; r < a; r++)
          e.isMesh === !0 ? e.getVertexPosition(r, sn) : sn.fromBufferAttribute(s, r), sn.applyMatrix4(e.matrixWorld), this.expandByPoint(sn);
      else
        e.boundingBox !== void 0 ? (e.boundingBox === null && e.computeBoundingBox(), Ao.copy(e.boundingBox)) : (n.boundingBox === null && n.computeBoundingBox(), Ao.copy(n.boundingBox)), Ao.applyMatrix4(e.matrixWorld), this.union(Ao);
    }
    const o = e.children;
    for (let s = 0, r = o.length; s < r; s++)
      this.expandByObject(o[s], t);
    return this;
  }
  containsPoint(e) {
    return e.x >= this.min.x && e.x <= this.max.x && e.y >= this.min.y && e.y <= this.max.y && e.z >= this.min.z && e.z <= this.max.z;
  }
  containsBox(e) {
    return this.min.x <= e.min.x && e.max.x <= this.max.x && this.min.y <= e.min.y && e.max.y <= this.max.y && this.min.z <= e.min.z && e.max.z <= this.max.z;
  }
  getParameter(e, t) {
    return t.set(
      (e.x - this.min.x) / (this.max.x - this.min.x),
      (e.y - this.min.y) / (this.max.y - this.min.y),
      (e.z - this.min.z) / (this.max.z - this.min.z)
    );
  }
  intersectsBox(e) {
    return e.max.x >= this.min.x && e.min.x <= this.max.x && e.max.y >= this.min.y && e.min.y <= this.max.y && e.max.z >= this.min.z && e.min.z <= this.max.z;
  }
  intersectsSphere(e) {
    return this.clampPoint(e.center, sn), sn.distanceToSquared(e.center) <= e.radius * e.radius;
  }
  intersectsPlane(e) {
    let t, n;
    return e.normal.x > 0 ? (t = e.normal.x * this.min.x, n = e.normal.x * this.max.x) : (t = e.normal.x * this.max.x, n = e.normal.x * this.min.x), e.normal.y > 0 ? (t += e.normal.y * this.min.y, n += e.normal.y * this.max.y) : (t += e.normal.y * this.max.y, n += e.normal.y * this.min.y), e.normal.z > 0 ? (t += e.normal.z * this.min.z, n += e.normal.z * this.max.z) : (t += e.normal.z * this.max.z, n += e.normal.z * this.min.z), t <= -e.constant && n >= -e.constant;
  }
  intersectsTriangle(e) {
    if (this.isEmpty())
      return !1;
    this.getCenter(co), Ro.subVectors(this.max, co), vi.subVectors(e.a, co), yi.subVectors(e.b, co), Mi.subVectors(e.c, co), In.subVectors(yi, vi), Un.subVectors(Mi, yi), Kn.subVectors(vi, Mi);
    let t = [
      0,
      -In.z,
      In.y,
      0,
      -Un.z,
      Un.y,
      0,
      -Kn.z,
      Kn.y,
      In.z,
      0,
      -In.x,
      Un.z,
      0,
      -Un.x,
      Kn.z,
      0,
      -Kn.x,
      -In.y,
      In.x,
      0,
      -Un.y,
      Un.x,
      0,
      -Kn.y,
      Kn.x,
      0
    ];
    return !ws(t, vi, yi, Mi, Ro) || (t = [1, 0, 0, 0, 1, 0, 0, 0, 1], !ws(t, vi, yi, Mi, Ro)) ? !1 : (Co.crossVectors(In, Un), t = [Co.x, Co.y, Co.z], ws(t, vi, yi, Mi, Ro));
  }
  clampPoint(e, t) {
    return t.copy(e).clamp(this.min, this.max);
  }
  distanceToPoint(e) {
    return this.clampPoint(e, sn).distanceTo(e);
  }
  getBoundingSphere(e) {
    return this.isEmpty() ? e.makeEmpty() : (this.getCenter(e.center), e.radius = this.getSize(sn).length() * 0.5), e;
  }
  intersect(e) {
    return this.min.max(e.min), this.max.min(e.max), this.isEmpty() && this.makeEmpty(), this;
  }
  union(e) {
    return this.min.min(e.min), this.max.max(e.max), this;
  }
  applyMatrix4(e) {
    return this.isEmpty() ? this : (vn[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(e), vn[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(e), vn[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(e), vn[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(e), vn[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(e), vn[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(e), vn[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(e), vn[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(e), this.setFromPoints(vn), this);
  }
  translate(e) {
    return this.min.add(e), this.max.add(e), this;
  }
  equals(e) {
    return e.min.equals(this.min) && e.max.equals(this.max);
  }
}
const vn = [
  /* @__PURE__ */ new V(),
  /* @__PURE__ */ new V(),
  /* @__PURE__ */ new V(),
  /* @__PURE__ */ new V(),
  /* @__PURE__ */ new V(),
  /* @__PURE__ */ new V(),
  /* @__PURE__ */ new V(),
  /* @__PURE__ */ new V()
], sn = /* @__PURE__ */ new V(), Ao = /* @__PURE__ */ new no(), vi = /* @__PURE__ */ new V(), yi = /* @__PURE__ */ new V(), Mi = /* @__PURE__ */ new V(), In = /* @__PURE__ */ new V(), Un = /* @__PURE__ */ new V(), Kn = /* @__PURE__ */ new V(), co = /* @__PURE__ */ new V(), Ro = /* @__PURE__ */ new V(), Co = /* @__PURE__ */ new V(), Jn = /* @__PURE__ */ new V();
function ws(i, e, t, n, o) {
  for (let s = 0, r = i.length - 3; s <= r; s += 3) {
    Jn.fromArray(i, s);
    const a = o.x * Math.abs(Jn.x) + o.y * Math.abs(Jn.y) + o.z * Math.abs(Jn.z), l = e.dot(Jn), c = t.dot(Jn), h = n.dot(Jn);
    if (Math.max(-Math.max(l, c, h), Math.min(l, c, h)) > a)
      return !1;
  }
  return !0;
}
const uh = /* @__PURE__ */ new no(), ho = /* @__PURE__ */ new V(), Es = /* @__PURE__ */ new V();
class aa {
  constructor(e = new V(), t = -1) {
    this.isSphere = !0, this.center = e, this.radius = t;
  }
  set(e, t) {
    return this.center.copy(e), this.radius = t, this;
  }
  setFromPoints(e, t) {
    const n = this.center;
    t !== void 0 ? n.copy(t) : uh.setFromPoints(e).getCenter(n);
    let o = 0;
    for (let s = 0, r = e.length; s < r; s++)
      o = Math.max(o, n.distanceToSquared(e[s]));
    return this.radius = Math.sqrt(o), this;
  }
  copy(e) {
    return this.center.copy(e.center), this.radius = e.radius, this;
  }
  isEmpty() {
    return this.radius < 0;
  }
  makeEmpty() {
    return this.center.set(0, 0, 0), this.radius = -1, this;
  }
  containsPoint(e) {
    return e.distanceToSquared(this.center) <= this.radius * this.radius;
  }
  distanceToPoint(e) {
    return e.distanceTo(this.center) - this.radius;
  }
  intersectsSphere(e) {
    const t = this.radius + e.radius;
    return e.center.distanceToSquared(this.center) <= t * t;
  }
  intersectsBox(e) {
    return e.intersectsSphere(this);
  }
  intersectsPlane(e) {
    return Math.abs(e.distanceToPoint(this.center)) <= this.radius;
  }
  clampPoint(e, t) {
    const n = this.center.distanceToSquared(e);
    return t.copy(e), n > this.radius * this.radius && (t.sub(this.center).normalize(), t.multiplyScalar(this.radius).add(this.center)), t;
  }
  getBoundingBox(e) {
    return this.isEmpty() ? (e.makeEmpty(), e) : (e.set(this.center, this.center), e.expandByScalar(this.radius), e);
  }
  applyMatrix4(e) {
    return this.center.applyMatrix4(e), this.radius = this.radius * e.getMaxScaleOnAxis(), this;
  }
  translate(e) {
    return this.center.add(e), this;
  }
  expandByPoint(e) {
    if (this.isEmpty())
      return this.center.copy(e), this.radius = 0, this;
    ho.subVectors(e, this.center);
    const t = ho.lengthSq();
    if (t > this.radius * this.radius) {
      const n = Math.sqrt(t), o = (n - this.radius) * 0.5;
      this.center.addScaledVector(ho, o / n), this.radius += o;
    }
    return this;
  }
  union(e) {
    return e.isEmpty() ? this : this.isEmpty() ? (this.copy(e), this) : (this.center.equals(e.center) === !0 ? this.radius = Math.max(this.radius, e.radius) : (Es.subVectors(e.center, this.center).setLength(e.radius), this.expandByPoint(ho.copy(e.center).add(Es)), this.expandByPoint(ho.copy(e.center).sub(Es))), this);
  }
  equals(e) {
    return e.center.equals(this.center) && e.radius === this.radius;
  }
  clone() {
    return new this.constructor().copy(this);
  }
}
const yn = /* @__PURE__ */ new V(), Ts = /* @__PURE__ */ new V(), Po = /* @__PURE__ */ new V(), Nn = /* @__PURE__ */ new V(), As = /* @__PURE__ */ new V(), Lo = /* @__PURE__ */ new V(), Rs = /* @__PURE__ */ new V();
class Tc {
  constructor(e = new V(), t = new V(0, 0, -1)) {
    this.origin = e, this.direction = t;
  }
  set(e, t) {
    return this.origin.copy(e), this.direction.copy(t), this;
  }
  copy(e) {
    return this.origin.copy(e.origin), this.direction.copy(e.direction), this;
  }
  at(e, t) {
    return t.copy(this.origin).addScaledVector(this.direction, e);
  }
  lookAt(e) {
    return this.direction.copy(e).sub(this.origin).normalize(), this;
  }
  recast(e) {
    return this.origin.copy(this.at(e, yn)), this;
  }
  closestPointToPoint(e, t) {
    t.subVectors(e, this.origin);
    const n = t.dot(this.direction);
    return n < 0 ? t.copy(this.origin) : t.copy(this.origin).addScaledVector(this.direction, n);
  }
  distanceToPoint(e) {
    return Math.sqrt(this.distanceSqToPoint(e));
  }
  distanceSqToPoint(e) {
    const t = yn.subVectors(e, this.origin).dot(this.direction);
    return t < 0 ? this.origin.distanceToSquared(e) : (yn.copy(this.origin).addScaledVector(this.direction, t), yn.distanceToSquared(e));
  }
  distanceSqToSegment(e, t, n, o) {
    Ts.copy(e).add(t).multiplyScalar(0.5), Po.copy(t).sub(e).normalize(), Nn.copy(this.origin).sub(Ts);
    const s = e.distanceTo(t) * 0.5, r = -this.direction.dot(Po), a = Nn.dot(this.direction), l = -Nn.dot(Po), c = Nn.lengthSq(), h = Math.abs(1 - r * r);
    let d, u, m, _;
    if (h > 0)
      if (d = r * l - a, u = r * a - l, _ = s * h, d >= 0)
        if (u >= -_)
          if (u <= _) {
            const g = 1 / h;
            d *= g, u *= g, m = d * (d + r * u + 2 * a) + u * (r * d + u + 2 * l) + c;
          } else
            u = s, d = Math.max(0, -(r * u + a)), m = -d * d + u * (u + 2 * l) + c;
        else
          u = -s, d = Math.max(0, -(r * u + a)), m = -d * d + u * (u + 2 * l) + c;
      else
        u <= -_ ? (d = Math.max(0, -(-r * s + a)), u = d > 0 ? -s : Math.min(Math.max(-s, -l), s), m = -d * d + u * (u + 2 * l) + c) : u <= _ ? (d = 0, u = Math.min(Math.max(-s, -l), s), m = u * (u + 2 * l) + c) : (d = Math.max(0, -(r * s + a)), u = d > 0 ? s : Math.min(Math.max(-s, -l), s), m = -d * d + u * (u + 2 * l) + c);
    else
      u = r > 0 ? -s : s, d = Math.max(0, -(r * u + a)), m = -d * d + u * (u + 2 * l) + c;
    return n && n.copy(this.origin).addScaledVector(this.direction, d), o && o.copy(Ts).addScaledVector(Po, u), m;
  }
  intersectSphere(e, t) {
    yn.subVectors(e.center, this.origin);
    const n = yn.dot(this.direction), o = yn.dot(yn) - n * n, s = e.radius * e.radius;
    if (o > s) return null;
    const r = Math.sqrt(s - o), a = n - r, l = n + r;
    return l < 0 ? null : a < 0 ? this.at(l, t) : this.at(a, t);
  }
  intersectsSphere(e) {
    return this.distanceSqToPoint(e.center) <= e.radius * e.radius;
  }
  distanceToPlane(e) {
    const t = e.normal.dot(this.direction);
    if (t === 0)
      return e.distanceToPoint(this.origin) === 0 ? 0 : null;
    const n = -(this.origin.dot(e.normal) + e.constant) / t;
    return n >= 0 ? n : null;
  }
  intersectPlane(e, t) {
    const n = this.distanceToPlane(e);
    return n === null ? null : this.at(n, t);
  }
  intersectsPlane(e) {
    const t = e.distanceToPoint(this.origin);
    return t === 0 || e.normal.dot(this.direction) * t < 0;
  }
  intersectBox(e, t) {
    let n, o, s, r, a, l;
    const c = 1 / this.direction.x, h = 1 / this.direction.y, d = 1 / this.direction.z, u = this.origin;
    return c >= 0 ? (n = (e.min.x - u.x) * c, o = (e.max.x - u.x) * c) : (n = (e.max.x - u.x) * c, o = (e.min.x - u.x) * c), h >= 0 ? (s = (e.min.y - u.y) * h, r = (e.max.y - u.y) * h) : (s = (e.max.y - u.y) * h, r = (e.min.y - u.y) * h), n > r || s > o || ((s > n || isNaN(n)) && (n = s), (r < o || isNaN(o)) && (o = r), d >= 0 ? (a = (e.min.z - u.z) * d, l = (e.max.z - u.z) * d) : (a = (e.max.z - u.z) * d, l = (e.min.z - u.z) * d), n > l || a > o) || ((a > n || n !== n) && (n = a), (l < o || o !== o) && (o = l), o < 0) ? null : this.at(n >= 0 ? n : o, t);
  }
  intersectsBox(e) {
    return this.intersectBox(e, yn) !== null;
  }
  intersectTriangle(e, t, n, o, s) {
    As.subVectors(t, e), Lo.subVectors(n, e), Rs.crossVectors(As, Lo);
    let r = this.direction.dot(Rs), a;
    if (r > 0) {
      if (o) return null;
      a = 1;
    } else if (r < 0)
      a = -1, r = -r;
    else
      return null;
    Nn.subVectors(this.origin, e);
    const l = a * this.direction.dot(Lo.crossVectors(Nn, Lo));
    if (l < 0)
      return null;
    const c = a * this.direction.dot(As.cross(Nn));
    if (c < 0 || l + c > r)
      return null;
    const h = -a * Nn.dot(Rs);
    return h < 0 ? null : this.at(h / r, s);
  }
  applyMatrix4(e) {
    return this.origin.applyMatrix4(e), this.direction.transformDirection(e), this;
  }
  equals(e) {
    return e.origin.equals(this.origin) && e.direction.equals(this.direction);
  }
  clone() {
    return new this.constructor().copy(this);
  }
}
class Mt {
  constructor(e, t, n, o, s, r, a, l, c, h, d, u, m, _, g, p) {
    Mt.prototype.isMatrix4 = !0, this.elements = [
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    ], e !== void 0 && this.set(e, t, n, o, s, r, a, l, c, h, d, u, m, _, g, p);
  }
  set(e, t, n, o, s, r, a, l, c, h, d, u, m, _, g, p) {
    const f = this.elements;
    return f[0] = e, f[4] = t, f[8] = n, f[12] = o, f[1] = s, f[5] = r, f[9] = a, f[13] = l, f[2] = c, f[6] = h, f[10] = d, f[14] = u, f[3] = m, f[7] = _, f[11] = g, f[15] = p, this;
  }
  identity() {
    return this.set(
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  clone() {
    return new Mt().fromArray(this.elements);
  }
  copy(e) {
    const t = this.elements, n = e.elements;
    return t[0] = n[0], t[1] = n[1], t[2] = n[2], t[3] = n[3], t[4] = n[4], t[5] = n[5], t[6] = n[6], t[7] = n[7], t[8] = n[8], t[9] = n[9], t[10] = n[10], t[11] = n[11], t[12] = n[12], t[13] = n[13], t[14] = n[14], t[15] = n[15], this;
  }
  copyPosition(e) {
    const t = this.elements, n = e.elements;
    return t[12] = n[12], t[13] = n[13], t[14] = n[14], this;
  }
  setFromMatrix3(e) {
    const t = e.elements;
    return this.set(
      t[0],
      t[3],
      t[6],
      0,
      t[1],
      t[4],
      t[7],
      0,
      t[2],
      t[5],
      t[8],
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  extractBasis(e, t, n) {
    return e.setFromMatrixColumn(this, 0), t.setFromMatrixColumn(this, 1), n.setFromMatrixColumn(this, 2), this;
  }
  makeBasis(e, t, n) {
    return this.set(
      e.x,
      t.x,
      n.x,
      0,
      e.y,
      t.y,
      n.y,
      0,
      e.z,
      t.z,
      n.z,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  extractRotation(e) {
    const t = this.elements, n = e.elements, o = 1 / Si.setFromMatrixColumn(e, 0).length(), s = 1 / Si.setFromMatrixColumn(e, 1).length(), r = 1 / Si.setFromMatrixColumn(e, 2).length();
    return t[0] = n[0] * o, t[1] = n[1] * o, t[2] = n[2] * o, t[3] = 0, t[4] = n[4] * s, t[5] = n[5] * s, t[6] = n[6] * s, t[7] = 0, t[8] = n[8] * r, t[9] = n[9] * r, t[10] = n[10] * r, t[11] = 0, t[12] = 0, t[13] = 0, t[14] = 0, t[15] = 1, this;
  }
  makeRotationFromEuler(e) {
    const t = this.elements, n = e.x, o = e.y, s = e.z, r = Math.cos(n), a = Math.sin(n), l = Math.cos(o), c = Math.sin(o), h = Math.cos(s), d = Math.sin(s);
    if (e.order === "XYZ") {
      const u = r * h, m = r * d, _ = a * h, g = a * d;
      t[0] = l * h, t[4] = -l * d, t[8] = c, t[1] = m + _ * c, t[5] = u - g * c, t[9] = -a * l, t[2] = g - u * c, t[6] = _ + m * c, t[10] = r * l;
    } else if (e.order === "YXZ") {
      const u = l * h, m = l * d, _ = c * h, g = c * d;
      t[0] = u + g * a, t[4] = _ * a - m, t[8] = r * c, t[1] = r * d, t[5] = r * h, t[9] = -a, t[2] = m * a - _, t[6] = g + u * a, t[10] = r * l;
    } else if (e.order === "ZXY") {
      const u = l * h, m = l * d, _ = c * h, g = c * d;
      t[0] = u - g * a, t[4] = -r * d, t[8] = _ + m * a, t[1] = m + _ * a, t[5] = r * h, t[9] = g - u * a, t[2] = -r * c, t[6] = a, t[10] = r * l;
    } else if (e.order === "ZYX") {
      const u = r * h, m = r * d, _ = a * h, g = a * d;
      t[0] = l * h, t[4] = _ * c - m, t[8] = u * c + g, t[1] = l * d, t[5] = g * c + u, t[9] = m * c - _, t[2] = -c, t[6] = a * l, t[10] = r * l;
    } else if (e.order === "YZX") {
      const u = r * l, m = r * c, _ = a * l, g = a * c;
      t[0] = l * h, t[4] = g - u * d, t[8] = _ * d + m, t[1] = d, t[5] = r * h, t[9] = -a * h, t[2] = -c * h, t[6] = m * d + _, t[10] = u - g * d;
    } else if (e.order === "XZY") {
      const u = r * l, m = r * c, _ = a * l, g = a * c;
      t[0] = l * h, t[4] = -d, t[8] = c * h, t[1] = u * d + g, t[5] = r * h, t[9] = m * d - _, t[2] = _ * d - m, t[6] = a * h, t[10] = g * d + u;
    }
    return t[3] = 0, t[7] = 0, t[11] = 0, t[12] = 0, t[13] = 0, t[14] = 0, t[15] = 1, this;
  }
  makeRotationFromQuaternion(e) {
    return this.compose(fh, e, ph);
  }
  lookAt(e, t, n) {
    const o = this.elements;
    return Xt.subVectors(e, t), Xt.lengthSq() === 0 && (Xt.z = 1), Xt.normalize(), On.crossVectors(n, Xt), On.lengthSq() === 0 && (Math.abs(n.z) === 1 ? Xt.x += 1e-4 : Xt.z += 1e-4, Xt.normalize(), On.crossVectors(n, Xt)), On.normalize(), Do.crossVectors(Xt, On), o[0] = On.x, o[4] = Do.x, o[8] = Xt.x, o[1] = On.y, o[5] = Do.y, o[9] = Xt.y, o[2] = On.z, o[6] = Do.z, o[10] = Xt.z, this;
  }
  multiply(e) {
    return this.multiplyMatrices(this, e);
  }
  premultiply(e) {
    return this.multiplyMatrices(e, this);
  }
  multiplyMatrices(e, t) {
    const n = e.elements, o = t.elements, s = this.elements, r = n[0], a = n[4], l = n[8], c = n[12], h = n[1], d = n[5], u = n[9], m = n[13], _ = n[2], g = n[6], p = n[10], f = n[14], y = n[3], v = n[7], b = n[11], A = n[15], E = o[0], T = o[4], C = o[8], S = o[12], M = o[1], D = o[5], W = o[9], k = o[13], q = o[2], ne = o[6], O = o[10], $ = o[14], F = o[3], ie = o[7], pe = o[11], ee = o[15];
    return s[0] = r * E + a * M + l * q + c * F, s[4] = r * T + a * D + l * ne + c * ie, s[8] = r * C + a * W + l * O + c * pe, s[12] = r * S + a * k + l * $ + c * ee, s[1] = h * E + d * M + u * q + m * F, s[5] = h * T + d * D + u * ne + m * ie, s[9] = h * C + d * W + u * O + m * pe, s[13] = h * S + d * k + u * $ + m * ee, s[2] = _ * E + g * M + p * q + f * F, s[6] = _ * T + g * D + p * ne + f * ie, s[10] = _ * C + g * W + p * O + f * pe, s[14] = _ * S + g * k + p * $ + f * ee, s[3] = y * E + v * M + b * q + A * F, s[7] = y * T + v * D + b * ne + A * ie, s[11] = y * C + v * W + b * O + A * pe, s[15] = y * S + v * k + b * $ + A * ee, this;
  }
  multiplyScalar(e) {
    const t = this.elements;
    return t[0] *= e, t[4] *= e, t[8] *= e, t[12] *= e, t[1] *= e, t[5] *= e, t[9] *= e, t[13] *= e, t[2] *= e, t[6] *= e, t[10] *= e, t[14] *= e, t[3] *= e, t[7] *= e, t[11] *= e, t[15] *= e, this;
  }
  determinant() {
    const e = this.elements, t = e[0], n = e[4], o = e[8], s = e[12], r = e[1], a = e[5], l = e[9], c = e[13], h = e[2], d = e[6], u = e[10], m = e[14], _ = e[3], g = e[7], p = e[11], f = e[15];
    return _ * (+s * l * d - o * c * d - s * a * u + n * c * u + o * a * m - n * l * m) + g * (+t * l * m - t * c * u + s * r * u - o * r * m + o * c * h - s * l * h) + p * (+t * c * d - t * a * m - s * r * d + n * r * m + s * a * h - n * c * h) + f * (-o * a * h - t * l * d + t * a * u + o * r * d - n * r * u + n * l * h);
  }
  transpose() {
    const e = this.elements;
    let t;
    return t = e[1], e[1] = e[4], e[4] = t, t = e[2], e[2] = e[8], e[8] = t, t = e[6], e[6] = e[9], e[9] = t, t = e[3], e[3] = e[12], e[12] = t, t = e[7], e[7] = e[13], e[13] = t, t = e[11], e[11] = e[14], e[14] = t, this;
  }
  setPosition(e, t, n) {
    const o = this.elements;
    return e.isVector3 ? (o[12] = e.x, o[13] = e.y, o[14] = e.z) : (o[12] = e, o[13] = t, o[14] = n), this;
  }
  invert() {
    const e = this.elements, t = e[0], n = e[1], o = e[2], s = e[3], r = e[4], a = e[5], l = e[6], c = e[7], h = e[8], d = e[9], u = e[10], m = e[11], _ = e[12], g = e[13], p = e[14], f = e[15], y = d * p * c - g * u * c + g * l * m - a * p * m - d * l * f + a * u * f, v = _ * u * c - h * p * c - _ * l * m + r * p * m + h * l * f - r * u * f, b = h * g * c - _ * d * c + _ * a * m - r * g * m - h * a * f + r * d * f, A = _ * d * l - h * g * l - _ * a * u + r * g * u + h * a * p - r * d * p, E = t * y + n * v + o * b + s * A;
    if (E === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    const T = 1 / E;
    return e[0] = y * T, e[1] = (g * u * s - d * p * s - g * o * m + n * p * m + d * o * f - n * u * f) * T, e[2] = (a * p * s - g * l * s + g * o * c - n * p * c - a * o * f + n * l * f) * T, e[3] = (d * l * s - a * u * s - d * o * c + n * u * c + a * o * m - n * l * m) * T, e[4] = v * T, e[5] = (h * p * s - _ * u * s + _ * o * m - t * p * m - h * o * f + t * u * f) * T, e[6] = (_ * l * s - r * p * s - _ * o * c + t * p * c + r * o * f - t * l * f) * T, e[7] = (r * u * s - h * l * s + h * o * c - t * u * c - r * o * m + t * l * m) * T, e[8] = b * T, e[9] = (_ * d * s - h * g * s - _ * n * m + t * g * m + h * n * f - t * d * f) * T, e[10] = (r * g * s - _ * a * s + _ * n * c - t * g * c - r * n * f + t * a * f) * T, e[11] = (h * a * s - r * d * s - h * n * c + t * d * c + r * n * m - t * a * m) * T, e[12] = A * T, e[13] = (h * g * o - _ * d * o + _ * n * u - t * g * u - h * n * p + t * d * p) * T, e[14] = (_ * a * o - r * g * o - _ * n * l + t * g * l + r * n * p - t * a * p) * T, e[15] = (r * d * o - h * a * o + h * n * l - t * d * l - r * n * u + t * a * u) * T, this;
  }
  scale(e) {
    const t = this.elements, n = e.x, o = e.y, s = e.z;
    return t[0] *= n, t[4] *= o, t[8] *= s, t[1] *= n, t[5] *= o, t[9] *= s, t[2] *= n, t[6] *= o, t[10] *= s, t[3] *= n, t[7] *= o, t[11] *= s, this;
  }
  getMaxScaleOnAxis() {
    const e = this.elements, t = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], n = e[4] * e[4] + e[5] * e[5] + e[6] * e[6], o = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
    return Math.sqrt(Math.max(t, n, o));
  }
  makeTranslation(e, t, n) {
    return e.isVector3 ? this.set(
      1,
      0,
      0,
      e.x,
      0,
      1,
      0,
      e.y,
      0,
      0,
      1,
      e.z,
      0,
      0,
      0,
      1
    ) : this.set(
      1,
      0,
      0,
      e,
      0,
      1,
      0,
      t,
      0,
      0,
      1,
      n,
      0,
      0,
      0,
      1
    ), this;
  }
  makeRotationX(e) {
    const t = Math.cos(e), n = Math.sin(e);
    return this.set(
      1,
      0,
      0,
      0,
      0,
      t,
      -n,
      0,
      0,
      n,
      t,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  makeRotationY(e) {
    const t = Math.cos(e), n = Math.sin(e);
    return this.set(
      t,
      0,
      n,
      0,
      0,
      1,
      0,
      0,
      -n,
      0,
      t,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  makeRotationZ(e) {
    const t = Math.cos(e), n = Math.sin(e);
    return this.set(
      t,
      -n,
      0,
      0,
      n,
      t,
      0,
      0,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  makeRotationAxis(e, t) {
    const n = Math.cos(t), o = Math.sin(t), s = 1 - n, r = e.x, a = e.y, l = e.z, c = s * r, h = s * a;
    return this.set(
      c * r + n,
      c * a - o * l,
      c * l + o * a,
      0,
      c * a + o * l,
      h * a + n,
      h * l - o * r,
      0,
      c * l - o * a,
      h * l + o * r,
      s * l * l + n,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  makeScale(e, t, n) {
    return this.set(
      e,
      0,
      0,
      0,
      0,
      t,
      0,
      0,
      0,
      0,
      n,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  makeShear(e, t, n, o, s, r) {
    return this.set(
      1,
      n,
      s,
      0,
      e,
      1,
      r,
      0,
      t,
      o,
      1,
      0,
      0,
      0,
      0,
      1
    ), this;
  }
  compose(e, t, n) {
    const o = this.elements, s = t._x, r = t._y, a = t._z, l = t._w, c = s + s, h = r + r, d = a + a, u = s * c, m = s * h, _ = s * d, g = r * h, p = r * d, f = a * d, y = l * c, v = l * h, b = l * d, A = n.x, E = n.y, T = n.z;
    return o[0] = (1 - (g + f)) * A, o[1] = (m + b) * A, o[2] = (_ - v) * A, o[3] = 0, o[4] = (m - b) * E, o[5] = (1 - (u + f)) * E, o[6] = (p + y) * E, o[7] = 0, o[8] = (_ + v) * T, o[9] = (p - y) * T, o[10] = (1 - (u + g)) * T, o[11] = 0, o[12] = e.x, o[13] = e.y, o[14] = e.z, o[15] = 1, this;
  }
  decompose(e, t, n) {
    const o = this.elements;
    let s = Si.set(o[0], o[1], o[2]).length();
    const r = Si.set(o[4], o[5], o[6]).length(), a = Si.set(o[8], o[9], o[10]).length();
    this.determinant() < 0 && (s = -s), e.x = o[12], e.y = o[13], e.z = o[14], rn.copy(this);
    const c = 1 / s, h = 1 / r, d = 1 / a;
    return rn.elements[0] *= c, rn.elements[1] *= c, rn.elements[2] *= c, rn.elements[4] *= h, rn.elements[5] *= h, rn.elements[6] *= h, rn.elements[8] *= d, rn.elements[9] *= d, rn.elements[10] *= d, t.setFromRotationMatrix(rn), n.x = s, n.y = r, n.z = a, this;
  }
  makePerspective(e, t, n, o, s, r, a = Rn) {
    const l = this.elements, c = 2 * s / (t - e), h = 2 * s / (n - o), d = (t + e) / (t - e), u = (n + o) / (n - o);
    let m, _;
    if (a === Rn)
      m = -(r + s) / (r - s), _ = -2 * r * s / (r - s);
    else if (a === as)
      m = -r / (r - s), _ = -r * s / (r - s);
    else
      throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + a);
    return l[0] = c, l[4] = 0, l[8] = d, l[12] = 0, l[1] = 0, l[5] = h, l[9] = u, l[13] = 0, l[2] = 0, l[6] = 0, l[10] = m, l[14] = _, l[3] = 0, l[7] = 0, l[11] = -1, l[15] = 0, this;
  }
  makeOrthographic(e, t, n, o, s, r, a = Rn) {
    const l = this.elements, c = 1 / (t - e), h = 1 / (n - o), d = 1 / (r - s), u = (t + e) * c, m = (n + o) * h;
    let _, g;
    if (a === Rn)
      _ = (r + s) * d, g = -2 * d;
    else if (a === as)
      _ = s * d, g = -1 * d;
    else
      throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + a);
    return l[0] = 2 * c, l[4] = 0, l[8] = 0, l[12] = -u, l[1] = 0, l[5] = 2 * h, l[9] = 0, l[13] = -m, l[2] = 0, l[6] = 0, l[10] = g, l[14] = -_, l[3] = 0, l[7] = 0, l[11] = 0, l[15] = 1, this;
  }
  equals(e) {
    const t = this.elements, n = e.elements;
    for (let o = 0; o < 16; o++)
      if (t[o] !== n[o]) return !1;
    return !0;
  }
  fromArray(e, t = 0) {
    for (let n = 0; n < 16; n++)
      this.elements[n] = e[n + t];
    return this;
  }
  toArray(e = [], t = 0) {
    const n = this.elements;
    return e[t] = n[0], e[t + 1] = n[1], e[t + 2] = n[2], e[t + 3] = n[3], e[t + 4] = n[4], e[t + 5] = n[5], e[t + 6] = n[6], e[t + 7] = n[7], e[t + 8] = n[8], e[t + 9] = n[9], e[t + 10] = n[10], e[t + 11] = n[11], e[t + 12] = n[12], e[t + 13] = n[13], e[t + 14] = n[14], e[t + 15] = n[15], e;
  }
}
const Si = /* @__PURE__ */ new V(), rn = /* @__PURE__ */ new Mt(), fh = /* @__PURE__ */ new V(0, 0, 0), ph = /* @__PURE__ */ new V(1, 1, 1), On = /* @__PURE__ */ new V(), Do = /* @__PURE__ */ new V(), Xt = /* @__PURE__ */ new V(), Ha = /* @__PURE__ */ new Mt(), Va = /* @__PURE__ */ new fi();
class _n {
  constructor(e = 0, t = 0, n = 0, o = _n.DEFAULT_ORDER) {
    this.isEuler = !0, this._x = e, this._y = t, this._z = n, this._order = o;
  }
  get x() {
    return this._x;
  }
  set x(e) {
    this._x = e, this._onChangeCallback();
  }
  get y() {
    return this._y;
  }
  set y(e) {
    this._y = e, this._onChangeCallback();
  }
  get z() {
    return this._z;
  }
  set z(e) {
    this._z = e, this._onChangeCallback();
  }
  get order() {
    return this._order;
  }
  set order(e) {
    this._order = e, this._onChangeCallback();
  }
  set(e, t, n, o = this._order) {
    return this._x = e, this._y = t, this._z = n, this._order = o, this._onChangeCallback(), this;
  }
  clone() {
    return new this.constructor(this._x, this._y, this._z, this._order);
  }
  copy(e) {
    return this._x = e._x, this._y = e._y, this._z = e._z, this._order = e._order, this._onChangeCallback(), this;
  }
  setFromRotationMatrix(e, t = this._order, n = !0) {
    const o = e.elements, s = o[0], r = o[4], a = o[8], l = o[1], c = o[5], h = o[9], d = o[2], u = o[6], m = o[10];
    switch (t) {
      case "XYZ":
        this._y = Math.asin(Nt(a, -1, 1)), Math.abs(a) < 0.9999999 ? (this._x = Math.atan2(-h, m), this._z = Math.atan2(-r, s)) : (this._x = Math.atan2(u, c), this._z = 0);
        break;
      case "YXZ":
        this._x = Math.asin(-Nt(h, -1, 1)), Math.abs(h) < 0.9999999 ? (this._y = Math.atan2(a, m), this._z = Math.atan2(l, c)) : (this._y = Math.atan2(-d, s), this._z = 0);
        break;
      case "ZXY":
        this._x = Math.asin(Nt(u, -1, 1)), Math.abs(u) < 0.9999999 ? (this._y = Math.atan2(-d, m), this._z = Math.atan2(-r, c)) : (this._y = 0, this._z = Math.atan2(l, s));
        break;
      case "ZYX":
        this._y = Math.asin(-Nt(d, -1, 1)), Math.abs(d) < 0.9999999 ? (this._x = Math.atan2(u, m), this._z = Math.atan2(l, s)) : (this._x = 0, this._z = Math.atan2(-r, c));
        break;
      case "YZX":
        this._z = Math.asin(Nt(l, -1, 1)), Math.abs(l) < 0.9999999 ? (this._x = Math.atan2(-h, c), this._y = Math.atan2(-d, s)) : (this._x = 0, this._y = Math.atan2(a, m));
        break;
      case "XZY":
        this._z = Math.asin(-Nt(r, -1, 1)), Math.abs(r) < 0.9999999 ? (this._x = Math.atan2(u, c), this._y = Math.atan2(a, s)) : (this._x = Math.atan2(-h, m), this._y = 0);
        break;
      default:
        console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: " + t);
    }
    return this._order = t, n === !0 && this._onChangeCallback(), this;
  }
  setFromQuaternion(e, t, n) {
    return Ha.makeRotationFromQuaternion(e), this.setFromRotationMatrix(Ha, t, n);
  }
  setFromVector3(e, t = this._order) {
    return this.set(e.x, e.y, e.z, t);
  }
  reorder(e) {
    return Va.setFromEuler(this), this.setFromQuaternion(Va, e);
  }
  equals(e) {
    return e._x === this._x && e._y === this._y && e._z === this._z && e._order === this._order;
  }
  fromArray(e) {
    return this._x = e[0], this._y = e[1], this._z = e[2], e[3] !== void 0 && (this._order = e[3]), this._onChangeCallback(), this;
  }
  toArray(e = [], t = 0) {
    return e[t] = this._x, e[t + 1] = this._y, e[t + 2] = this._z, e[t + 3] = this._order, e;
  }
  _onChange(e) {
    return this._onChangeCallback = e, this;
  }
  _onChangeCallback() {
  }
  *[Symbol.iterator]() {
    yield this._x, yield this._y, yield this._z, yield this._order;
  }
}
_n.DEFAULT_ORDER = "XYZ";
class Ac {
  constructor() {
    this.mask = 1;
  }
  set(e) {
    this.mask = (1 << e | 0) >>> 0;
  }
  enable(e) {
    this.mask |= 1 << e | 0;
  }
  enableAll() {
    this.mask = -1;
  }
  toggle(e) {
    this.mask ^= 1 << e | 0;
  }
  disable(e) {
    this.mask &= ~(1 << e | 0);
  }
  disableAll() {
    this.mask = 0;
  }
  test(e) {
    return (this.mask & e.mask) !== 0;
  }
  isEnabled(e) {
    return (this.mask & (1 << e | 0)) !== 0;
  }
}
let mh = 0;
const Ga = /* @__PURE__ */ new V(), wi = /* @__PURE__ */ new fi(), Mn = /* @__PURE__ */ new Mt(), Io = /* @__PURE__ */ new V(), uo = /* @__PURE__ */ new V(), gh = /* @__PURE__ */ new V(), _h = /* @__PURE__ */ new fi(), Wa = /* @__PURE__ */ new V(1, 0, 0), Xa = /* @__PURE__ */ new V(0, 1, 0), qa = /* @__PURE__ */ new V(0, 0, 1), $a = { type: "added" }, xh = { type: "removed" }, Ei = { type: "childadded", child: null }, Cs = { type: "childremoved", child: null };
class Pt extends gi {
  constructor() {
    super(), this.isObject3D = !0, Object.defineProperty(this, "id", { value: mh++ }), this.uuid = Mo(), this.name = "", this.type = "Object3D", this.parent = null, this.children = [], this.up = Pt.DEFAULT_UP.clone();
    const e = new V(), t = new _n(), n = new fi(), o = new V(1, 1, 1);
    function s() {
      n.setFromEuler(t, !1);
    }
    function r() {
      t.setFromQuaternion(n, void 0, !1);
    }
    t._onChange(s), n._onChange(r), Object.defineProperties(this, {
      position: {
        configurable: !0,
        enumerable: !0,
        value: e
      },
      rotation: {
        configurable: !0,
        enumerable: !0,
        value: t
      },
      quaternion: {
        configurable: !0,
        enumerable: !0,
        value: n
      },
      scale: {
        configurable: !0,
        enumerable: !0,
        value: o
      },
      modelViewMatrix: {
        value: new Mt()
      },
      normalMatrix: {
        value: new Ke()
      }
    }), this.matrix = new Mt(), this.matrixWorld = new Mt(), this.matrixAutoUpdate = Pt.DEFAULT_MATRIX_AUTO_UPDATE, this.matrixWorldAutoUpdate = Pt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE, this.matrixWorldNeedsUpdate = !1, this.layers = new Ac(), this.visible = !0, this.castShadow = !1, this.receiveShadow = !1, this.frustumCulled = !0, this.renderOrder = 0, this.animations = [], this.userData = {};
  }
  onBeforeShadow() {
  }
  onAfterShadow() {
  }
  onBeforeRender() {
  }
  onAfterRender() {
  }
  applyMatrix4(e) {
    this.matrixAutoUpdate && this.updateMatrix(), this.matrix.premultiply(e), this.matrix.decompose(this.position, this.quaternion, this.scale);
  }
  applyQuaternion(e) {
    return this.quaternion.premultiply(e), this;
  }
  setRotationFromAxisAngle(e, t) {
    this.quaternion.setFromAxisAngle(e, t);
  }
  setRotationFromEuler(e) {
    this.quaternion.setFromEuler(e, !0);
  }
  setRotationFromMatrix(e) {
    this.quaternion.setFromRotationMatrix(e);
  }
  setRotationFromQuaternion(e) {
    this.quaternion.copy(e);
  }
  rotateOnAxis(e, t) {
    return wi.setFromAxisAngle(e, t), this.quaternion.multiply(wi), this;
  }
  rotateOnWorldAxis(e, t) {
    return wi.setFromAxisAngle(e, t), this.quaternion.premultiply(wi), this;
  }
  rotateX(e) {
    return this.rotateOnAxis(Wa, e);
  }
  rotateY(e) {
    return this.rotateOnAxis(Xa, e);
  }
  rotateZ(e) {
    return this.rotateOnAxis(qa, e);
  }
  translateOnAxis(e, t) {
    return Ga.copy(e).applyQuaternion(this.quaternion), this.position.add(Ga.multiplyScalar(t)), this;
  }
  translateX(e) {
    return this.translateOnAxis(Wa, e);
  }
  translateY(e) {
    return this.translateOnAxis(Xa, e);
  }
  translateZ(e) {
    return this.translateOnAxis(qa, e);
  }
  localToWorld(e) {
    return this.updateWorldMatrix(!0, !1), e.applyMatrix4(this.matrixWorld);
  }
  worldToLocal(e) {
    return this.updateWorldMatrix(!0, !1), e.applyMatrix4(Mn.copy(this.matrixWorld).invert());
  }
  lookAt(e, t, n) {
    e.isVector3 ? Io.copy(e) : Io.set(e, t, n);
    const o = this.parent;
    this.updateWorldMatrix(!0, !1), uo.setFromMatrixPosition(this.matrixWorld), this.isCamera || this.isLight ? Mn.lookAt(uo, Io, this.up) : Mn.lookAt(Io, uo, this.up), this.quaternion.setFromRotationMatrix(Mn), o && (Mn.extractRotation(o.matrixWorld), wi.setFromRotationMatrix(Mn), this.quaternion.premultiply(wi.invert()));
  }
  add(e) {
    if (arguments.length > 1) {
      for (let t = 0; t < arguments.length; t++)
        this.add(arguments[t]);
      return this;
    }
    return e === this ? (console.error("THREE.Object3D.add: object can't be added as a child of itself.", e), this) : (e && e.isObject3D ? (e.removeFromParent(), e.parent = this, this.children.push(e), e.dispatchEvent($a), Ei.child = e, this.dispatchEvent(Ei), Ei.child = null) : console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.", e), this);
  }
  remove(e) {
    if (arguments.length > 1) {
      for (let n = 0; n < arguments.length; n++)
        this.remove(arguments[n]);
      return this;
    }
    const t = this.children.indexOf(e);
    return t !== -1 && (e.parent = null, this.children.splice(t, 1), e.dispatchEvent(xh), Cs.child = e, this.dispatchEvent(Cs), Cs.child = null), this;
  }
  removeFromParent() {
    const e = this.parent;
    return e !== null && e.remove(this), this;
  }
  clear() {
    return this.remove(...this.children);
  }
  attach(e) {
    return this.updateWorldMatrix(!0, !1), Mn.copy(this.matrixWorld).invert(), e.parent !== null && (e.parent.updateWorldMatrix(!0, !1), Mn.multiply(e.parent.matrixWorld)), e.applyMatrix4(Mn), e.removeFromParent(), e.parent = this, this.children.push(e), e.updateWorldMatrix(!1, !0), e.dispatchEvent($a), Ei.child = e, this.dispatchEvent(Ei), Ei.child = null, this;
  }
  getObjectById(e) {
    return this.getObjectByProperty("id", e);
  }
  getObjectByName(e) {
    return this.getObjectByProperty("name", e);
  }
  getObjectByProperty(e, t) {
    if (this[e] === t) return this;
    for (let n = 0, o = this.children.length; n < o; n++) {
      const r = this.children[n].getObjectByProperty(e, t);
      if (r !== void 0)
        return r;
    }
  }
  getObjectsByProperty(e, t, n = []) {
    this[e] === t && n.push(this);
    const o = this.children;
    for (let s = 0, r = o.length; s < r; s++)
      o[s].getObjectsByProperty(e, t, n);
    return n;
  }
  getWorldPosition(e) {
    return this.updateWorldMatrix(!0, !1), e.setFromMatrixPosition(this.matrixWorld);
  }
  getWorldQuaternion(e) {
    return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(uo, e, gh), e;
  }
  getWorldScale(e) {
    return this.updateWorldMatrix(!0, !1), this.matrixWorld.decompose(uo, _h, e), e;
  }
  getWorldDirection(e) {
    this.updateWorldMatrix(!0, !1);
    const t = this.matrixWorld.elements;
    return e.set(t[8], t[9], t[10]).normalize();
  }
  raycast() {
  }
  traverse(e) {
    e(this);
    const t = this.children;
    for (let n = 0, o = t.length; n < o; n++)
      t[n].traverse(e);
  }
  traverseVisible(e) {
    if (this.visible === !1) return;
    e(this);
    const t = this.children;
    for (let n = 0, o = t.length; n < o; n++)
      t[n].traverseVisible(e);
  }
  traverseAncestors(e) {
    const t = this.parent;
    t !== null && (e(t), t.traverseAncestors(e));
  }
  updateMatrix() {
    this.matrix.compose(this.position, this.quaternion, this.scale), this.matrixWorldNeedsUpdate = !0;
  }
  updateMatrixWorld(e) {
    this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || e) && (this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = !1, e = !0);
    const t = this.children;
    for (let n = 0, o = t.length; n < o; n++)
      t[n].updateMatrixWorld(e);
  }
  updateWorldMatrix(e, t) {
    const n = this.parent;
    if (e === !0 && n !== null && n.updateWorldMatrix(!0, !1), this.matrixAutoUpdate && this.updateMatrix(), this.matrixWorldAutoUpdate === !0 && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), t === !0) {
      const o = this.children;
      for (let s = 0, r = o.length; s < r; s++)
        o[s].updateWorldMatrix(!1, !0);
    }
  }
  toJSON(e) {
    const t = e === void 0 || typeof e == "string", n = {};
    t && (e = {
      geometries: {},
      materials: {},
      textures: {},
      images: {},
      shapes: {},
      skeletons: {},
      animations: {},
      nodes: {}
    }, n.metadata = {
      version: 4.6,
      type: "Object",
      generator: "Object3D.toJSON"
    });
    const o = {};
    o.uuid = this.uuid, o.type = this.type, this.name !== "" && (o.name = this.name), this.castShadow === !0 && (o.castShadow = !0), this.receiveShadow === !0 && (o.receiveShadow = !0), this.visible === !1 && (o.visible = !1), this.frustumCulled === !1 && (o.frustumCulled = !1), this.renderOrder !== 0 && (o.renderOrder = this.renderOrder), Object.keys(this.userData).length > 0 && (o.userData = this.userData), o.layers = this.layers.mask, o.matrix = this.matrix.toArray(), o.up = this.up.toArray(), this.matrixAutoUpdate === !1 && (o.matrixAutoUpdate = !1), this.isInstancedMesh && (o.type = "InstancedMesh", o.count = this.count, o.instanceMatrix = this.instanceMatrix.toJSON(), this.instanceColor !== null && (o.instanceColor = this.instanceColor.toJSON())), this.isBatchedMesh && (o.type = "BatchedMesh", o.perObjectFrustumCulled = this.perObjectFrustumCulled, o.sortObjects = this.sortObjects, o.drawRanges = this._drawRanges, o.reservedRanges = this._reservedRanges, o.visibility = this._visibility, o.active = this._active, o.bounds = this._bounds.map((a) => ({
      boxInitialized: a.boxInitialized,
      boxMin: a.box.min.toArray(),
      boxMax: a.box.max.toArray(),
      sphereInitialized: a.sphereInitialized,
      sphereRadius: a.sphere.radius,
      sphereCenter: a.sphere.center.toArray()
    })), o.maxInstanceCount = this._maxInstanceCount, o.maxVertexCount = this._maxVertexCount, o.maxIndexCount = this._maxIndexCount, o.geometryInitialized = this._geometryInitialized, o.geometryCount = this._geometryCount, o.matricesTexture = this._matricesTexture.toJSON(e), this._colorsTexture !== null && (o.colorsTexture = this._colorsTexture.toJSON(e)), this.boundingSphere !== null && (o.boundingSphere = {
      center: o.boundingSphere.center.toArray(),
      radius: o.boundingSphere.radius
    }), this.boundingBox !== null && (o.boundingBox = {
      min: o.boundingBox.min.toArray(),
      max: o.boundingBox.max.toArray()
    }));
    function s(a, l) {
      return a[l.uuid] === void 0 && (a[l.uuid] = l.toJSON(e)), l.uuid;
    }
    if (this.isScene)
      this.background && (this.background.isColor ? o.background = this.background.toJSON() : this.background.isTexture && (o.background = this.background.toJSON(e).uuid)), this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== !0 && (o.environment = this.environment.toJSON(e).uuid);
    else if (this.isMesh || this.isLine || this.isPoints) {
      o.geometry = s(e.geometries, this.geometry);
      const a = this.geometry.parameters;
      if (a !== void 0 && a.shapes !== void 0) {
        const l = a.shapes;
        if (Array.isArray(l))
          for (let c = 0, h = l.length; c < h; c++) {
            const d = l[c];
            s(e.shapes, d);
          }
        else
          s(e.shapes, l);
      }
    }
    if (this.isSkinnedMesh && (o.bindMode = this.bindMode, o.bindMatrix = this.bindMatrix.toArray(), this.skeleton !== void 0 && (s(e.skeletons, this.skeleton), o.skeleton = this.skeleton.uuid)), this.material !== void 0)
      if (Array.isArray(this.material)) {
        const a = [];
        for (let l = 0, c = this.material.length; l < c; l++)
          a.push(s(e.materials, this.material[l]));
        o.material = a;
      } else
        o.material = s(e.materials, this.material);
    if (this.children.length > 0) {
      o.children = [];
      for (let a = 0; a < this.children.length; a++)
        o.children.push(this.children[a].toJSON(e).object);
    }
    if (this.animations.length > 0) {
      o.animations = [];
      for (let a = 0; a < this.animations.length; a++) {
        const l = this.animations[a];
        o.animations.push(s(e.animations, l));
      }
    }
    if (t) {
      const a = r(e.geometries), l = r(e.materials), c = r(e.textures), h = r(e.images), d = r(e.shapes), u = r(e.skeletons), m = r(e.animations), _ = r(e.nodes);
      a.length > 0 && (n.geometries = a), l.length > 0 && (n.materials = l), c.length > 0 && (n.textures = c), h.length > 0 && (n.images = h), d.length > 0 && (n.shapes = d), u.length > 0 && (n.skeletons = u), m.length > 0 && (n.animations = m), _.length > 0 && (n.nodes = _);
    }
    return n.object = o, n;
    function r(a) {
      const l = [];
      for (const c in a) {
        const h = a[c];
        delete h.metadata, l.push(h);
      }
      return l;
    }
  }
  clone(e) {
    return new this.constructor().copy(this, e);
  }
  copy(e, t = !0) {
    if (this.name = e.name, this.up.copy(e.up), this.position.copy(e.position), this.rotation.order = e.rotation.order, this.quaternion.copy(e.quaternion), this.scale.copy(e.scale), this.matrix.copy(e.matrix), this.matrixWorld.copy(e.matrixWorld), this.matrixAutoUpdate = e.matrixAutoUpdate, this.matrixWorldAutoUpdate = e.matrixWorldAutoUpdate, this.matrixWorldNeedsUpdate = e.matrixWorldNeedsUpdate, this.layers.mask = e.layers.mask, this.visible = e.visible, this.castShadow = e.castShadow, this.receiveShadow = e.receiveShadow, this.frustumCulled = e.frustumCulled, this.renderOrder = e.renderOrder, this.animations = e.animations.slice(), this.userData = JSON.parse(JSON.stringify(e.userData)), t === !0)
      for (let n = 0; n < e.children.length; n++) {
        const o = e.children[n];
        this.add(o.clone());
      }
    return this;
  }
}
Pt.DEFAULT_UP = /* @__PURE__ */ new V(0, 1, 0);
Pt.DEFAULT_MATRIX_AUTO_UPDATE = !0;
Pt.DEFAULT_MATRIX_WORLD_AUTO_UPDATE = !0;
const an = /* @__PURE__ */ new V(), Sn = /* @__PURE__ */ new V(), Ps = /* @__PURE__ */ new V(), wn = /* @__PURE__ */ new V(), Ti = /* @__PURE__ */ new V(), Ai = /* @__PURE__ */ new V(), ja = /* @__PURE__ */ new V(), Ls = /* @__PURE__ */ new V(), Ds = /* @__PURE__ */ new V(), Is = /* @__PURE__ */ new V(), Us = /* @__PURE__ */ new ft(), Ns = /* @__PURE__ */ new ft(), Os = /* @__PURE__ */ new ft();
class cn {
  constructor(e = new V(), t = new V(), n = new V()) {
    this.a = e, this.b = t, this.c = n;
  }
  static getNormal(e, t, n, o) {
    o.subVectors(n, t), an.subVectors(e, t), o.cross(an);
    const s = o.lengthSq();
    return s > 0 ? o.multiplyScalar(1 / Math.sqrt(s)) : o.set(0, 0, 0);
  }
  // static/instance method to calculate barycentric coordinates
  // based on: http://www.blackpawn.com/texts/pointinpoly/default.html
  static getBarycoord(e, t, n, o, s) {
    an.subVectors(o, t), Sn.subVectors(n, t), Ps.subVectors(e, t);
    const r = an.dot(an), a = an.dot(Sn), l = an.dot(Ps), c = Sn.dot(Sn), h = Sn.dot(Ps), d = r * c - a * a;
    if (d === 0)
      return s.set(0, 0, 0), null;
    const u = 1 / d, m = (c * l - a * h) * u, _ = (r * h - a * l) * u;
    return s.set(1 - m - _, _, m);
  }
  static containsPoint(e, t, n, o) {
    return this.getBarycoord(e, t, n, o, wn) === null ? !1 : wn.x >= 0 && wn.y >= 0 && wn.x + wn.y <= 1;
  }
  static getInterpolation(e, t, n, o, s, r, a, l) {
    return this.getBarycoord(e, t, n, o, wn) === null ? (l.x = 0, l.y = 0, "z" in l && (l.z = 0), "w" in l && (l.w = 0), null) : (l.setScalar(0), l.addScaledVector(s, wn.x), l.addScaledVector(r, wn.y), l.addScaledVector(a, wn.z), l);
  }
  static getInterpolatedAttribute(e, t, n, o, s, r) {
    return Us.setScalar(0), Ns.setScalar(0), Os.setScalar(0), Us.fromBufferAttribute(e, t), Ns.fromBufferAttribute(e, n), Os.fromBufferAttribute(e, o), r.setScalar(0), r.addScaledVector(Us, s.x), r.addScaledVector(Ns, s.y), r.addScaledVector(Os, s.z), r;
  }
  static isFrontFacing(e, t, n, o) {
    return an.subVectors(n, t), Sn.subVectors(e, t), an.cross(Sn).dot(o) < 0;
  }
  set(e, t, n) {
    return this.a.copy(e), this.b.copy(t), this.c.copy(n), this;
  }
  setFromPointsAndIndices(e, t, n, o) {
    return this.a.copy(e[t]), this.b.copy(e[n]), this.c.copy(e[o]), this;
  }
  setFromAttributeAndIndices(e, t, n, o) {
    return this.a.fromBufferAttribute(e, t), this.b.fromBufferAttribute(e, n), this.c.fromBufferAttribute(e, o), this;
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(e) {
    return this.a.copy(e.a), this.b.copy(e.b), this.c.copy(e.c), this;
  }
  getArea() {
    return an.subVectors(this.c, this.b), Sn.subVectors(this.a, this.b), an.cross(Sn).length() * 0.5;
  }
  getMidpoint(e) {
    return e.addVectors(this.a, this.b).add(this.c).multiplyScalar(1 / 3);
  }
  getNormal(e) {
    return cn.getNormal(this.a, this.b, this.c, e);
  }
  getPlane(e) {
    return e.setFromCoplanarPoints(this.a, this.b, this.c);
  }
  getBarycoord(e, t) {
    return cn.getBarycoord(e, this.a, this.b, this.c, t);
  }
  getInterpolation(e, t, n, o, s) {
    return cn.getInterpolation(e, this.a, this.b, this.c, t, n, o, s);
  }
  containsPoint(e) {
    return cn.containsPoint(e, this.a, this.b, this.c);
  }
  isFrontFacing(e) {
    return cn.isFrontFacing(this.a, this.b, this.c, e);
  }
  intersectsBox(e) {
    return e.intersectsTriangle(this);
  }
  closestPointToPoint(e, t) {
    const n = this.a, o = this.b, s = this.c;
    let r, a;
    Ti.subVectors(o, n), Ai.subVectors(s, n), Ls.subVectors(e, n);
    const l = Ti.dot(Ls), c = Ai.dot(Ls);
    if (l <= 0 && c <= 0)
      return t.copy(n);
    Ds.subVectors(e, o);
    const h = Ti.dot(Ds), d = Ai.dot(Ds);
    if (h >= 0 && d <= h)
      return t.copy(o);
    const u = l * d - h * c;
    if (u <= 0 && l >= 0 && h <= 0)
      return r = l / (l - h), t.copy(n).addScaledVector(Ti, r);
    Is.subVectors(e, s);
    const m = Ti.dot(Is), _ = Ai.dot(Is);
    if (_ >= 0 && m <= _)
      return t.copy(s);
    const g = m * c - l * _;
    if (g <= 0 && c >= 0 && _ <= 0)
      return a = c / (c - _), t.copy(n).addScaledVector(Ai, a);
    const p = h * _ - m * d;
    if (p <= 0 && d - h >= 0 && m - _ >= 0)
      return ja.subVectors(s, o), a = (d - h) / (d - h + (m - _)), t.copy(o).addScaledVector(ja, a);
    const f = 1 / (p + g + u);
    return r = g * f, a = u * f, t.copy(n).addScaledVector(Ti, r).addScaledVector(Ai, a);
  }
  equals(e) {
    return e.a.equals(this.a) && e.b.equals(this.b) && e.c.equals(this.c);
  }
}
const Rc = {
  aliceblue: 15792383,
  antiquewhite: 16444375,
  aqua: 65535,
  aquamarine: 8388564,
  azure: 15794175,
  beige: 16119260,
  bisque: 16770244,
  black: 0,
  blanchedalmond: 16772045,
  blue: 255,
  blueviolet: 9055202,
  brown: 10824234,
  burlywood: 14596231,
  cadetblue: 6266528,
  chartreuse: 8388352,
  chocolate: 13789470,
  coral: 16744272,
  cornflowerblue: 6591981,
  cornsilk: 16775388,
  crimson: 14423100,
  cyan: 65535,
  darkblue: 139,
  darkcyan: 35723,
  darkgoldenrod: 12092939,
  darkgray: 11119017,
  darkgreen: 25600,
  darkgrey: 11119017,
  darkkhaki: 12433259,
  darkmagenta: 9109643,
  darkolivegreen: 5597999,
  darkorange: 16747520,
  darkorchid: 10040012,
  darkred: 9109504,
  darksalmon: 15308410,
  darkseagreen: 9419919,
  darkslateblue: 4734347,
  darkslategray: 3100495,
  darkslategrey: 3100495,
  darkturquoise: 52945,
  darkviolet: 9699539,
  deeppink: 16716947,
  deepskyblue: 49151,
  dimgray: 6908265,
  dimgrey: 6908265,
  dodgerblue: 2003199,
  firebrick: 11674146,
  floralwhite: 16775920,
  forestgreen: 2263842,
  fuchsia: 16711935,
  gainsboro: 14474460,
  ghostwhite: 16316671,
  gold: 16766720,
  goldenrod: 14329120,
  gray: 8421504,
  green: 32768,
  greenyellow: 11403055,
  grey: 8421504,
  honeydew: 15794160,
  hotpink: 16738740,
  indianred: 13458524,
  indigo: 4915330,
  ivory: 16777200,
  khaki: 15787660,
  lavender: 15132410,
  lavenderblush: 16773365,
  lawngreen: 8190976,
  lemonchiffon: 16775885,
  lightblue: 11393254,
  lightcoral: 15761536,
  lightcyan: 14745599,
  lightgoldenrodyellow: 16448210,
  lightgray: 13882323,
  lightgreen: 9498256,
  lightgrey: 13882323,
  lightpink: 16758465,
  lightsalmon: 16752762,
  lightseagreen: 2142890,
  lightskyblue: 8900346,
  lightslategray: 7833753,
  lightslategrey: 7833753,
  lightsteelblue: 11584734,
  lightyellow: 16777184,
  lime: 65280,
  limegreen: 3329330,
  linen: 16445670,
  magenta: 16711935,
  maroon: 8388608,
  mediumaquamarine: 6737322,
  mediumblue: 205,
  mediumorchid: 12211667,
  mediumpurple: 9662683,
  mediumseagreen: 3978097,
  mediumslateblue: 8087790,
  mediumspringgreen: 64154,
  mediumturquoise: 4772300,
  mediumvioletred: 13047173,
  midnightblue: 1644912,
  mintcream: 16121850,
  mistyrose: 16770273,
  moccasin: 16770229,
  navajowhite: 16768685,
  navy: 128,
  oldlace: 16643558,
  olive: 8421376,
  olivedrab: 7048739,
  orange: 16753920,
  orangered: 16729344,
  orchid: 14315734,
  palegoldenrod: 15657130,
  palegreen: 10025880,
  paleturquoise: 11529966,
  palevioletred: 14381203,
  papayawhip: 16773077,
  peachpuff: 16767673,
  peru: 13468991,
  pink: 16761035,
  plum: 14524637,
  powderblue: 11591910,
  purple: 8388736,
  rebeccapurple: 6697881,
  red: 16711680,
  rosybrown: 12357519,
  royalblue: 4286945,
  saddlebrown: 9127187,
  salmon: 16416882,
  sandybrown: 16032864,
  seagreen: 3050327,
  seashell: 16774638,
  sienna: 10506797,
  silver: 12632256,
  skyblue: 8900331,
  slateblue: 6970061,
  slategray: 7372944,
  slategrey: 7372944,
  snow: 16775930,
  springgreen: 65407,
  steelblue: 4620980,
  tan: 13808780,
  teal: 32896,
  thistle: 14204888,
  tomato: 16737095,
  turquoise: 4251856,
  violet: 15631086,
  wheat: 16113331,
  white: 16777215,
  whitesmoke: 16119285,
  yellow: 16776960,
  yellowgreen: 10145074
}, kn = { h: 0, s: 0, l: 0 }, Uo = { h: 0, s: 0, l: 0 };
function ks(i, e, t) {
  return t < 0 && (t += 1), t > 1 && (t -= 1), t < 1 / 6 ? i + (e - i) * 6 * t : t < 1 / 2 ? e : t < 2 / 3 ? i + (e - i) * 6 * (2 / 3 - t) : i;
}
class ot {
  constructor(e, t, n) {
    return this.isColor = !0, this.r = 1, this.g = 1, this.b = 1, this.set(e, t, n);
  }
  set(e, t, n) {
    if (t === void 0 && n === void 0) {
      const o = e;
      o && o.isColor ? this.copy(o) : typeof o == "number" ? this.setHex(o) : typeof o == "string" && this.setStyle(o);
    } else
      this.setRGB(e, t, n);
    return this;
  }
  setScalar(e) {
    return this.r = e, this.g = e, this.b = e, this;
  }
  setHex(e, t = Ut) {
    return e = Math.floor(e), this.r = (e >> 16 & 255) / 255, this.g = (e >> 8 & 255) / 255, this.b = (e & 255) / 255, st.toWorkingColorSpace(this, t), this;
  }
  setRGB(e, t, n, o = st.workingColorSpace) {
    return this.r = e, this.g = t, this.b = n, st.toWorkingColorSpace(this, o), this;
  }
  setHSL(e, t, n, o = st.workingColorSpace) {
    if (e = th(e, 1), t = Nt(t, 0, 1), n = Nt(n, 0, 1), t === 0)
      this.r = this.g = this.b = n;
    else {
      const s = n <= 0.5 ? n * (1 + t) : n + t - n * t, r = 2 * n - s;
      this.r = ks(r, s, e + 1 / 3), this.g = ks(r, s, e), this.b = ks(r, s, e - 1 / 3);
    }
    return st.toWorkingColorSpace(this, o), this;
  }
  setStyle(e, t = Ut) {
    function n(s) {
      s !== void 0 && parseFloat(s) < 1 && console.warn("THREE.Color: Alpha component of " + e + " will be ignored.");
    }
    let o;
    if (o = /^(\w+)\(([^\)]*)\)/.exec(e)) {
      let s;
      const r = o[1], a = o[2];
      switch (r) {
        case "rgb":
        case "rgba":
          if (s = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))
            return n(s[4]), this.setRGB(
              Math.min(255, parseInt(s[1], 10)) / 255,
              Math.min(255, parseInt(s[2], 10)) / 255,
              Math.min(255, parseInt(s[3], 10)) / 255,
              t
            );
          if (s = /^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))
            return n(s[4]), this.setRGB(
              Math.min(100, parseInt(s[1], 10)) / 100,
              Math.min(100, parseInt(s[2], 10)) / 100,
              Math.min(100, parseInt(s[3], 10)) / 100,
              t
            );
          break;
        case "hsl":
        case "hsla":
          if (s = /^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))
            return n(s[4]), this.setHSL(
              parseFloat(s[1]) / 360,
              parseFloat(s[2]) / 100,
              parseFloat(s[3]) / 100,
              t
            );
          break;
        default:
          console.warn("THREE.Color: Unknown color model " + e);
      }
    } else if (o = /^\#([A-Fa-f\d]+)$/.exec(e)) {
      const s = o[1], r = s.length;
      if (r === 3)
        return this.setRGB(
          parseInt(s.charAt(0), 16) / 15,
          parseInt(s.charAt(1), 16) / 15,
          parseInt(s.charAt(2), 16) / 15,
          t
        );
      if (r === 6)
        return this.setHex(parseInt(s, 16), t);
      console.warn("THREE.Color: Invalid hex color " + e);
    } else if (e && e.length > 0)
      return this.setColorName(e, t);
    return this;
  }
  setColorName(e, t = Ut) {
    const n = Rc[e.toLowerCase()];
    return n !== void 0 ? this.setHex(n, t) : console.warn("THREE.Color: Unknown color " + e), this;
  }
  clone() {
    return new this.constructor(this.r, this.g, this.b);
  }
  copy(e) {
    return this.r = e.r, this.g = e.g, this.b = e.b, this;
  }
  copySRGBToLinear(e) {
    return this.r = Cn(e.r), this.g = Cn(e.g), this.b = Cn(e.b), this;
  }
  copyLinearToSRGB(e) {
    return this.r = $i(e.r), this.g = $i(e.g), this.b = $i(e.b), this;
  }
  convertSRGBToLinear() {
    return this.copySRGBToLinear(this), this;
  }
  convertLinearToSRGB() {
    return this.copyLinearToSRGB(this), this;
  }
  getHex(e = Ut) {
    return st.fromWorkingColorSpace(Dt.copy(this), e), Math.round(Nt(Dt.r * 255, 0, 255)) * 65536 + Math.round(Nt(Dt.g * 255, 0, 255)) * 256 + Math.round(Nt(Dt.b * 255, 0, 255));
  }
  getHexString(e = Ut) {
    return ("000000" + this.getHex(e).toString(16)).slice(-6);
  }
  getHSL(e, t = st.workingColorSpace) {
    st.fromWorkingColorSpace(Dt.copy(this), t);
    const n = Dt.r, o = Dt.g, s = Dt.b, r = Math.max(n, o, s), a = Math.min(n, o, s);
    let l, c;
    const h = (a + r) / 2;
    if (a === r)
      l = 0, c = 0;
    else {
      const d = r - a;
      switch (c = h <= 0.5 ? d / (r + a) : d / (2 - r - a), r) {
        case n:
          l = (o - s) / d + (o < s ? 6 : 0);
          break;
        case o:
          l = (s - n) / d + 2;
          break;
        case s:
          l = (n - o) / d + 4;
          break;
      }
      l /= 6;
    }
    return e.h = l, e.s = c, e.l = h, e;
  }
  getRGB(e, t = st.workingColorSpace) {
    return st.fromWorkingColorSpace(Dt.copy(this), t), e.r = Dt.r, e.g = Dt.g, e.b = Dt.b, e;
  }
  getStyle(e = Ut) {
    st.fromWorkingColorSpace(Dt.copy(this), e);
    const t = Dt.r, n = Dt.g, o = Dt.b;
    return e !== Ut ? `color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${o.toFixed(3)})` : `rgb(${Math.round(t * 255)},${Math.round(n * 255)},${Math.round(o * 255)})`;
  }
  offsetHSL(e, t, n) {
    return this.getHSL(kn), this.setHSL(kn.h + e, kn.s + t, kn.l + n);
  }
  add(e) {
    return this.r += e.r, this.g += e.g, this.b += e.b, this;
  }
  addColors(e, t) {
    return this.r = e.r + t.r, this.g = e.g + t.g, this.b = e.b + t.b, this;
  }
  addScalar(e) {
    return this.r += e, this.g += e, this.b += e, this;
  }
  sub(e) {
    return this.r = Math.max(0, this.r - e.r), this.g = Math.max(0, this.g - e.g), this.b = Math.max(0, this.b - e.b), this;
  }
  multiply(e) {
    return this.r *= e.r, this.g *= e.g, this.b *= e.b, this;
  }
  multiplyScalar(e) {
    return this.r *= e, this.g *= e, this.b *= e, this;
  }
  lerp(e, t) {
    return this.r += (e.r - this.r) * t, this.g += (e.g - this.g) * t, this.b += (e.b - this.b) * t, this;
  }
  lerpColors(e, t, n) {
    return this.r = e.r + (t.r - e.r) * n, this.g = e.g + (t.g - e.g) * n, this.b = e.b + (t.b - e.b) * n, this;
  }
  lerpHSL(e, t) {
    this.getHSL(kn), e.getHSL(Uo);
    const n = vs(kn.h, Uo.h, t), o = vs(kn.s, Uo.s, t), s = vs(kn.l, Uo.l, t);
    return this.setHSL(n, o, s), this;
  }
  setFromVector3(e) {
    return this.r = e.x, this.g = e.y, this.b = e.z, this;
  }
  applyMatrix3(e) {
    const t = this.r, n = this.g, o = this.b, s = e.elements;
    return this.r = s[0] * t + s[3] * n + s[6] * o, this.g = s[1] * t + s[4] * n + s[7] * o, this.b = s[2] * t + s[5] * n + s[8] * o, this;
  }
  equals(e) {
    return e.r === this.r && e.g === this.g && e.b === this.b;
  }
  fromArray(e, t = 0) {
    return this.r = e[t], this.g = e[t + 1], this.b = e[t + 2], this;
  }
  toArray(e = [], t = 0) {
    return e[t] = this.r, e[t + 1] = this.g, e[t + 2] = this.b, e;
  }
  fromBufferAttribute(e, t) {
    return this.r = e.getX(t), this.g = e.getY(t), this.b = e.getZ(t), this;
  }
  toJSON() {
    return this.getHex();
  }
  *[Symbol.iterator]() {
    yield this.r, yield this.g, yield this.b;
  }
}
const Dt = /* @__PURE__ */ new ot();
ot.NAMES = Rc;
let bh = 0;
class io extends gi {
  static get type() {
    return "Material";
  }
  get type() {
    return this.constructor.type;
  }
  set type(e) {
  }
  constructor() {
    super(), this.isMaterial = !0, Object.defineProperty(this, "id", { value: bh++ }), this.uuid = Mo(), this.name = "", this.blending = Xi, this.side = Pn, this.vertexColors = !1, this.opacity = 1, this.transparent = !1, this.alphaHash = !1, this.blendSrc = lr, this.blendDst = cr, this.blendEquation = si, this.blendSrcAlpha = null, this.blendDstAlpha = null, this.blendEquationAlpha = null, this.blendColor = new ot(0, 0, 0), this.blendAlpha = 0, this.depthFunc = Yi, this.depthTest = !0, this.depthWrite = !0, this.stencilWriteMask = 255, this.stencilFunc = Pa, this.stencilRef = 0, this.stencilFuncMask = 255, this.stencilFail = xi, this.stencilZFail = xi, this.stencilZPass = xi, this.stencilWrite = !1, this.clippingPlanes = null, this.clipIntersection = !1, this.clipShadows = !1, this.shadowSide = null, this.colorWrite = !0, this.precision = null, this.polygonOffset = !1, this.polygonOffsetFactor = 0, this.polygonOffsetUnits = 0, this.dithering = !1, this.alphaToCoverage = !1, this.premultipliedAlpha = !1, this.forceSinglePass = !1, this.visible = !0, this.toneMapped = !0, this.userData = {}, this.version = 0, this._alphaTest = 0;
  }
  get alphaTest() {
    return this._alphaTest;
  }
  set alphaTest(e) {
    this._alphaTest > 0 != e > 0 && this.version++, this._alphaTest = e;
  }
  // onBeforeRender and onBeforeCompile only supported in WebGLRenderer
  onBeforeRender() {
  }
  onBeforeCompile() {
  }
  customProgramCacheKey() {
    return this.onBeforeCompile.toString();
  }
  setValues(e) {
    if (e !== void 0)
      for (const t in e) {
        const n = e[t];
        if (n === void 0) {
          console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);
          continue;
        }
        const o = this[t];
        if (o === void 0) {
          console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);
          continue;
        }
        o && o.isColor ? o.set(n) : o && o.isVector3 && n && n.isVector3 ? o.copy(n) : this[t] = n;
      }
  }
  toJSON(e) {
    const t = e === void 0 || typeof e == "string";
    t && (e = {
      textures: {},
      images: {}
    });
    const n = {
      metadata: {
        version: 4.6,
        type: "Material",
        generator: "Material.toJSON"
      }
    };
    n.uuid = this.uuid, n.type = this.type, this.name !== "" && (n.name = this.name), this.color && this.color.isColor && (n.color = this.color.getHex()), this.roughness !== void 0 && (n.roughness = this.roughness), this.metalness !== void 0 && (n.metalness = this.metalness), this.sheen !== void 0 && (n.sheen = this.sheen), this.sheenColor && this.sheenColor.isColor && (n.sheenColor = this.sheenColor.getHex()), this.sheenRoughness !== void 0 && (n.sheenRoughness = this.sheenRoughness), this.emissive && this.emissive.isColor && (n.emissive = this.emissive.getHex()), this.emissiveIntensity !== void 0 && this.emissiveIntensity !== 1 && (n.emissiveIntensity = this.emissiveIntensity), this.specular && this.specular.isColor && (n.specular = this.specular.getHex()), this.specularIntensity !== void 0 && (n.specularIntensity = this.specularIntensity), this.specularColor && this.specularColor.isColor && (n.specularColor = this.specularColor.getHex()), this.shininess !== void 0 && (n.shininess = this.shininess), this.clearcoat !== void 0 && (n.clearcoat = this.clearcoat), this.clearcoatRoughness !== void 0 && (n.clearcoatRoughness = this.clearcoatRoughness), this.clearcoatMap && this.clearcoatMap.isTexture && (n.clearcoatMap = this.clearcoatMap.toJSON(e).uuid), this.clearcoatRoughnessMap && this.clearcoatRoughnessMap.isTexture && (n.clearcoatRoughnessMap = this.clearcoatRoughnessMap.toJSON(e).uuid), this.clearcoatNormalMap && this.clearcoatNormalMap.isTexture && (n.clearcoatNormalMap = this.clearcoatNormalMap.toJSON(e).uuid, n.clearcoatNormalScale = this.clearcoatNormalScale.toArray()), this.dispersion !== void 0 && (n.dispersion = this.dispersion), this.iridescence !== void 0 && (n.iridescence = this.iridescence), this.iridescenceIOR !== void 0 && (n.iridescenceIOR = this.iridescenceIOR), this.iridescenceThicknessRange !== void 0 && (n.iridescenceThicknessRange = this.iridescenceThicknessRange), this.iridescenceMap && this.iridescenceMap.isTexture && (n.iridescenceMap = this.iridescenceMap.toJSON(e).uuid), this.iridescenceThicknessMap && this.iridescenceThicknessMap.isTexture && (n.iridescenceThicknessMap = this.iridescenceThicknessMap.toJSON(e).uuid), this.anisotropy !== void 0 && (n.anisotropy = this.anisotropy), this.anisotropyRotation !== void 0 && (n.anisotropyRotation = this.anisotropyRotation), this.anisotropyMap && this.anisotropyMap.isTexture && (n.anisotropyMap = this.anisotropyMap.toJSON(e).uuid), this.map && this.map.isTexture && (n.map = this.map.toJSON(e).uuid), this.matcap && this.matcap.isTexture && (n.matcap = this.matcap.toJSON(e).uuid), this.alphaMap && this.alphaMap.isTexture && (n.alphaMap = this.alphaMap.toJSON(e).uuid), this.lightMap && this.lightMap.isTexture && (n.lightMap = this.lightMap.toJSON(e).uuid, n.lightMapIntensity = this.lightMapIntensity), this.aoMap && this.aoMap.isTexture && (n.aoMap = this.aoMap.toJSON(e).uuid, n.aoMapIntensity = this.aoMapIntensity), this.bumpMap && this.bumpMap.isTexture && (n.bumpMap = this.bumpMap.toJSON(e).uuid, n.bumpScale = this.bumpScale), this.normalMap && this.normalMap.isTexture && (n.normalMap = this.normalMap.toJSON(e).uuid, n.normalMapType = this.normalMapType, n.normalScale = this.normalScale.toArray()), this.displacementMap && this.displacementMap.isTexture && (n.displacementMap = this.displacementMap.toJSON(e).uuid, n.displacementScale = this.displacementScale, n.displacementBias = this.displacementBias), this.roughnessMap && this.roughnessMap.isTexture && (n.roughnessMap = this.roughnessMap.toJSON(e).uuid), this.metalnessMap && this.metalnessMap.isTexture && (n.metalnessMap = this.metalnessMap.toJSON(e).uuid), this.emissiveMap && this.emissiveMap.isTexture && (n.emissiveMap = this.emissiveMap.toJSON(e).uuid), this.specularMap && this.specularMap.isTexture && (n.specularMap = this.specularMap.toJSON(e).uuid), this.specularIntensityMap && this.specularIntensityMap.isTexture && (n.specularIntensityMap = this.specularIntensityMap.toJSON(e).uuid), this.specularColorMap && this.specularColorMap.isTexture && (n.specularColorMap = this.specularColorMap.toJSON(e).uuid), this.envMap && this.envMap.isTexture && (n.envMap = this.envMap.toJSON(e).uuid, this.combine !== void 0 && (n.combine = this.combine)), this.envMapRotation !== void 0 && (n.envMapRotation = this.envMapRotation.toArray()), this.envMapIntensity !== void 0 && (n.envMapIntensity = this.envMapIntensity), this.reflectivity !== void 0 && (n.reflectivity = this.reflectivity), this.refractionRatio !== void 0 && (n.refractionRatio = this.refractionRatio), this.gradientMap && this.gradientMap.isTexture && (n.gradientMap = this.gradientMap.toJSON(e).uuid), this.transmission !== void 0 && (n.transmission = this.transmission), this.transmissionMap && this.transmissionMap.isTexture && (n.transmissionMap = this.transmissionMap.toJSON(e).uuid), this.thickness !== void 0 && (n.thickness = this.thickness), this.thicknessMap && this.thicknessMap.isTexture && (n.thicknessMap = this.thicknessMap.toJSON(e).uuid), this.attenuationDistance !== void 0 && this.attenuationDistance !== 1 / 0 && (n.attenuationDistance = this.attenuationDistance), this.attenuationColor !== void 0 && (n.attenuationColor = this.attenuationColor.getHex()), this.size !== void 0 && (n.size = this.size), this.shadowSide !== null && (n.shadowSide = this.shadowSide), this.sizeAttenuation !== void 0 && (n.sizeAttenuation = this.sizeAttenuation), this.blending !== Xi && (n.blending = this.blending), this.side !== Pn && (n.side = this.side), this.vertexColors === !0 && (n.vertexColors = !0), this.opacity < 1 && (n.opacity = this.opacity), this.transparent === !0 && (n.transparent = !0), this.blendSrc !== lr && (n.blendSrc = this.blendSrc), this.blendDst !== cr && (n.blendDst = this.blendDst), this.blendEquation !== si && (n.blendEquation = this.blendEquation), this.blendSrcAlpha !== null && (n.blendSrcAlpha = this.blendSrcAlpha), this.blendDstAlpha !== null && (n.blendDstAlpha = this.blendDstAlpha), this.blendEquationAlpha !== null && (n.blendEquationAlpha = this.blendEquationAlpha), this.blendColor && this.blendColor.isColor && (n.blendColor = this.blendColor.getHex()), this.blendAlpha !== 0 && (n.blendAlpha = this.blendAlpha), this.depthFunc !== Yi && (n.depthFunc = this.depthFunc), this.depthTest === !1 && (n.depthTest = this.depthTest), this.depthWrite === !1 && (n.depthWrite = this.depthWrite), this.colorWrite === !1 && (n.colorWrite = this.colorWrite), this.stencilWriteMask !== 255 && (n.stencilWriteMask = this.stencilWriteMask), this.stencilFunc !== Pa && (n.stencilFunc = this.stencilFunc), this.stencilRef !== 0 && (n.stencilRef = this.stencilRef), this.stencilFuncMask !== 255 && (n.stencilFuncMask = this.stencilFuncMask), this.stencilFail !== xi && (n.stencilFail = this.stencilFail), this.stencilZFail !== xi && (n.stencilZFail = this.stencilZFail), this.stencilZPass !== xi && (n.stencilZPass = this.stencilZPass), this.stencilWrite === !0 && (n.stencilWrite = this.stencilWrite), this.rotation !== void 0 && this.rotation !== 0 && (n.rotation = this.rotation), this.polygonOffset === !0 && (n.polygonOffset = !0), this.polygonOffsetFactor !== 0 && (n.polygonOffsetFactor = this.polygonOffsetFactor), this.polygonOffsetUnits !== 0 && (n.polygonOffsetUnits = this.polygonOffsetUnits), this.linewidth !== void 0 && this.linewidth !== 1 && (n.linewidth = this.linewidth), this.dashSize !== void 0 && (n.dashSize = this.dashSize), this.gapSize !== void 0 && (n.gapSize = this.gapSize), this.scale !== void 0 && (n.scale = this.scale), this.dithering === !0 && (n.dithering = !0), this.alphaTest > 0 && (n.alphaTest = this.alphaTest), this.alphaHash === !0 && (n.alphaHash = !0), this.alphaToCoverage === !0 && (n.alphaToCoverage = !0), this.premultipliedAlpha === !0 && (n.premultipliedAlpha = !0), this.forceSinglePass === !0 && (n.forceSinglePass = !0), this.wireframe === !0 && (n.wireframe = !0), this.wireframeLinewidth > 1 && (n.wireframeLinewidth = this.wireframeLinewidth), this.wireframeLinecap !== "round" && (n.wireframeLinecap = this.wireframeLinecap), this.wireframeLinejoin !== "round" && (n.wireframeLinejoin = this.wireframeLinejoin), this.flatShading === !0 && (n.flatShading = !0), this.visible === !1 && (n.visible = !1), this.toneMapped === !1 && (n.toneMapped = !1), this.fog === !1 && (n.fog = !1), Object.keys(this.userData).length > 0 && (n.userData = this.userData);
    function o(s) {
      const r = [];
      for (const a in s) {
        const l = s[a];
        delete l.metadata, r.push(l);
      }
      return r;
    }
    if (t) {
      const s = o(e.textures), r = o(e.images);
      s.length > 0 && (n.textures = s), r.length > 0 && (n.images = r);
    }
    return n;
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(e) {
    this.name = e.name, this.blending = e.blending, this.side = e.side, this.vertexColors = e.vertexColors, this.opacity = e.opacity, this.transparent = e.transparent, this.blendSrc = e.blendSrc, this.blendDst = e.blendDst, this.blendEquation = e.blendEquation, this.blendSrcAlpha = e.blendSrcAlpha, this.blendDstAlpha = e.blendDstAlpha, this.blendEquationAlpha = e.blendEquationAlpha, this.blendColor.copy(e.blendColor), this.blendAlpha = e.blendAlpha, this.depthFunc = e.depthFunc, this.depthTest = e.depthTest, this.depthWrite = e.depthWrite, this.stencilWriteMask = e.stencilWriteMask, this.stencilFunc = e.stencilFunc, this.stencilRef = e.stencilRef, this.stencilFuncMask = e.stencilFuncMask, this.stencilFail = e.stencilFail, this.stencilZFail = e.stencilZFail, this.stencilZPass = e.stencilZPass, this.stencilWrite = e.stencilWrite;
    const t = e.clippingPlanes;
    let n = null;
    if (t !== null) {
      const o = t.length;
      n = new Array(o);
      for (let s = 0; s !== o; ++s)
        n[s] = t[s].clone();
    }
    return this.clippingPlanes = n, this.clipIntersection = e.clipIntersection, this.clipShadows = e.clipShadows, this.shadowSide = e.shadowSide, this.colorWrite = e.colorWrite, this.precision = e.precision, this.polygonOffset = e.polygonOffset, this.polygonOffsetFactor = e.polygonOffsetFactor, this.polygonOffsetUnits = e.polygonOffsetUnits, this.dithering = e.dithering, this.alphaTest = e.alphaTest, this.alphaHash = e.alphaHash, this.alphaToCoverage = e.alphaToCoverage, this.premultipliedAlpha = e.premultipliedAlpha, this.forceSinglePass = e.forceSinglePass, this.visible = e.visible, this.toneMapped = e.toneMapped, this.userData = JSON.parse(JSON.stringify(e.userData)), this;
  }
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
  set needsUpdate(e) {
    e === !0 && this.version++;
  }
  onBuild() {
    console.warn("Material: onBuild() has been removed.");
  }
}
class la extends io {
  static get type() {
    return "MeshBasicMaterial";
  }
  constructor(e) {
    super(), this.isMeshBasicMaterial = !0, this.color = new ot(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new _n(), this.combine = lc, this.reflectivity = 1, this.refractionRatio = 0.98, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = !0, this.setValues(e);
  }
  copy(e) {
    return super.copy(e), this.color.copy(e.color), this.map = e.map, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.specularMap = e.specularMap, this.alphaMap = e.alphaMap, this.envMap = e.envMap, this.envMapRotation.copy(e.envMapRotation), this.combine = e.combine, this.reflectivity = e.reflectivity, this.refractionRatio = e.refractionRatio, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.fog = e.fog, this;
  }
}
const St = /* @__PURE__ */ new V(), No = /* @__PURE__ */ new Ye();
class pt {
  constructor(e, t, n = !1) {
    if (Array.isArray(e))
      throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");
    this.isBufferAttribute = !0, this.name = "", this.array = e, this.itemSize = t, this.count = e !== void 0 ? e.length / t : 0, this.normalized = n, this.usage = La, this.updateRanges = [], this.gpuType = hn, this.version = 0;
  }
  onUploadCallback() {
  }
  set needsUpdate(e) {
    e === !0 && this.version++;
  }
  setUsage(e) {
    return this.usage = e, this;
  }
  addUpdateRange(e, t) {
    this.updateRanges.push({ start: e, count: t });
  }
  clearUpdateRanges() {
    this.updateRanges.length = 0;
  }
  copy(e) {
    return this.name = e.name, this.array = new e.array.constructor(e.array), this.itemSize = e.itemSize, this.count = e.count, this.normalized = e.normalized, this.usage = e.usage, this.gpuType = e.gpuType, this;
  }
  copyAt(e, t, n) {
    e *= this.itemSize, n *= t.itemSize;
    for (let o = 0, s = this.itemSize; o < s; o++)
      this.array[e + o] = t.array[n + o];
    return this;
  }
  copyArray(e) {
    return this.array.set(e), this;
  }
  applyMatrix3(e) {
    if (this.itemSize === 2)
      for (let t = 0, n = this.count; t < n; t++)
        No.fromBufferAttribute(this, t), No.applyMatrix3(e), this.setXY(t, No.x, No.y);
    else if (this.itemSize === 3)
      for (let t = 0, n = this.count; t < n; t++)
        St.fromBufferAttribute(this, t), St.applyMatrix3(e), this.setXYZ(t, St.x, St.y, St.z);
    return this;
  }
  applyMatrix4(e) {
    for (let t = 0, n = this.count; t < n; t++)
      St.fromBufferAttribute(this, t), St.applyMatrix4(e), this.setXYZ(t, St.x, St.y, St.z);
    return this;
  }
  applyNormalMatrix(e) {
    for (let t = 0, n = this.count; t < n; t++)
      St.fromBufferAttribute(this, t), St.applyNormalMatrix(e), this.setXYZ(t, St.x, St.y, St.z);
    return this;
  }
  transformDirection(e) {
    for (let t = 0, n = this.count; t < n; t++)
      St.fromBufferAttribute(this, t), St.transformDirection(e), this.setXYZ(t, St.x, St.y, St.z);
    return this;
  }
  set(e, t = 0) {
    return this.array.set(e, t), this;
  }
  getComponent(e, t) {
    let n = this.array[e * this.itemSize + t];
    return this.normalized && (n = lo(n, this.array)), n;
  }
  setComponent(e, t, n) {
    return this.normalized && (n = zt(n, this.array)), this.array[e * this.itemSize + t] = n, this;
  }
  getX(e) {
    let t = this.array[e * this.itemSize];
    return this.normalized && (t = lo(t, this.array)), t;
  }
  setX(e, t) {
    return this.normalized && (t = zt(t, this.array)), this.array[e * this.itemSize] = t, this;
  }
  getY(e) {
    let t = this.array[e * this.itemSize + 1];
    return this.normalized && (t = lo(t, this.array)), t;
  }
  setY(e, t) {
    return this.normalized && (t = zt(t, this.array)), this.array[e * this.itemSize + 1] = t, this;
  }
  getZ(e) {
    let t = this.array[e * this.itemSize + 2];
    return this.normalized && (t = lo(t, this.array)), t;
  }
  setZ(e, t) {
    return this.normalized && (t = zt(t, this.array)), this.array[e * this.itemSize + 2] = t, this;
  }
  getW(e) {
    let t = this.array[e * this.itemSize + 3];
    return this.normalized && (t = lo(t, this.array)), t;
  }
  setW(e, t) {
    return this.normalized && (t = zt(t, this.array)), this.array[e * this.itemSize + 3] = t, this;
  }
  setXY(e, t, n) {
    return e *= this.itemSize, this.normalized && (t = zt(t, this.array), n = zt(n, this.array)), this.array[e + 0] = t, this.array[e + 1] = n, this;
  }
  setXYZ(e, t, n, o) {
    return e *= this.itemSize, this.normalized && (t = zt(t, this.array), n = zt(n, this.array), o = zt(o, this.array)), this.array[e + 0] = t, this.array[e + 1] = n, this.array[e + 2] = o, this;
  }
  setXYZW(e, t, n, o, s) {
    return e *= this.itemSize, this.normalized && (t = zt(t, this.array), n = zt(n, this.array), o = zt(o, this.array), s = zt(s, this.array)), this.array[e + 0] = t, this.array[e + 1] = n, this.array[e + 2] = o, this.array[e + 3] = s, this;
  }
  onUpload(e) {
    return this.onUploadCallback = e, this;
  }
  clone() {
    return new this.constructor(this.array, this.itemSize).copy(this);
  }
  toJSON() {
    const e = {
      itemSize: this.itemSize,
      type: this.array.constructor.name,
      array: Array.from(this.array),
      normalized: this.normalized
    };
    return this.name !== "" && (e.name = this.name), this.usage !== La && (e.usage = this.usage), e;
  }
}
class Cc extends pt {
  constructor(e, t, n) {
    super(new Uint16Array(e), t, n);
  }
}
class Pc extends pt {
  constructor(e, t, n) {
    super(new Uint32Array(e), t, n);
  }
}
class mn extends pt {
  constructor(e, t, n) {
    super(new Float32Array(e), t, n);
  }
}
let vh = 0;
const en = /* @__PURE__ */ new Mt(), Fs = /* @__PURE__ */ new Pt(), Ri = /* @__PURE__ */ new V(), qt = /* @__PURE__ */ new no(), fo = /* @__PURE__ */ new no(), Rt = /* @__PURE__ */ new V();
class nn extends gi {
  constructor() {
    super(), this.isBufferGeometry = !0, Object.defineProperty(this, "id", { value: vh++ }), this.uuid = Mo(), this.name = "", this.type = "BufferGeometry", this.index = null, this.indirect = null, this.attributes = {}, this.morphAttributes = {}, this.morphTargetsRelative = !1, this.groups = [], this.boundingBox = null, this.boundingSphere = null, this.drawRange = { start: 0, count: 1 / 0 }, this.userData = {};
  }
  getIndex() {
    return this.index;
  }
  setIndex(e) {
    return Array.isArray(e) ? this.index = new (Sc(e) ? Pc : Cc)(e, 1) : this.index = e, this;
  }
  setIndirect(e) {
    return this.indirect = e, this;
  }
  getIndirect() {
    return this.indirect;
  }
  getAttribute(e) {
    return this.attributes[e];
  }
  setAttribute(e, t) {
    return this.attributes[e] = t, this;
  }
  deleteAttribute(e) {
    return delete this.attributes[e], this;
  }
  hasAttribute(e) {
    return this.attributes[e] !== void 0;
  }
  addGroup(e, t, n = 0) {
    this.groups.push({
      start: e,
      count: t,
      materialIndex: n
    });
  }
  clearGroups() {
    this.groups = [];
  }
  setDrawRange(e, t) {
    this.drawRange.start = e, this.drawRange.count = t;
  }
  applyMatrix4(e) {
    const t = this.attributes.position;
    t !== void 0 && (t.applyMatrix4(e), t.needsUpdate = !0);
    const n = this.attributes.normal;
    if (n !== void 0) {
      const s = new Ke().getNormalMatrix(e);
      n.applyNormalMatrix(s), n.needsUpdate = !0;
    }
    const o = this.attributes.tangent;
    return o !== void 0 && (o.transformDirection(e), o.needsUpdate = !0), this.boundingBox !== null && this.computeBoundingBox(), this.boundingSphere !== null && this.computeBoundingSphere(), this;
  }
  applyQuaternion(e) {
    return en.makeRotationFromQuaternion(e), this.applyMatrix4(en), this;
  }
  rotateX(e) {
    return en.makeRotationX(e), this.applyMatrix4(en), this;
  }
  rotateY(e) {
    return en.makeRotationY(e), this.applyMatrix4(en), this;
  }
  rotateZ(e) {
    return en.makeRotationZ(e), this.applyMatrix4(en), this;
  }
  translate(e, t, n) {
    return en.makeTranslation(e, t, n), this.applyMatrix4(en), this;
  }
  scale(e, t, n) {
    return en.makeScale(e, t, n), this.applyMatrix4(en), this;
  }
  lookAt(e) {
    return Fs.lookAt(e), Fs.updateMatrix(), this.applyMatrix4(Fs.matrix), this;
  }
  center() {
    return this.computeBoundingBox(), this.boundingBox.getCenter(Ri).negate(), this.translate(Ri.x, Ri.y, Ri.z), this;
  }
  setFromPoints(e) {
    const t = this.getAttribute("position");
    if (t === void 0) {
      const n = [];
      for (let o = 0, s = e.length; o < s; o++) {
        const r = e[o];
        n.push(r.x, r.y, r.z || 0);
      }
      this.setAttribute("position", new mn(n, 3));
    } else {
      for (let n = 0, o = t.count; n < o; n++) {
        const s = e[n];
        t.setXYZ(n, s.x, s.y, s.z || 0);
      }
      e.length > t.count && console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."), t.needsUpdate = !0;
    }
    return this;
  }
  computeBoundingBox() {
    this.boundingBox === null && (this.boundingBox = new no());
    const e = this.attributes.position, t = this.morphAttributes.position;
    if (e && e.isGLBufferAttribute) {
      console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this), this.boundingBox.set(
        new V(-1 / 0, -1 / 0, -1 / 0),
        new V(1 / 0, 1 / 0, 1 / 0)
      );
      return;
    }
    if (e !== void 0) {
      if (this.boundingBox.setFromBufferAttribute(e), t)
        for (let n = 0, o = t.length; n < o; n++) {
          const s = t[n];
          qt.setFromBufferAttribute(s), this.morphTargetsRelative ? (Rt.addVectors(this.boundingBox.min, qt.min), this.boundingBox.expandByPoint(Rt), Rt.addVectors(this.boundingBox.max, qt.max), this.boundingBox.expandByPoint(Rt)) : (this.boundingBox.expandByPoint(qt.min), this.boundingBox.expandByPoint(qt.max));
        }
    } else
      this.boundingBox.makeEmpty();
    (isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) && console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.', this);
  }
  computeBoundingSphere() {
    this.boundingSphere === null && (this.boundingSphere = new aa());
    const e = this.attributes.position, t = this.morphAttributes.position;
    if (e && e.isGLBufferAttribute) {
      console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this), this.boundingSphere.set(new V(), 1 / 0);
      return;
    }
    if (e) {
      const n = this.boundingSphere.center;
      if (qt.setFromBufferAttribute(e), t)
        for (let s = 0, r = t.length; s < r; s++) {
          const a = t[s];
          fo.setFromBufferAttribute(a), this.morphTargetsRelative ? (Rt.addVectors(qt.min, fo.min), qt.expandByPoint(Rt), Rt.addVectors(qt.max, fo.max), qt.expandByPoint(Rt)) : (qt.expandByPoint(fo.min), qt.expandByPoint(fo.max));
        }
      qt.getCenter(n);
      let o = 0;
      for (let s = 0, r = e.count; s < r; s++)
        Rt.fromBufferAttribute(e, s), o = Math.max(o, n.distanceToSquared(Rt));
      if (t)
        for (let s = 0, r = t.length; s < r; s++) {
          const a = t[s], l = this.morphTargetsRelative;
          for (let c = 0, h = a.count; c < h; c++)
            Rt.fromBufferAttribute(a, c), l && (Ri.fromBufferAttribute(e, c), Rt.add(Ri)), o = Math.max(o, n.distanceToSquared(Rt));
        }
      this.boundingSphere.radius = Math.sqrt(o), isNaN(this.boundingSphere.radius) && console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.', this);
    }
  }
  computeTangents() {
    const e = this.index, t = this.attributes;
    if (e === null || t.position === void 0 || t.normal === void 0 || t.uv === void 0) {
      console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");
      return;
    }
    const n = t.position, o = t.normal, s = t.uv;
    this.hasAttribute("tangent") === !1 && this.setAttribute("tangent", new pt(new Float32Array(4 * n.count), 4));
    const r = this.getAttribute("tangent"), a = [], l = [];
    for (let C = 0; C < n.count; C++)
      a[C] = new V(), l[C] = new V();
    const c = new V(), h = new V(), d = new V(), u = new Ye(), m = new Ye(), _ = new Ye(), g = new V(), p = new V();
    function f(C, S, M) {
      c.fromBufferAttribute(n, C), h.fromBufferAttribute(n, S), d.fromBufferAttribute(n, M), u.fromBufferAttribute(s, C), m.fromBufferAttribute(s, S), _.fromBufferAttribute(s, M), h.sub(c), d.sub(c), m.sub(u), _.sub(u);
      const D = 1 / (m.x * _.y - _.x * m.y);
      isFinite(D) && (g.copy(h).multiplyScalar(_.y).addScaledVector(d, -m.y).multiplyScalar(D), p.copy(d).multiplyScalar(m.x).addScaledVector(h, -_.x).multiplyScalar(D), a[C].add(g), a[S].add(g), a[M].add(g), l[C].add(p), l[S].add(p), l[M].add(p));
    }
    let y = this.groups;
    y.length === 0 && (y = [{
      start: 0,
      count: e.count
    }]);
    for (let C = 0, S = y.length; C < S; ++C) {
      const M = y[C], D = M.start, W = M.count;
      for (let k = D, q = D + W; k < q; k += 3)
        f(
          e.getX(k + 0),
          e.getX(k + 1),
          e.getX(k + 2)
        );
    }
    const v = new V(), b = new V(), A = new V(), E = new V();
    function T(C) {
      A.fromBufferAttribute(o, C), E.copy(A);
      const S = a[C];
      v.copy(S), v.sub(A.multiplyScalar(A.dot(S))).normalize(), b.crossVectors(E, S);
      const D = b.dot(l[C]) < 0 ? -1 : 1;
      r.setXYZW(C, v.x, v.y, v.z, D);
    }
    for (let C = 0, S = y.length; C < S; ++C) {
      const M = y[C], D = M.start, W = M.count;
      for (let k = D, q = D + W; k < q; k += 3)
        T(e.getX(k + 0)), T(e.getX(k + 1)), T(e.getX(k + 2));
    }
  }
  computeVertexNormals() {
    const e = this.index, t = this.getAttribute("position");
    if (t !== void 0) {
      let n = this.getAttribute("normal");
      if (n === void 0)
        n = new pt(new Float32Array(t.count * 3), 3), this.setAttribute("normal", n);
      else
        for (let u = 0, m = n.count; u < m; u++)
          n.setXYZ(u, 0, 0, 0);
      const o = new V(), s = new V(), r = new V(), a = new V(), l = new V(), c = new V(), h = new V(), d = new V();
      if (e)
        for (let u = 0, m = e.count; u < m; u += 3) {
          const _ = e.getX(u + 0), g = e.getX(u + 1), p = e.getX(u + 2);
          o.fromBufferAttribute(t, _), s.fromBufferAttribute(t, g), r.fromBufferAttribute(t, p), h.subVectors(r, s), d.subVectors(o, s), h.cross(d), a.fromBufferAttribute(n, _), l.fromBufferAttribute(n, g), c.fromBufferAttribute(n, p), a.add(h), l.add(h), c.add(h), n.setXYZ(_, a.x, a.y, a.z), n.setXYZ(g, l.x, l.y, l.z), n.setXYZ(p, c.x, c.y, c.z);
        }
      else
        for (let u = 0, m = t.count; u < m; u += 3)
          o.fromBufferAttribute(t, u + 0), s.fromBufferAttribute(t, u + 1), r.fromBufferAttribute(t, u + 2), h.subVectors(r, s), d.subVectors(o, s), h.cross(d), n.setXYZ(u + 0, h.x, h.y, h.z), n.setXYZ(u + 1, h.x, h.y, h.z), n.setXYZ(u + 2, h.x, h.y, h.z);
      this.normalizeNormals(), n.needsUpdate = !0;
    }
  }
  normalizeNormals() {
    const e = this.attributes.normal;
    for (let t = 0, n = e.count; t < n; t++)
      Rt.fromBufferAttribute(e, t), Rt.normalize(), e.setXYZ(t, Rt.x, Rt.y, Rt.z);
  }
  toNonIndexed() {
    function e(a, l) {
      const c = a.array, h = a.itemSize, d = a.normalized, u = new c.constructor(l.length * h);
      let m = 0, _ = 0;
      for (let g = 0, p = l.length; g < p; g++) {
        a.isInterleavedBufferAttribute ? m = l[g] * a.data.stride + a.offset : m = l[g] * h;
        for (let f = 0; f < h; f++)
          u[_++] = c[m++];
      }
      return new pt(u, h, d);
    }
    if (this.index === null)
      return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."), this;
    const t = new nn(), n = this.index.array, o = this.attributes;
    for (const a in o) {
      const l = o[a], c = e(l, n);
      t.setAttribute(a, c);
    }
    const s = this.morphAttributes;
    for (const a in s) {
      const l = [], c = s[a];
      for (let h = 0, d = c.length; h < d; h++) {
        const u = c[h], m = e(u, n);
        l.push(m);
      }
      t.morphAttributes[a] = l;
    }
    t.morphTargetsRelative = this.morphTargetsRelative;
    const r = this.groups;
    for (let a = 0, l = r.length; a < l; a++) {
      const c = r[a];
      t.addGroup(c.start, c.count, c.materialIndex);
    }
    return t;
  }
  toJSON() {
    const e = {
      metadata: {
        version: 4.6,
        type: "BufferGeometry",
        generator: "BufferGeometry.toJSON"
      }
    };
    if (e.uuid = this.uuid, e.type = this.type, this.name !== "" && (e.name = this.name), Object.keys(this.userData).length > 0 && (e.userData = this.userData), this.parameters !== void 0) {
      const l = this.parameters;
      for (const c in l)
        l[c] !== void 0 && (e[c] = l[c]);
      return e;
    }
    e.data = { attributes: {} };
    const t = this.index;
    t !== null && (e.data.index = {
      type: t.array.constructor.name,
      array: Array.prototype.slice.call(t.array)
    });
    const n = this.attributes;
    for (const l in n) {
      const c = n[l];
      e.data.attributes[l] = c.toJSON(e.data);
    }
    const o = {};
    let s = !1;
    for (const l in this.morphAttributes) {
      const c = this.morphAttributes[l], h = [];
      for (let d = 0, u = c.length; d < u; d++) {
        const m = c[d];
        h.push(m.toJSON(e.data));
      }
      h.length > 0 && (o[l] = h, s = !0);
    }
    s && (e.data.morphAttributes = o, e.data.morphTargetsRelative = this.morphTargetsRelative);
    const r = this.groups;
    r.length > 0 && (e.data.groups = JSON.parse(JSON.stringify(r)));
    const a = this.boundingSphere;
    return a !== null && (e.data.boundingSphere = {
      center: a.center.toArray(),
      radius: a.radius
    }), e;
  }
  clone() {
    return new this.constructor().copy(this);
  }
  copy(e) {
    this.index = null, this.attributes = {}, this.morphAttributes = {}, this.groups = [], this.boundingBox = null, this.boundingSphere = null;
    const t = {};
    this.name = e.name;
    const n = e.index;
    n !== null && this.setIndex(n.clone(t));
    const o = e.attributes;
    for (const c in o) {
      const h = o[c];
      this.setAttribute(c, h.clone(t));
    }
    const s = e.morphAttributes;
    for (const c in s) {
      const h = [], d = s[c];
      for (let u = 0, m = d.length; u < m; u++)
        h.push(d[u].clone(t));
      this.morphAttributes[c] = h;
    }
    this.morphTargetsRelative = e.morphTargetsRelative;
    const r = e.groups;
    for (let c = 0, h = r.length; c < h; c++) {
      const d = r[c];
      this.addGroup(d.start, d.count, d.materialIndex);
    }
    const a = e.boundingBox;
    a !== null && (this.boundingBox = a.clone());
    const l = e.boundingSphere;
    return l !== null && (this.boundingSphere = l.clone()), this.drawRange.start = e.drawRange.start, this.drawRange.count = e.drawRange.count, this.userData = e.userData, this;
  }
  dispose() {
    this.dispatchEvent({ type: "dispose" });
  }
}
const Ba = /* @__PURE__ */ new Mt(), Qn = /* @__PURE__ */ new Tc(), Oo = /* @__PURE__ */ new aa(), Ya = /* @__PURE__ */ new V(), ko = /* @__PURE__ */ new V(), Fo = /* @__PURE__ */ new V(), zo = /* @__PURE__ */ new V(), zs = /* @__PURE__ */ new V(), Ho = /* @__PURE__ */ new V(), Za = /* @__PURE__ */ new V(), Vo = /* @__PURE__ */ new V();
class mt extends Pt {
  constructor(e = new nn(), t = new la()) {
    super(), this.isMesh = !0, this.type = "Mesh", this.geometry = e, this.material = t, this.updateMorphTargets();
  }
  copy(e, t) {
    return super.copy(e, t), e.morphTargetInfluences !== void 0 && (this.morphTargetInfluences = e.morphTargetInfluences.slice()), e.morphTargetDictionary !== void 0 && (this.morphTargetDictionary = Object.assign({}, e.morphTargetDictionary)), this.material = Array.isArray(e.material) ? e.material.slice() : e.material, this.geometry = e.geometry, this;
  }
  updateMorphTargets() {
    const t = this.geometry.morphAttributes, n = Object.keys(t);
    if (n.length > 0) {
      const o = t[n[0]];
      if (o !== void 0) {
        this.morphTargetInfluences = [], this.morphTargetDictionary = {};
        for (let s = 0, r = o.length; s < r; s++) {
          const a = o[s].name || String(s);
          this.morphTargetInfluences.push(0), this.morphTargetDictionary[a] = s;
        }
      }
    }
  }
  getVertexPosition(e, t) {
    const n = this.geometry, o = n.attributes.position, s = n.morphAttributes.position, r = n.morphTargetsRelative;
    t.fromBufferAttribute(o, e);
    const a = this.morphTargetInfluences;
    if (s && a) {
      Ho.set(0, 0, 0);
      for (let l = 0, c = s.length; l < c; l++) {
        const h = a[l], d = s[l];
        h !== 0 && (zs.fromBufferAttribute(d, e), r ? Ho.addScaledVector(zs, h) : Ho.addScaledVector(zs.sub(t), h));
      }
      t.add(Ho);
    }
    return t;
  }
  raycast(e, t) {
    const n = this.geometry, o = this.material, s = this.matrixWorld;
    o !== void 0 && (n.boundingSphere === null && n.computeBoundingSphere(), Oo.copy(n.boundingSphere), Oo.applyMatrix4(s), Qn.copy(e.ray).recast(e.near), !(Oo.containsPoint(Qn.origin) === !1 && (Qn.intersectSphere(Oo, Ya) === null || Qn.origin.distanceToSquared(Ya) > (e.far - e.near) ** 2)) && (Ba.copy(s).invert(), Qn.copy(e.ray).applyMatrix4(Ba), !(n.boundingBox !== null && Qn.intersectsBox(n.boundingBox) === !1) && this._computeIntersections(e, t, Qn)));
  }
  _computeIntersections(e, t, n) {
    let o;
    const s = this.geometry, r = this.material, a = s.index, l = s.attributes.position, c = s.attributes.uv, h = s.attributes.uv1, d = s.attributes.normal, u = s.groups, m = s.drawRange;
    if (a !== null)
      if (Array.isArray(r))
        for (let _ = 0, g = u.length; _ < g; _++) {
          const p = u[_], f = r[p.materialIndex], y = Math.max(p.start, m.start), v = Math.min(a.count, Math.min(p.start + p.count, m.start + m.count));
          for (let b = y, A = v; b < A; b += 3) {
            const E = a.getX(b), T = a.getX(b + 1), C = a.getX(b + 2);
            o = Go(this, f, e, n, c, h, d, E, T, C), o && (o.faceIndex = Math.floor(b / 3), o.face.materialIndex = p.materialIndex, t.push(o));
          }
        }
      else {
        const _ = Math.max(0, m.start), g = Math.min(a.count, m.start + m.count);
        for (let p = _, f = g; p < f; p += 3) {
          const y = a.getX(p), v = a.getX(p + 1), b = a.getX(p + 2);
          o = Go(this, r, e, n, c, h, d, y, v, b), o && (o.faceIndex = Math.floor(p / 3), t.push(o));
        }
      }
    else if (l !== void 0)
      if (Array.isArray(r))
        for (let _ = 0, g = u.length; _ < g; _++) {
          const p = u[_], f = r[p.materialIndex], y = Math.max(p.start, m.start), v = Math.min(l.count, Math.min(p.start + p.count, m.start + m.count));
          for (let b = y, A = v; b < A; b += 3) {
            const E = b, T = b + 1, C = b + 2;
            o = Go(this, f, e, n, c, h, d, E, T, C), o && (o.faceIndex = Math.floor(b / 3), o.face.materialIndex = p.materialIndex, t.push(o));
          }
        }
      else {
        const _ = Math.max(0, m.start), g = Math.min(l.count, m.start + m.count);
        for (let p = _, f = g; p < f; p += 3) {
          const y = p, v = p + 1, b = p + 2;
          o = Go(this, r, e, n, c, h, d, y, v, b), o && (o.faceIndex = Math.floor(p / 3), t.push(o));
        }
      }
  }
}
function yh(i, e, t, n, o, s, r, a) {
  let l;
  if (e.side === Ot ? l = n.intersectTriangle(r, s, o, !0, a) : l = n.intersectTriangle(o, s, r, e.side === Pn, a), l === null) return null;
  Vo.copy(a), Vo.applyMatrix4(i.matrixWorld);
  const c = t.ray.origin.distanceTo(Vo);
  return c < t.near || c > t.far ? null : {
    distance: c,
    point: Vo.clone(),
    object: i
  };
}
function Go(i, e, t, n, o, s, r, a, l, c) {
  i.getVertexPosition(a, ko), i.getVertexPosition(l, Fo), i.getVertexPosition(c, zo);
  const h = yh(i, e, t, n, ko, Fo, zo, Za);
  if (h) {
    const d = new V();
    cn.getBarycoord(Za, ko, Fo, zo, d), o && (h.uv = cn.getInterpolatedAttribute(o, a, l, c, d, new Ye())), s && (h.uv1 = cn.getInterpolatedAttribute(s, a, l, c, d, new Ye())), r && (h.normal = cn.getInterpolatedAttribute(r, a, l, c, d, new V()), h.normal.dot(n.direction) > 0 && h.normal.multiplyScalar(-1));
    const u = {
      a,
      b: l,
      c,
      normal: new V(),
      materialIndex: 0
    };
    cn.getNormal(ko, Fo, zo, u.normal), h.face = u, h.barycoord = d;
  }
  return h;
}
class oo extends nn {
  constructor(e = 1, t = 1, n = 1, o = 1, s = 1, r = 1) {
    super(), this.type = "BoxGeometry", this.parameters = {
      width: e,
      height: t,
      depth: n,
      widthSegments: o,
      heightSegments: s,
      depthSegments: r
    };
    const a = this;
    o = Math.floor(o), s = Math.floor(s), r = Math.floor(r);
    const l = [], c = [], h = [], d = [];
    let u = 0, m = 0;
    _("z", "y", "x", -1, -1, n, t, e, r, s, 0), _("z", "y", "x", 1, -1, n, t, -e, r, s, 1), _("x", "z", "y", 1, 1, e, n, t, o, r, 2), _("x", "z", "y", 1, -1, e, n, -t, o, r, 3), _("x", "y", "z", 1, -1, e, t, n, o, s, 4), _("x", "y", "z", -1, -1, e, t, -n, o, s, 5), this.setIndex(l), this.setAttribute("position", new mn(c, 3)), this.setAttribute("normal", new mn(h, 3)), this.setAttribute("uv", new mn(d, 2));
    function _(g, p, f, y, v, b, A, E, T, C, S) {
      const M = b / T, D = A / C, W = b / 2, k = A / 2, q = E / 2, ne = T + 1, O = C + 1;
      let $ = 0, F = 0;
      const ie = new V();
      for (let pe = 0; pe < O; pe++) {
        const ee = pe * D - k;
        for (let ue = 0; ue < ne; ue++) {
          const _e = ue * M - W;
          ie[g] = _e * y, ie[p] = ee * v, ie[f] = q, c.push(ie.x, ie.y, ie.z), ie[g] = 0, ie[p] = 0, ie[f] = E > 0 ? 1 : -1, h.push(ie.x, ie.y, ie.z), d.push(ue / T), d.push(1 - pe / C), $ += 1;
        }
      }
      for (let pe = 0; pe < C; pe++)
        for (let ee = 0; ee < T; ee++) {
          const ue = u + ee + ne * pe, _e = u + ee + ne * (pe + 1), G = u + (ee + 1) + ne * (pe + 1), N = u + (ee + 1) + ne * pe;
          l.push(ue, _e, N), l.push(_e, G, N), F += 6;
        }
      a.addGroup(m, F, S), m += F, u += $;
    }
  }
  copy(e) {
    return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
  }
  static fromJSON(e) {
    return new oo(e.width, e.height, e.depth, e.widthSegments, e.heightSegments, e.depthSegments);
  }
}
function eo(i) {
  const e = {};
  for (const t in i) {
    e[t] = {};
    for (const n in i[t]) {
      const o = i[t][n];
      o && (o.isColor || o.isMatrix3 || o.isMatrix4 || o.isVector2 || o.isVector3 || o.isVector4 || o.isTexture || o.isQuaternion) ? o.isRenderTargetTexture ? (console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."), e[t][n] = null) : e[t][n] = o.clone() : Array.isArray(o) ? e[t][n] = o.slice() : e[t][n] = o;
    }
  }
  return e;
}
function It(i) {
  const e = {};
  for (let t = 0; t < i.length; t++) {
    const n = eo(i[t]);
    for (const o in n)
      e[o] = n[o];
  }
  return e;
}
function Mh(i) {
  const e = [];
  for (let t = 0; t < i.length; t++)
    e.push(i[t].clone());
  return e;
}
function Lc(i) {
  const e = i.getRenderTarget();
  return e === null ? i.outputColorSpace : e.isXRRenderTarget === !0 ? e.texture.colorSpace : st.workingColorSpace;
}
const Sh = { clone: eo, merge: It };
var wh = `void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`, Eh = `void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;
class Yn extends io {
  static get type() {
    return "ShaderMaterial";
  }
  constructor(e) {
    super(), this.isShaderMaterial = !0, this.defines = {}, this.uniforms = {}, this.uniformsGroups = [], this.vertexShader = wh, this.fragmentShader = Eh, this.linewidth = 1, this.wireframe = !1, this.wireframeLinewidth = 1, this.fog = !1, this.lights = !1, this.clipping = !1, this.forceSinglePass = !0, this.extensions = {
      clipCullDistance: !1,
      // set to use vertex shader clipping
      multiDraw: !1
      // set to use vertex shader multi_draw / enable gl_DrawID
    }, this.defaultAttributeValues = {
      color: [1, 1, 1],
      uv: [0, 0],
      uv1: [0, 0]
    }, this.index0AttributeName = void 0, this.uniformsNeedUpdate = !1, this.glslVersion = null, e !== void 0 && this.setValues(e);
  }
  copy(e) {
    return super.copy(e), this.fragmentShader = e.fragmentShader, this.vertexShader = e.vertexShader, this.uniforms = eo(e.uniforms), this.uniformsGroups = Mh(e.uniformsGroups), this.defines = Object.assign({}, e.defines), this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.fog = e.fog, this.lights = e.lights, this.clipping = e.clipping, this.extensions = Object.assign({}, e.extensions), this.glslVersion = e.glslVersion, this;
  }
  toJSON(e) {
    const t = super.toJSON(e);
    t.glslVersion = this.glslVersion, t.uniforms = {};
    for (const o in this.uniforms) {
      const r = this.uniforms[o].value;
      r && r.isTexture ? t.uniforms[o] = {
        type: "t",
        value: r.toJSON(e).uuid
      } : r && r.isColor ? t.uniforms[o] = {
        type: "c",
        value: r.getHex()
      } : r && r.isVector2 ? t.uniforms[o] = {
        type: "v2",
        value: r.toArray()
      } : r && r.isVector3 ? t.uniforms[o] = {
        type: "v3",
        value: r.toArray()
      } : r && r.isVector4 ? t.uniforms[o] = {
        type: "v4",
        value: r.toArray()
      } : r && r.isMatrix3 ? t.uniforms[o] = {
        type: "m3",
        value: r.toArray()
      } : r && r.isMatrix4 ? t.uniforms[o] = {
        type: "m4",
        value: r.toArray()
      } : t.uniforms[o] = {
        value: r
      };
    }
    Object.keys(this.defines).length > 0 && (t.defines = this.defines), t.vertexShader = this.vertexShader, t.fragmentShader = this.fragmentShader, t.lights = this.lights, t.clipping = this.clipping;
    const n = {};
    for (const o in this.extensions)
      this.extensions[o] === !0 && (n[o] = !0);
    return Object.keys(n).length > 0 && (t.extensions = n), t;
  }
}
class Dc extends Pt {
  constructor() {
    super(), this.isCamera = !0, this.type = "Camera", this.matrixWorldInverse = new Mt(), this.projectionMatrix = new Mt(), this.projectionMatrixInverse = new Mt(), this.coordinateSystem = Rn;
  }
  copy(e, t) {
    return super.copy(e, t), this.matrixWorldInverse.copy(e.matrixWorldInverse), this.projectionMatrix.copy(e.projectionMatrix), this.projectionMatrixInverse.copy(e.projectionMatrixInverse), this.coordinateSystem = e.coordinateSystem, this;
  }
  getWorldDirection(e) {
    return super.getWorldDirection(e).negate();
  }
  updateMatrixWorld(e) {
    super.updateMatrixWorld(e), this.matrixWorldInverse.copy(this.matrixWorld).invert();
  }
  updateWorldMatrix(e, t) {
    super.updateWorldMatrix(e, t), this.matrixWorldInverse.copy(this.matrixWorld).invert();
  }
  clone() {
    return new this.constructor().copy(this);
  }
}
const Fn = /* @__PURE__ */ new V(), Ka = /* @__PURE__ */ new Ye(), Ja = /* @__PURE__ */ new Ye();
class Yt extends Dc {
  constructor(e = 50, t = 1, n = 0.1, o = 2e3) {
    super(), this.isPerspectiveCamera = !0, this.type = "PerspectiveCamera", this.fov = e, this.zoom = 1, this.near = n, this.far = o, this.focus = 10, this.aspect = t, this.view = null, this.filmGauge = 35, this.filmOffset = 0, this.updateProjectionMatrix();
  }
  copy(e, t) {
    return super.copy(e, t), this.fov = e.fov, this.zoom = e.zoom, this.near = e.near, this.far = e.far, this.focus = e.focus, this.aspect = e.aspect, this.view = e.view === null ? null : Object.assign({}, e.view), this.filmGauge = e.filmGauge, this.filmOffset = e.filmOffset, this;
  }
  /**
   * Sets the FOV by focal length in respect to the current .filmGauge.
   *
   * The default film gauge is 35, so that the focal length can be specified for
   * a 35mm (full frame) camera.
   *
   * Values for focal length and film gauge must have the same unit.
   */
  setFocalLength(e) {
    const t = 0.5 * this.getFilmHeight() / e;
    this.fov = jr * 2 * Math.atan(t), this.updateProjectionMatrix();
  }
  /**
   * Calculates the focal length from the current .fov and .filmGauge.
   */
  getFocalLength() {
    const e = Math.tan(is * 0.5 * this.fov);
    return 0.5 * this.getFilmHeight() / e;
  }
  getEffectiveFOV() {
    return jr * 2 * Math.atan(
      Math.tan(is * 0.5 * this.fov) / this.zoom
    );
  }
  getFilmWidth() {
    return this.filmGauge * Math.min(this.aspect, 1);
  }
  getFilmHeight() {
    return this.filmGauge / Math.max(this.aspect, 1);
  }
  /**
   * Computes the 2D bounds of the camera's viewable rectangle at a given distance along the viewing direction.
   * Sets minTarget and maxTarget to the coordinates of the lower-left and upper-right corners of the view rectangle.
   */
  getViewBounds(e, t, n) {
    Fn.set(-1, -1, 0.5).applyMatrix4(this.projectionMatrixInverse), t.set(Fn.x, Fn.y).multiplyScalar(-e / Fn.z), Fn.set(1, 1, 0.5).applyMatrix4(this.projectionMatrixInverse), n.set(Fn.x, Fn.y).multiplyScalar(-e / Fn.z);
  }
  /**
   * Computes the width and height of the camera's viewable rectangle at a given distance along the viewing direction.
   * Copies the result into the target Vector2, where x is width and y is height.
   */
  getViewSize(e, t) {
    return this.getViewBounds(e, Ka, Ja), t.subVectors(Ja, Ka);
  }
  /**
   * Sets an offset in a larger frustum. This is useful for multi-window or
   * multi-monitor/multi-machine setups.
   *
   * For example, if you have 3x2 monitors and each monitor is 1920x1080 and
   * the monitors are in grid like this
   *
   *   +---+---+---+
   *   | A | B | C |
   *   +---+---+---+
   *   | D | E | F |
   *   +---+---+---+
   *
   * then for each monitor you would call it like this
   *
   *   const w = 1920;
   *   const h = 1080;
   *   const fullWidth = w * 3;
   *   const fullHeight = h * 2;
   *
   *   --A--
   *   camera.setViewOffset( fullWidth, fullHeight, w * 0, h * 0, w, h );
   *   --B--
   *   camera.setViewOffset( fullWidth, fullHeight, w * 1, h * 0, w, h );
   *   --C--
   *   camera.setViewOffset( fullWidth, fullHeight, w * 2, h * 0, w, h );
   *   --D--
   *   camera.setViewOffset( fullWidth, fullHeight, w * 0, h * 1, w, h );
   *   --E--
   *   camera.setViewOffset( fullWidth, fullHeight, w * 1, h * 1, w, h );
   *   --F--
   *   camera.setViewOffset( fullWidth, fullHeight, w * 2, h * 1, w, h );
   *
   *   Note there is no reason monitors have to be the same size or in a grid.
   */
  setViewOffset(e, t, n, o, s, r) {
    this.aspect = e / t, this.view === null && (this.view = {
      enabled: !0,
      fullWidth: 1,
      fullHeight: 1,
      offsetX: 0,
      offsetY: 0,
      width: 1,
      height: 1
    }), this.view.enabled = !0, this.view.fullWidth = e, this.view.fullHeight = t, this.view.offsetX = n, this.view.offsetY = o, this.view.width = s, this.view.height = r, this.updateProjectionMatrix();
  }
  clearViewOffset() {
    this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
  }
  updateProjectionMatrix() {
    const e = this.near;
    let t = e * Math.tan(is * 0.5 * this.fov) / this.zoom, n = 2 * t, o = this.aspect * n, s = -0.5 * o;
    const r = this.view;
    if (this.view !== null && this.view.enabled) {
      const l = r.fullWidth, c = r.fullHeight;
      s += r.offsetX * o / l, t -= r.offsetY * n / c, o *= r.width / l, n *= r.height / c;
    }
    const a = this.filmOffset;
    a !== 0 && (s += e * a / this.getFilmWidth()), this.projectionMatrix.makePerspective(s, s + o, t, t - n, e, this.far, this.coordinateSystem), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
  toJSON(e) {
    const t = super.toJSON(e);
    return t.object.fov = this.fov, t.object.zoom = this.zoom, t.object.near = this.near, t.object.far = this.far, t.object.focus = this.focus, t.object.aspect = this.aspect, this.view !== null && (t.object.view = Object.assign({}, this.view)), t.object.filmGauge = this.filmGauge, t.object.filmOffset = this.filmOffset, t;
  }
}
const Ci = -90, Pi = 1;
class Th extends Pt {
  constructor(e, t, n) {
    super(), this.type = "CubeCamera", this.renderTarget = n, this.coordinateSystem = null, this.activeMipmapLevel = 0;
    const o = new Yt(Ci, Pi, e, t);
    o.layers = this.layers, this.add(o);
    const s = new Yt(Ci, Pi, e, t);
    s.layers = this.layers, this.add(s);
    const r = new Yt(Ci, Pi, e, t);
    r.layers = this.layers, this.add(r);
    const a = new Yt(Ci, Pi, e, t);
    a.layers = this.layers, this.add(a);
    const l = new Yt(Ci, Pi, e, t);
    l.layers = this.layers, this.add(l);
    const c = new Yt(Ci, Pi, e, t);
    c.layers = this.layers, this.add(c);
  }
  updateCoordinateSystem() {
    const e = this.coordinateSystem, t = this.children.concat(), [n, o, s, r, a, l] = t;
    for (const c of t) this.remove(c);
    if (e === Rn)
      n.up.set(0, 1, 0), n.lookAt(1, 0, 0), o.up.set(0, 1, 0), o.lookAt(-1, 0, 0), s.up.set(0, 0, -1), s.lookAt(0, 1, 0), r.up.set(0, 0, 1), r.lookAt(0, -1, 0), a.up.set(0, 1, 0), a.lookAt(0, 0, 1), l.up.set(0, 1, 0), l.lookAt(0, 0, -1);
    else if (e === as)
      n.up.set(0, -1, 0), n.lookAt(-1, 0, 0), o.up.set(0, -1, 0), o.lookAt(1, 0, 0), s.up.set(0, 0, 1), s.lookAt(0, 1, 0), r.up.set(0, 0, -1), r.lookAt(0, -1, 0), a.up.set(0, -1, 0), a.lookAt(0, 0, 1), l.up.set(0, -1, 0), l.lookAt(0, 0, -1);
    else
      throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: " + e);
    for (const c of t)
      this.add(c), c.updateMatrixWorld();
  }
  update(e, t) {
    this.parent === null && this.updateMatrixWorld();
    const { renderTarget: n, activeMipmapLevel: o } = this;
    this.coordinateSystem !== e.coordinateSystem && (this.coordinateSystem = e.coordinateSystem, this.updateCoordinateSystem());
    const [s, r, a, l, c, h] = this.children, d = e.getRenderTarget(), u = e.getActiveCubeFace(), m = e.getActiveMipmapLevel(), _ = e.xr.enabled;
    e.xr.enabled = !1;
    const g = n.texture.generateMipmaps;
    n.texture.generateMipmaps = !1, e.setRenderTarget(n, 0, o), e.render(t, s), e.setRenderTarget(n, 1, o), e.render(t, r), e.setRenderTarget(n, 2, o), e.render(t, a), e.setRenderTarget(n, 3, o), e.render(t, l), e.setRenderTarget(n, 4, o), e.render(t, c), n.texture.generateMipmaps = g, e.setRenderTarget(n, 5, o), e.render(t, h), e.setRenderTarget(d, u, m), e.xr.enabled = _, n.texture.needsPMREMUpdate = !0;
  }
}
class Ic extends Ct {
  constructor(e, t, n, o, s, r, a, l, c, h) {
    e = e !== void 0 ? e : [], t = t !== void 0 ? t : Zi, super(e, t, n, o, s, r, a, l, c, h), this.isCubeTexture = !0, this.flipY = !1;
  }
  get images() {
    return this.image;
  }
  set images(e) {
    this.image = e;
  }
}
class Ah extends ui {
  constructor(e = 1, t = {}) {
    super(e, e, t), this.isWebGLCubeRenderTarget = !0;
    const n = { width: e, height: e, depth: 1 }, o = [n, n, n, n, n, n];
    this.texture = new Ic(o, t.mapping, t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.format, t.type, t.anisotropy, t.colorSpace), this.texture.isRenderTargetTexture = !0, this.texture.generateMipmaps = t.generateMipmaps !== void 0 ? t.generateMipmaps : !1, this.texture.minFilter = t.minFilter !== void 0 ? t.minFilter : fn;
  }
  fromEquirectangularTexture(e, t) {
    this.texture.type = t.type, this.texture.colorSpace = t.colorSpace, this.texture.generateMipmaps = t.generateMipmaps, this.texture.minFilter = t.minFilter, this.texture.magFilter = t.magFilter;
    const n = {
      uniforms: {
        tEquirect: { value: null }
      },
      vertexShader: (
        /* glsl */
        `

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`
      ),
      fragmentShader: (
        /* glsl */
        `

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`
      )
    }, o = new oo(5, 5, 5), s = new Yn({
      name: "CubemapFromEquirect",
      uniforms: eo(n.uniforms),
      vertexShader: n.vertexShader,
      fragmentShader: n.fragmentShader,
      side: Ot,
      blending: jn
    });
    s.uniforms.tEquirect.value = t;
    const r = new mt(o, s), a = t.minFilter;
    return t.minFilter === li && (t.minFilter = fn), new Th(1, 10, this).update(e, r), t.minFilter = a, r.geometry.dispose(), r.material.dispose(), this;
  }
  clear(e, t, n, o) {
    const s = e.getRenderTarget();
    for (let r = 0; r < 6; r++)
      e.setRenderTarget(this, r), e.clear(t, n, o);
    e.setRenderTarget(s);
  }
}
const Hs = /* @__PURE__ */ new V(), Rh = /* @__PURE__ */ new V(), Ch = /* @__PURE__ */ new Ke();
class Hn {
  constructor(e = new V(1, 0, 0), t = 0) {
    this.isPlane = !0, this.normal = e, this.constant = t;
  }
  set(e, t) {
    return this.normal.copy(e), this.constant = t, this;
  }
  setComponents(e, t, n, o) {
    return this.normal.set(e, t, n), this.constant = o, this;
  }
  setFromNormalAndCoplanarPoint(e, t) {
    return this.normal.copy(e), this.constant = -t.dot(this.normal), this;
  }
  setFromCoplanarPoints(e, t, n) {
    const o = Hs.subVectors(n, t).cross(Rh.subVectors(e, t)).normalize();
    return this.setFromNormalAndCoplanarPoint(o, e), this;
  }
  copy(e) {
    return this.normal.copy(e.normal), this.constant = e.constant, this;
  }
  normalize() {
    const e = 1 / this.normal.length();
    return this.normal.multiplyScalar(e), this.constant *= e, this;
  }
  negate() {
    return this.constant *= -1, this.normal.negate(), this;
  }
  distanceToPoint(e) {
    return this.normal.dot(e) + this.constant;
  }
  distanceToSphere(e) {
    return this.distanceToPoint(e.center) - e.radius;
  }
  projectPoint(e, t) {
    return t.copy(e).addScaledVector(this.normal, -this.distanceToPoint(e));
  }
  intersectLine(e, t) {
    const n = e.delta(Hs), o = this.normal.dot(n);
    if (o === 0)
      return this.distanceToPoint(e.start) === 0 ? t.copy(e.start) : null;
    const s = -(e.start.dot(this.normal) + this.constant) / o;
    return s < 0 || s > 1 ? null : t.copy(e.start).addScaledVector(n, s);
  }
  intersectsLine(e) {
    const t = this.distanceToPoint(e.start), n = this.distanceToPoint(e.end);
    return t < 0 && n > 0 || n < 0 && t > 0;
  }
  intersectsBox(e) {
    return e.intersectsPlane(this);
  }
  intersectsSphere(e) {
    return e.intersectsPlane(this);
  }
  coplanarPoint(e) {
    return e.copy(this.normal).multiplyScalar(-this.constant);
  }
  applyMatrix4(e, t) {
    const n = t || Ch.getNormalMatrix(e), o = this.coplanarPoint(Hs).applyMatrix4(e), s = this.normal.applyMatrix3(n).normalize();
    return this.constant = -o.dot(s), this;
  }
  translate(e) {
    return this.constant -= e.dot(this.normal), this;
  }
  equals(e) {
    return e.normal.equals(this.normal) && e.constant === this.constant;
  }
  clone() {
    return new this.constructor().copy(this);
  }
}
const ei = /* @__PURE__ */ new aa(), Wo = /* @__PURE__ */ new V();
class ca {
  constructor(e = new Hn(), t = new Hn(), n = new Hn(), o = new Hn(), s = new Hn(), r = new Hn()) {
    this.planes = [e, t, n, o, s, r];
  }
  set(e, t, n, o, s, r) {
    const a = this.planes;
    return a[0].copy(e), a[1].copy(t), a[2].copy(n), a[3].copy(o), a[4].copy(s), a[5].copy(r), this;
  }
  copy(e) {
    const t = this.planes;
    for (let n = 0; n < 6; n++)
      t[n].copy(e.planes[n]);
    return this;
  }
  setFromProjectionMatrix(e, t = Rn) {
    const n = this.planes, o = e.elements, s = o[0], r = o[1], a = o[2], l = o[3], c = o[4], h = o[5], d = o[6], u = o[7], m = o[8], _ = o[9], g = o[10], p = o[11], f = o[12], y = o[13], v = o[14], b = o[15];
    if (n[0].setComponents(l - s, u - c, p - m, b - f).normalize(), n[1].setComponents(l + s, u + c, p + m, b + f).normalize(), n[2].setComponents(l + r, u + h, p + _, b + y).normalize(), n[3].setComponents(l - r, u - h, p - _, b - y).normalize(), n[4].setComponents(l - a, u - d, p - g, b - v).normalize(), t === Rn)
      n[5].setComponents(l + a, u + d, p + g, b + v).normalize();
    else if (t === as)
      n[5].setComponents(a, d, g, v).normalize();
    else
      throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: " + t);
    return this;
  }
  intersectsObject(e) {
    if (e.boundingSphere !== void 0)
      e.boundingSphere === null && e.computeBoundingSphere(), ei.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);
    else {
      const t = e.geometry;
      t.boundingSphere === null && t.computeBoundingSphere(), ei.copy(t.boundingSphere).applyMatrix4(e.matrixWorld);
    }
    return this.intersectsSphere(ei);
  }
  intersectsSprite(e) {
    return ei.center.set(0, 0, 0), ei.radius = 0.7071067811865476, ei.applyMatrix4(e.matrixWorld), this.intersectsSphere(ei);
  }
  intersectsSphere(e) {
    const t = this.planes, n = e.center, o = -e.radius;
    for (let s = 0; s < 6; s++)
      if (t[s].distanceToPoint(n) < o)
        return !1;
    return !0;
  }
  intersectsBox(e) {
    const t = this.planes;
    for (let n = 0; n < 6; n++) {
      const o = t[n];
      if (Wo.x = o.normal.x > 0 ? e.max.x : e.min.x, Wo.y = o.normal.y > 0 ? e.max.y : e.min.y, Wo.z = o.normal.z > 0 ? e.max.z : e.min.z, o.distanceToPoint(Wo) < 0)
        return !1;
    }
    return !0;
  }
  containsPoint(e) {
    const t = this.planes;
    for (let n = 0; n < 6; n++)
      if (t[n].distanceToPoint(e) < 0)
        return !1;
    return !0;
  }
  clone() {
    return new this.constructor().copy(this);
  }
}
function Uc() {
  let i = null, e = !1, t = null, n = null;
  function o(s, r) {
    t(s, r), n = i.requestAnimationFrame(o);
  }
  return {
    start: function() {
      e !== !0 && t !== null && (n = i.requestAnimationFrame(o), e = !0);
    },
    stop: function() {
      i.cancelAnimationFrame(n), e = !1;
    },
    setAnimationLoop: function(s) {
      t = s;
    },
    setContext: function(s) {
      i = s;
    }
  };
}
function Ph(i) {
  const e = /* @__PURE__ */ new WeakMap();
  function t(a, l) {
    const c = a.array, h = a.usage, d = c.byteLength, u = i.createBuffer();
    i.bindBuffer(l, u), i.bufferData(l, c, h), a.onUploadCallback();
    let m;
    if (c instanceof Float32Array)
      m = i.FLOAT;
    else if (c instanceof Uint16Array)
      a.isFloat16BufferAttribute ? m = i.HALF_FLOAT : m = i.UNSIGNED_SHORT;
    else if (c instanceof Int16Array)
      m = i.SHORT;
    else if (c instanceof Uint32Array)
      m = i.UNSIGNED_INT;
    else if (c instanceof Int32Array)
      m = i.INT;
    else if (c instanceof Int8Array)
      m = i.BYTE;
    else if (c instanceof Uint8Array)
      m = i.UNSIGNED_BYTE;
    else if (c instanceof Uint8ClampedArray)
      m = i.UNSIGNED_BYTE;
    else
      throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: " + c);
    return {
      buffer: u,
      type: m,
      bytesPerElement: c.BYTES_PER_ELEMENT,
      version: a.version,
      size: d
    };
  }
  function n(a, l, c) {
    const h = l.array, d = l.updateRanges;
    if (i.bindBuffer(c, a), d.length === 0)
      i.bufferSubData(c, 0, h);
    else {
      d.sort((m, _) => m.start - _.start);
      let u = 0;
      for (let m = 1; m < d.length; m++) {
        const _ = d[u], g = d[m];
        g.start <= _.start + _.count + 1 ? _.count = Math.max(
          _.count,
          g.start + g.count - _.start
        ) : (++u, d[u] = g);
      }
      d.length = u + 1;
      for (let m = 0, _ = d.length; m < _; m++) {
        const g = d[m];
        i.bufferSubData(
          c,
          g.start * h.BYTES_PER_ELEMENT,
          h,
          g.start,
          g.count
        );
      }
      l.clearUpdateRanges();
    }
    l.onUploadCallback();
  }
  function o(a) {
    return a.isInterleavedBufferAttribute && (a = a.data), e.get(a);
  }
  function s(a) {
    a.isInterleavedBufferAttribute && (a = a.data);
    const l = e.get(a);
    l && (i.deleteBuffer(l.buffer), e.delete(a));
  }
  function r(a, l) {
    if (a.isInterleavedBufferAttribute && (a = a.data), a.isGLBufferAttribute) {
      const h = e.get(a);
      (!h || h.version < a.version) && e.set(a, {
        buffer: a.buffer,
        type: a.type,
        bytesPerElement: a.elementSize,
        version: a.version
      });
      return;
    }
    const c = e.get(a);
    if (c === void 0)
      e.set(a, t(a, l));
    else if (c.version < a.version) {
      if (c.size !== a.array.byteLength)
        throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");
      n(c.buffer, a, l), c.version = a.version;
    }
  }
  return {
    get: o,
    remove: s,
    update: r
  };
}
class ms extends nn {
  constructor(e = 1, t = 1, n = 1, o = 1) {
    super(), this.type = "PlaneGeometry", this.parameters = {
      width: e,
      height: t,
      widthSegments: n,
      heightSegments: o
    };
    const s = e / 2, r = t / 2, a = Math.floor(n), l = Math.floor(o), c = a + 1, h = l + 1, d = e / a, u = t / l, m = [], _ = [], g = [], p = [];
    for (let f = 0; f < h; f++) {
      const y = f * u - r;
      for (let v = 0; v < c; v++) {
        const b = v * d - s;
        _.push(b, -y, 0), g.push(0, 0, 1), p.push(v / a), p.push(1 - f / l);
      }
    }
    for (let f = 0; f < l; f++)
      for (let y = 0; y < a; y++) {
        const v = y + c * f, b = y + c * (f + 1), A = y + 1 + c * (f + 1), E = y + 1 + c * f;
        m.push(v, b, E), m.push(b, A, E);
      }
    this.setIndex(m), this.setAttribute("position", new mn(_, 3)), this.setAttribute("normal", new mn(g, 3)), this.setAttribute("uv", new mn(p, 2));
  }
  copy(e) {
    return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
  }
  static fromJSON(e) {
    return new ms(e.width, e.height, e.widthSegments, e.heightSegments);
  }
}
var Lh = `#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`, Dh = `#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`, Ih = `#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`, Uh = `#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`, Nh = `#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`, Oh = `#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`, kh = `#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`, Fh = `#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`, zh = `#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`, Hh = `#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`, Vh = `vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`, Gh = `vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`, Wh = `float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`, Xh = `#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`, qh = `#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`, $h = `#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`, jh = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`, Bh = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`, Yh = `#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`, Zh = `#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`, Kh = `#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`, Jh = `#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`, Qh = `#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`, ed = `#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`, td = `#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`, nd = `vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`, id = `#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`, od = `#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`, sd = `#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`, rd = `#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`, ad = "gl_FragColor = linearToOutputTexel( gl_FragColor );", ld = `vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`, cd = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`, hd = `#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`, dd = `#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`, ud = `#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`, fd = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`, pd = `#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`, md = `#ifdef USE_FOG
	varying float vFogDepth;
#endif`, gd = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`, _d = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`, xd = `#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`, bd = `#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`, vd = `LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`, yd = `varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`, Md = `uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`, Sd = `#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`, wd = `ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`, Ed = `varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`, Td = `BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`, Ad = `varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`, Rd = `PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`, Cd = `struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`, Pd = `
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`, Ld = `#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`, Dd = `#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`, Id = `#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`, Ud = `#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`, Nd = `#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`, Od = `#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`, kd = `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`, Fd = `#ifdef USE_MAP
	uniform sampler2D map;
#endif`, zd = `#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`, Hd = `#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`, Vd = `float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`, Gd = `#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`, Wd = `#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`, Xd = `#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`, qd = `#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`, $d = `#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`, jd = `#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`, Bd = `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`, Yd = `#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`, Zd = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`, Kd = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`, Jd = `#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`, Qd = `#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`, eu = `#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`, tu = `#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`, nu = `#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`, iu = `#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`, ou = `#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`, su = `vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`, ru = `#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`, au = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`, lu = `#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`, cu = `#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`, hu = `float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`, du = `#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`, uu = `#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`, fu = `#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`, pu = `#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`, mu = `float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`, gu = `#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`, _u = `#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`, xu = `#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`, bu = `#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`, vu = `float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`, yu = `#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`, Mu = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`, Su = `#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`, wu = `#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`, Eu = `#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`, Tu = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`, Au = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`, Ru = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`, Cu = `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;
const Pu = `varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`, Lu = `uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, Du = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`, Iu = `#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, Uu = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`, Nu = `uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, Ou = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`, ku = `#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`, Fu = `#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`, zu = `#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`, Hu = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`, Vu = `uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`, Gu = `uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`, Wu = `uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`, Xu = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`, qu = `uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, $u = `#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, ju = `#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, Bu = `#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`, Yu = `#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, Zu = `#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`, Ku = `#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`, Ju = `#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, Qu = `#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, ef = `#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`, tf = `#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, nf = `#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, of = `#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`, sf = `uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`, rf = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`, af = `#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`, lf = `uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`, cf = `uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`, hf = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`, Qe = {
  alphahash_fragment: Lh,
  alphahash_pars_fragment: Dh,
  alphamap_fragment: Ih,
  alphamap_pars_fragment: Uh,
  alphatest_fragment: Nh,
  alphatest_pars_fragment: Oh,
  aomap_fragment: kh,
  aomap_pars_fragment: Fh,
  batching_pars_vertex: zh,
  batching_vertex: Hh,
  begin_vertex: Vh,
  beginnormal_vertex: Gh,
  bsdfs: Wh,
  iridescence_fragment: Xh,
  bumpmap_pars_fragment: qh,
  clipping_planes_fragment: $h,
  clipping_planes_pars_fragment: jh,
  clipping_planes_pars_vertex: Bh,
  clipping_planes_vertex: Yh,
  color_fragment: Zh,
  color_pars_fragment: Kh,
  color_pars_vertex: Jh,
  color_vertex: Qh,
  common: ed,
  cube_uv_reflection_fragment: td,
  defaultnormal_vertex: nd,
  displacementmap_pars_vertex: id,
  displacementmap_vertex: od,
  emissivemap_fragment: sd,
  emissivemap_pars_fragment: rd,
  colorspace_fragment: ad,
  colorspace_pars_fragment: ld,
  envmap_fragment: cd,
  envmap_common_pars_fragment: hd,
  envmap_pars_fragment: dd,
  envmap_pars_vertex: ud,
  envmap_physical_pars_fragment: Sd,
  envmap_vertex: fd,
  fog_vertex: pd,
  fog_pars_vertex: md,
  fog_fragment: gd,
  fog_pars_fragment: _d,
  gradientmap_pars_fragment: xd,
  lightmap_pars_fragment: bd,
  lights_lambert_fragment: vd,
  lights_lambert_pars_fragment: yd,
  lights_pars_begin: Md,
  lights_toon_fragment: wd,
  lights_toon_pars_fragment: Ed,
  lights_phong_fragment: Td,
  lights_phong_pars_fragment: Ad,
  lights_physical_fragment: Rd,
  lights_physical_pars_fragment: Cd,
  lights_fragment_begin: Pd,
  lights_fragment_maps: Ld,
  lights_fragment_end: Dd,
  logdepthbuf_fragment: Id,
  logdepthbuf_pars_fragment: Ud,
  logdepthbuf_pars_vertex: Nd,
  logdepthbuf_vertex: Od,
  map_fragment: kd,
  map_pars_fragment: Fd,
  map_particle_fragment: zd,
  map_particle_pars_fragment: Hd,
  metalnessmap_fragment: Vd,
  metalnessmap_pars_fragment: Gd,
  morphinstance_vertex: Wd,
  morphcolor_vertex: Xd,
  morphnormal_vertex: qd,
  morphtarget_pars_vertex: $d,
  morphtarget_vertex: jd,
  normal_fragment_begin: Bd,
  normal_fragment_maps: Yd,
  normal_pars_fragment: Zd,
  normal_pars_vertex: Kd,
  normal_vertex: Jd,
  normalmap_pars_fragment: Qd,
  clearcoat_normal_fragment_begin: eu,
  clearcoat_normal_fragment_maps: tu,
  clearcoat_pars_fragment: nu,
  iridescence_pars_fragment: iu,
  opaque_fragment: ou,
  packing: su,
  premultiplied_alpha_fragment: ru,
  project_vertex: au,
  dithering_fragment: lu,
  dithering_pars_fragment: cu,
  roughnessmap_fragment: hu,
  roughnessmap_pars_fragment: du,
  shadowmap_pars_fragment: uu,
  shadowmap_pars_vertex: fu,
  shadowmap_vertex: pu,
  shadowmask_pars_fragment: mu,
  skinbase_vertex: gu,
  skinning_pars_vertex: _u,
  skinning_vertex: xu,
  skinnormal_vertex: bu,
  specularmap_fragment: vu,
  specularmap_pars_fragment: yu,
  tonemapping_fragment: Mu,
  tonemapping_pars_fragment: Su,
  transmission_fragment: wu,
  transmission_pars_fragment: Eu,
  uv_pars_fragment: Tu,
  uv_pars_vertex: Au,
  uv_vertex: Ru,
  worldpos_vertex: Cu,
  background_vert: Pu,
  background_frag: Lu,
  backgroundCube_vert: Du,
  backgroundCube_frag: Iu,
  cube_vert: Uu,
  cube_frag: Nu,
  depth_vert: Ou,
  depth_frag: ku,
  distanceRGBA_vert: Fu,
  distanceRGBA_frag: zu,
  equirect_vert: Hu,
  equirect_frag: Vu,
  linedashed_vert: Gu,
  linedashed_frag: Wu,
  meshbasic_vert: Xu,
  meshbasic_frag: qu,
  meshlambert_vert: $u,
  meshlambert_frag: ju,
  meshmatcap_vert: Bu,
  meshmatcap_frag: Yu,
  meshnormal_vert: Zu,
  meshnormal_frag: Ku,
  meshphong_vert: Ju,
  meshphong_frag: Qu,
  meshphysical_vert: ef,
  meshphysical_frag: tf,
  meshtoon_vert: nf,
  meshtoon_frag: of,
  points_vert: sf,
  points_frag: rf,
  shadow_vert: af,
  shadow_frag: lf,
  sprite_vert: cf,
  sprite_frag: hf
}, Ee = {
  common: {
    diffuse: { value: /* @__PURE__ */ new ot(16777215) },
    opacity: { value: 1 },
    map: { value: null },
    mapTransform: { value: /* @__PURE__ */ new Ke() },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Ke() },
    alphaTest: { value: 0 }
  },
  specularmap: {
    specularMap: { value: null },
    specularMapTransform: { value: /* @__PURE__ */ new Ke() }
  },
  envmap: {
    envMap: { value: null },
    envMapRotation: { value: /* @__PURE__ */ new Ke() },
    flipEnvMap: { value: -1 },
    reflectivity: { value: 1 },
    // basic, lambert, phong
    ior: { value: 1.5 },
    // physical
    refractionRatio: { value: 0.98 }
    // basic, lambert, phong
  },
  aomap: {
    aoMap: { value: null },
    aoMapIntensity: { value: 1 },
    aoMapTransform: { value: /* @__PURE__ */ new Ke() }
  },
  lightmap: {
    lightMap: { value: null },
    lightMapIntensity: { value: 1 },
    lightMapTransform: { value: /* @__PURE__ */ new Ke() }
  },
  bumpmap: {
    bumpMap: { value: null },
    bumpMapTransform: { value: /* @__PURE__ */ new Ke() },
    bumpScale: { value: 1 }
  },
  normalmap: {
    normalMap: { value: null },
    normalMapTransform: { value: /* @__PURE__ */ new Ke() },
    normalScale: { value: /* @__PURE__ */ new Ye(1, 1) }
  },
  displacementmap: {
    displacementMap: { value: null },
    displacementMapTransform: { value: /* @__PURE__ */ new Ke() },
    displacementScale: { value: 1 },
    displacementBias: { value: 0 }
  },
  emissivemap: {
    emissiveMap: { value: null },
    emissiveMapTransform: { value: /* @__PURE__ */ new Ke() }
  },
  metalnessmap: {
    metalnessMap: { value: null },
    metalnessMapTransform: { value: /* @__PURE__ */ new Ke() }
  },
  roughnessmap: {
    roughnessMap: { value: null },
    roughnessMapTransform: { value: /* @__PURE__ */ new Ke() }
  },
  gradientmap: {
    gradientMap: { value: null }
  },
  fog: {
    fogDensity: { value: 25e-5 },
    fogNear: { value: 1 },
    fogFar: { value: 2e3 },
    fogColor: { value: /* @__PURE__ */ new ot(16777215) }
  },
  lights: {
    ambientLightColor: { value: [] },
    lightProbe: { value: [] },
    directionalLights: { value: [], properties: {
      direction: {},
      color: {}
    } },
    directionalLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {}
    } },
    directionalShadowMap: { value: [] },
    directionalShadowMatrix: { value: [] },
    spotLights: { value: [], properties: {
      color: {},
      position: {},
      direction: {},
      distance: {},
      coneCos: {},
      penumbraCos: {},
      decay: {}
    } },
    spotLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {}
    } },
    spotLightMap: { value: [] },
    spotShadowMap: { value: [] },
    spotLightMatrix: { value: [] },
    pointLights: { value: [], properties: {
      color: {},
      position: {},
      decay: {},
      distance: {}
    } },
    pointLightShadows: { value: [], properties: {
      shadowIntensity: 1,
      shadowBias: {},
      shadowNormalBias: {},
      shadowRadius: {},
      shadowMapSize: {},
      shadowCameraNear: {},
      shadowCameraFar: {}
    } },
    pointShadowMap: { value: [] },
    pointShadowMatrix: { value: [] },
    hemisphereLights: { value: [], properties: {
      direction: {},
      skyColor: {},
      groundColor: {}
    } },
    // TODO (abelnation): RectAreaLight BRDF data needs to be moved from example to main src
    rectAreaLights: { value: [], properties: {
      color: {},
      position: {},
      width: {},
      height: {}
    } },
    ltc_1: { value: null },
    ltc_2: { value: null }
  },
  points: {
    diffuse: { value: /* @__PURE__ */ new ot(16777215) },
    opacity: { value: 1 },
    size: { value: 1 },
    scale: { value: 1 },
    map: { value: null },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Ke() },
    alphaTest: { value: 0 },
    uvTransform: { value: /* @__PURE__ */ new Ke() }
  },
  sprite: {
    diffuse: { value: /* @__PURE__ */ new ot(16777215) },
    opacity: { value: 1 },
    center: { value: /* @__PURE__ */ new Ye(0.5, 0.5) },
    rotation: { value: 0 },
    map: { value: null },
    mapTransform: { value: /* @__PURE__ */ new Ke() },
    alphaMap: { value: null },
    alphaMapTransform: { value: /* @__PURE__ */ new Ke() },
    alphaTest: { value: 0 }
  }
}, un = {
  basic: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.specularmap,
      Ee.envmap,
      Ee.aomap,
      Ee.lightmap,
      Ee.fog
    ]),
    vertexShader: Qe.meshbasic_vert,
    fragmentShader: Qe.meshbasic_frag
  },
  lambert: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.specularmap,
      Ee.envmap,
      Ee.aomap,
      Ee.lightmap,
      Ee.emissivemap,
      Ee.bumpmap,
      Ee.normalmap,
      Ee.displacementmap,
      Ee.fog,
      Ee.lights,
      {
        emissive: { value: /* @__PURE__ */ new ot(0) }
      }
    ]),
    vertexShader: Qe.meshlambert_vert,
    fragmentShader: Qe.meshlambert_frag
  },
  phong: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.specularmap,
      Ee.envmap,
      Ee.aomap,
      Ee.lightmap,
      Ee.emissivemap,
      Ee.bumpmap,
      Ee.normalmap,
      Ee.displacementmap,
      Ee.fog,
      Ee.lights,
      {
        emissive: { value: /* @__PURE__ */ new ot(0) },
        specular: { value: /* @__PURE__ */ new ot(1118481) },
        shininess: { value: 30 }
      }
    ]),
    vertexShader: Qe.meshphong_vert,
    fragmentShader: Qe.meshphong_frag
  },
  standard: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.envmap,
      Ee.aomap,
      Ee.lightmap,
      Ee.emissivemap,
      Ee.bumpmap,
      Ee.normalmap,
      Ee.displacementmap,
      Ee.roughnessmap,
      Ee.metalnessmap,
      Ee.fog,
      Ee.lights,
      {
        emissive: { value: /* @__PURE__ */ new ot(0) },
        roughness: { value: 1 },
        metalness: { value: 0 },
        envMapIntensity: { value: 1 }
      }
    ]),
    vertexShader: Qe.meshphysical_vert,
    fragmentShader: Qe.meshphysical_frag
  },
  toon: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.aomap,
      Ee.lightmap,
      Ee.emissivemap,
      Ee.bumpmap,
      Ee.normalmap,
      Ee.displacementmap,
      Ee.gradientmap,
      Ee.fog,
      Ee.lights,
      {
        emissive: { value: /* @__PURE__ */ new ot(0) }
      }
    ]),
    vertexShader: Qe.meshtoon_vert,
    fragmentShader: Qe.meshtoon_frag
  },
  matcap: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.bumpmap,
      Ee.normalmap,
      Ee.displacementmap,
      Ee.fog,
      {
        matcap: { value: null }
      }
    ]),
    vertexShader: Qe.meshmatcap_vert,
    fragmentShader: Qe.meshmatcap_frag
  },
  points: {
    uniforms: /* @__PURE__ */ It([
      Ee.points,
      Ee.fog
    ]),
    vertexShader: Qe.points_vert,
    fragmentShader: Qe.points_frag
  },
  dashed: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.fog,
      {
        scale: { value: 1 },
        dashSize: { value: 1 },
        totalSize: { value: 2 }
      }
    ]),
    vertexShader: Qe.linedashed_vert,
    fragmentShader: Qe.linedashed_frag
  },
  depth: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.displacementmap
    ]),
    vertexShader: Qe.depth_vert,
    fragmentShader: Qe.depth_frag
  },
  normal: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.bumpmap,
      Ee.normalmap,
      Ee.displacementmap,
      {
        opacity: { value: 1 }
      }
    ]),
    vertexShader: Qe.meshnormal_vert,
    fragmentShader: Qe.meshnormal_frag
  },
  sprite: {
    uniforms: /* @__PURE__ */ It([
      Ee.sprite,
      Ee.fog
    ]),
    vertexShader: Qe.sprite_vert,
    fragmentShader: Qe.sprite_frag
  },
  background: {
    uniforms: {
      uvTransform: { value: /* @__PURE__ */ new Ke() },
      t2D: { value: null },
      backgroundIntensity: { value: 1 }
    },
    vertexShader: Qe.background_vert,
    fragmentShader: Qe.background_frag
  },
  backgroundCube: {
    uniforms: {
      envMap: { value: null },
      flipEnvMap: { value: -1 },
      backgroundBlurriness: { value: 0 },
      backgroundIntensity: { value: 1 },
      backgroundRotation: { value: /* @__PURE__ */ new Ke() }
    },
    vertexShader: Qe.backgroundCube_vert,
    fragmentShader: Qe.backgroundCube_frag
  },
  cube: {
    uniforms: {
      tCube: { value: null },
      tFlip: { value: -1 },
      opacity: { value: 1 }
    },
    vertexShader: Qe.cube_vert,
    fragmentShader: Qe.cube_frag
  },
  equirect: {
    uniforms: {
      tEquirect: { value: null }
    },
    vertexShader: Qe.equirect_vert,
    fragmentShader: Qe.equirect_frag
  },
  distanceRGBA: {
    uniforms: /* @__PURE__ */ It([
      Ee.common,
      Ee.displacementmap,
      {
        referencePosition: { value: /* @__PURE__ */ new V() },
        nearDistance: { value: 1 },
        farDistance: { value: 1e3 }
      }
    ]),
    vertexShader: Qe.distanceRGBA_vert,
    fragmentShader: Qe.distanceRGBA_frag
  },
  shadow: {
    uniforms: /* @__PURE__ */ It([
      Ee.lights,
      Ee.fog,
      {
        color: { value: /* @__PURE__ */ new ot(0) },
        opacity: { value: 1 }
      }
    ]),
    vertexShader: Qe.shadow_vert,
    fragmentShader: Qe.shadow_frag
  }
};
un.physical = {
  uniforms: /* @__PURE__ */ It([
    un.standard.uniforms,
    {
      clearcoat: { value: 0 },
      clearcoatMap: { value: null },
      clearcoatMapTransform: { value: /* @__PURE__ */ new Ke() },
      clearcoatNormalMap: { value: null },
      clearcoatNormalMapTransform: { value: /* @__PURE__ */ new Ke() },
      clearcoatNormalScale: { value: /* @__PURE__ */ new Ye(1, 1) },
      clearcoatRoughness: { value: 0 },
      clearcoatRoughnessMap: { value: null },
      clearcoatRoughnessMapTransform: { value: /* @__PURE__ */ new Ke() },
      dispersion: { value: 0 },
      iridescence: { value: 0 },
      iridescenceMap: { value: null },
      iridescenceMapTransform: { value: /* @__PURE__ */ new Ke() },
      iridescenceIOR: { value: 1.3 },
      iridescenceThicknessMinimum: { value: 100 },
      iridescenceThicknessMaximum: { value: 400 },
      iridescenceThicknessMap: { value: null },
      iridescenceThicknessMapTransform: { value: /* @__PURE__ */ new Ke() },
      sheen: { value: 0 },
      sheenColor: { value: /* @__PURE__ */ new ot(0) },
      sheenColorMap: { value: null },
      sheenColorMapTransform: { value: /* @__PURE__ */ new Ke() },
      sheenRoughness: { value: 1 },
      sheenRoughnessMap: { value: null },
      sheenRoughnessMapTransform: { value: /* @__PURE__ */ new Ke() },
      transmission: { value: 0 },
      transmissionMap: { value: null },
      transmissionMapTransform: { value: /* @__PURE__ */ new Ke() },
      transmissionSamplerSize: { value: /* @__PURE__ */ new Ye() },
      transmissionSamplerMap: { value: null },
      thickness: { value: 0 },
      thicknessMap: { value: null },
      thicknessMapTransform: { value: /* @__PURE__ */ new Ke() },
      attenuationDistance: { value: 0 },
      attenuationColor: { value: /* @__PURE__ */ new ot(0) },
      specularColor: { value: /* @__PURE__ */ new ot(1, 1, 1) },
      specularColorMap: { value: null },
      specularColorMapTransform: { value: /* @__PURE__ */ new Ke() },
      specularIntensity: { value: 1 },
      specularIntensityMap: { value: null },
      specularIntensityMapTransform: { value: /* @__PURE__ */ new Ke() },
      anisotropyVector: { value: /* @__PURE__ */ new Ye() },
      anisotropyMap: { value: null },
      anisotropyMapTransform: { value: /* @__PURE__ */ new Ke() }
    }
  ]),
  vertexShader: Qe.meshphysical_vert,
  fragmentShader: Qe.meshphysical_frag
};
const Xo = { r: 0, b: 0, g: 0 }, ti = /* @__PURE__ */ new _n(), df = /* @__PURE__ */ new Mt();
function uf(i, e, t, n, o, s, r) {
  const a = new ot(0);
  let l = s === !0 ? 0 : 1, c, h, d = null, u = 0, m = null;
  function _(y) {
    let v = y.isScene === !0 ? y.background : null;
    return v && v.isTexture && (v = (y.backgroundBlurriness > 0 ? t : e).get(v)), v;
  }
  function g(y) {
    let v = !1;
    const b = _(y);
    b === null ? f(a, l) : b && b.isColor && (f(b, 1), v = !0);
    const A = i.xr.getEnvironmentBlendMode();
    A === "additive" ? n.buffers.color.setClear(0, 0, 0, 1, r) : A === "alpha-blend" && n.buffers.color.setClear(0, 0, 0, 0, r), (i.autoClear || v) && (n.buffers.depth.setTest(!0), n.buffers.depth.setMask(!0), n.buffers.color.setMask(!0), i.clear(i.autoClearColor, i.autoClearDepth, i.autoClearStencil));
  }
  function p(y, v) {
    const b = _(v);
    b && (b.isCubeTexture || b.mapping === fs) ? (h === void 0 && (h = new mt(
      new oo(1, 1, 1),
      new Yn({
        name: "BackgroundCubeMaterial",
        uniforms: eo(un.backgroundCube.uniforms),
        vertexShader: un.backgroundCube.vertexShader,
        fragmentShader: un.backgroundCube.fragmentShader,
        side: Ot,
        depthTest: !1,
        depthWrite: !1,
        fog: !1
      })
    ), h.geometry.deleteAttribute("normal"), h.geometry.deleteAttribute("uv"), h.onBeforeRender = function(A, E, T) {
      this.matrixWorld.copyPosition(T.matrixWorld);
    }, Object.defineProperty(h.material, "envMap", {
      get: function() {
        return this.uniforms.envMap.value;
      }
    }), o.update(h)), ti.copy(v.backgroundRotation), ti.x *= -1, ti.y *= -1, ti.z *= -1, b.isCubeTexture && b.isRenderTargetTexture === !1 && (ti.y *= -1, ti.z *= -1), h.material.uniforms.envMap.value = b, h.material.uniforms.flipEnvMap.value = b.isCubeTexture && b.isRenderTargetTexture === !1 ? -1 : 1, h.material.uniforms.backgroundBlurriness.value = v.backgroundBlurriness, h.material.uniforms.backgroundIntensity.value = v.backgroundIntensity, h.material.uniforms.backgroundRotation.value.setFromMatrix4(df.makeRotationFromEuler(ti)), h.material.toneMapped = st.getTransfer(b.colorSpace) !== dt, (d !== b || u !== b.version || m !== i.toneMapping) && (h.material.needsUpdate = !0, d = b, u = b.version, m = i.toneMapping), h.layers.enableAll(), y.unshift(h, h.geometry, h.material, 0, 0, null)) : b && b.isTexture && (c === void 0 && (c = new mt(
      new ms(2, 2),
      new Yn({
        name: "BackgroundMaterial",
        uniforms: eo(un.background.uniforms),
        vertexShader: un.background.vertexShader,
        fragmentShader: un.background.fragmentShader,
        side: Pn,
        depthTest: !1,
        depthWrite: !1,
        fog: !1
      })
    ), c.geometry.deleteAttribute("normal"), Object.defineProperty(c.material, "map", {
      get: function() {
        return this.uniforms.t2D.value;
      }
    }), o.update(c)), c.material.uniforms.t2D.value = b, c.material.uniforms.backgroundIntensity.value = v.backgroundIntensity, c.material.toneMapped = st.getTransfer(b.colorSpace) !== dt, b.matrixAutoUpdate === !0 && b.updateMatrix(), c.material.uniforms.uvTransform.value.copy(b.matrix), (d !== b || u !== b.version || m !== i.toneMapping) && (c.material.needsUpdate = !0, d = b, u = b.version, m = i.toneMapping), c.layers.enableAll(), y.unshift(c, c.geometry, c.material, 0, 0, null));
  }
  function f(y, v) {
    y.getRGB(Xo, Lc(i)), n.buffers.color.setClear(Xo.r, Xo.g, Xo.b, v, r);
  }
  return {
    getClearColor: function() {
      return a;
    },
    setClearColor: function(y, v = 1) {
      a.set(y), l = v, f(a, l);
    },
    getClearAlpha: function() {
      return l;
    },
    setClearAlpha: function(y) {
      l = y, f(a, l);
    },
    render: g,
    addToRenderList: p
  };
}
function ff(i, e) {
  const t = i.getParameter(i.MAX_VERTEX_ATTRIBS), n = {}, o = u(null);
  let s = o, r = !1;
  function a(M, D, W, k, q) {
    let ne = !1;
    const O = d(k, W, D);
    s !== O && (s = O, c(s.object)), ne = m(M, k, W, q), ne && _(M, k, W, q), q !== null && e.update(q, i.ELEMENT_ARRAY_BUFFER), (ne || r) && (r = !1, b(M, D, W, k), q !== null && i.bindBuffer(i.ELEMENT_ARRAY_BUFFER, e.get(q).buffer));
  }
  function l() {
    return i.createVertexArray();
  }
  function c(M) {
    return i.bindVertexArray(M);
  }
  function h(M) {
    return i.deleteVertexArray(M);
  }
  function d(M, D, W) {
    const k = W.wireframe === !0;
    let q = n[M.id];
    q === void 0 && (q = {}, n[M.id] = q);
    let ne = q[D.id];
    ne === void 0 && (ne = {}, q[D.id] = ne);
    let O = ne[k];
    return O === void 0 && (O = u(l()), ne[k] = O), O;
  }
  function u(M) {
    const D = [], W = [], k = [];
    for (let q = 0; q < t; q++)
      D[q] = 0, W[q] = 0, k[q] = 0;
    return {
      // for backward compatibility on non-VAO support browser
      geometry: null,
      program: null,
      wireframe: !1,
      newAttributes: D,
      enabledAttributes: W,
      attributeDivisors: k,
      object: M,
      attributes: {},
      index: null
    };
  }
  function m(M, D, W, k) {
    const q = s.attributes, ne = D.attributes;
    let O = 0;
    const $ = W.getAttributes();
    for (const F in $)
      if ($[F].location >= 0) {
        const pe = q[F];
        let ee = ne[F];
        if (ee === void 0 && (F === "instanceMatrix" && M.instanceMatrix && (ee = M.instanceMatrix), F === "instanceColor" && M.instanceColor && (ee = M.instanceColor)), pe === void 0 || pe.attribute !== ee || ee && pe.data !== ee.data) return !0;
        O++;
      }
    return s.attributesNum !== O || s.index !== k;
  }
  function _(M, D, W, k) {
    const q = {}, ne = D.attributes;
    let O = 0;
    const $ = W.getAttributes();
    for (const F in $)
      if ($[F].location >= 0) {
        let pe = ne[F];
        pe === void 0 && (F === "instanceMatrix" && M.instanceMatrix && (pe = M.instanceMatrix), F === "instanceColor" && M.instanceColor && (pe = M.instanceColor));
        const ee = {};
        ee.attribute = pe, pe && pe.data && (ee.data = pe.data), q[F] = ee, O++;
      }
    s.attributes = q, s.attributesNum = O, s.index = k;
  }
  function g() {
    const M = s.newAttributes;
    for (let D = 0, W = M.length; D < W; D++)
      M[D] = 0;
  }
  function p(M) {
    f(M, 0);
  }
  function f(M, D) {
    const W = s.newAttributes, k = s.enabledAttributes, q = s.attributeDivisors;
    W[M] = 1, k[M] === 0 && (i.enableVertexAttribArray(M), k[M] = 1), q[M] !== D && (i.vertexAttribDivisor(M, D), q[M] = D);
  }
  function y() {
    const M = s.newAttributes, D = s.enabledAttributes;
    for (let W = 0, k = D.length; W < k; W++)
      D[W] !== M[W] && (i.disableVertexAttribArray(W), D[W] = 0);
  }
  function v(M, D, W, k, q, ne, O) {
    O === !0 ? i.vertexAttribIPointer(M, D, W, q, ne) : i.vertexAttribPointer(M, D, W, k, q, ne);
  }
  function b(M, D, W, k) {
    g();
    const q = k.attributes, ne = W.getAttributes(), O = D.defaultAttributeValues;
    for (const $ in ne) {
      const F = ne[$];
      if (F.location >= 0) {
        let ie = q[$];
        if (ie === void 0 && ($ === "instanceMatrix" && M.instanceMatrix && (ie = M.instanceMatrix), $ === "instanceColor" && M.instanceColor && (ie = M.instanceColor)), ie !== void 0) {
          const pe = ie.normalized, ee = ie.itemSize, ue = e.get(ie);
          if (ue === void 0) continue;
          const _e = ue.buffer, G = ue.type, N = ue.bytesPerElement, Y = G === i.INT || G === i.UNSIGNED_INT || ie.gpuType === ta;
          if (ie.isInterleavedBufferAttribute) {
            const Z = ie.data, de = Z.stride, we = ie.offset;
            if (Z.isInstancedInterleavedBuffer) {
              for (let Me = 0; Me < F.locationSize; Me++)
                f(F.location + Me, Z.meshPerAttribute);
              M.isInstancedMesh !== !0 && k._maxInstanceCount === void 0 && (k._maxInstanceCount = Z.meshPerAttribute * Z.count);
            } else
              for (let Me = 0; Me < F.locationSize; Me++)
                p(F.location + Me);
            i.bindBuffer(i.ARRAY_BUFFER, _e);
            for (let Me = 0; Me < F.locationSize; Me++)
              v(
                F.location + Me,
                ee / F.locationSize,
                G,
                pe,
                de * N,
                (we + ee / F.locationSize * Me) * N,
                Y
              );
          } else {
            if (ie.isInstancedBufferAttribute) {
              for (let Z = 0; Z < F.locationSize; Z++)
                f(F.location + Z, ie.meshPerAttribute);
              M.isInstancedMesh !== !0 && k._maxInstanceCount === void 0 && (k._maxInstanceCount = ie.meshPerAttribute * ie.count);
            } else
              for (let Z = 0; Z < F.locationSize; Z++)
                p(F.location + Z);
            i.bindBuffer(i.ARRAY_BUFFER, _e);
            for (let Z = 0; Z < F.locationSize; Z++)
              v(
                F.location + Z,
                ee / F.locationSize,
                G,
                pe,
                ee * N,
                ee / F.locationSize * Z * N,
                Y
              );
          }
        } else if (O !== void 0) {
          const pe = O[$];
          if (pe !== void 0)
            switch (pe.length) {
              case 2:
                i.vertexAttrib2fv(F.location, pe);
                break;
              case 3:
                i.vertexAttrib3fv(F.location, pe);
                break;
              case 4:
                i.vertexAttrib4fv(F.location, pe);
                break;
              default:
                i.vertexAttrib1fv(F.location, pe);
            }
        }
      }
    }
    y();
  }
  function A() {
    C();
    for (const M in n) {
      const D = n[M];
      for (const W in D) {
        const k = D[W];
        for (const q in k)
          h(k[q].object), delete k[q];
        delete D[W];
      }
      delete n[M];
    }
  }
  function E(M) {
    if (n[M.id] === void 0) return;
    const D = n[M.id];
    for (const W in D) {
      const k = D[W];
      for (const q in k)
        h(k[q].object), delete k[q];
      delete D[W];
    }
    delete n[M.id];
  }
  function T(M) {
    for (const D in n) {
      const W = n[D];
      if (W[M.id] === void 0) continue;
      const k = W[M.id];
      for (const q in k)
        h(k[q].object), delete k[q];
      delete W[M.id];
    }
  }
  function C() {
    S(), r = !0, s !== o && (s = o, c(s.object));
  }
  function S() {
    o.geometry = null, o.program = null, o.wireframe = !1;
  }
  return {
    setup: a,
    reset: C,
    resetDefaultState: S,
    dispose: A,
    releaseStatesOfGeometry: E,
    releaseStatesOfProgram: T,
    initAttributes: g,
    enableAttribute: p,
    disableUnusedAttributes: y
  };
}
function pf(i, e, t) {
  let n;
  function o(c) {
    n = c;
  }
  function s(c, h) {
    i.drawArrays(n, c, h), t.update(h, n, 1);
  }
  function r(c, h, d) {
    d !== 0 && (i.drawArraysInstanced(n, c, h, d), t.update(h, n, d));
  }
  function a(c, h, d) {
    if (d === 0) return;
    e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n, c, 0, h, 0, d);
    let m = 0;
    for (let _ = 0; _ < d; _++)
      m += h[_];
    t.update(m, n, 1);
  }
  function l(c, h, d, u) {
    if (d === 0) return;
    const m = e.get("WEBGL_multi_draw");
    if (m === null)
      for (let _ = 0; _ < c.length; _++)
        r(c[_], h[_], u[_]);
    else {
      m.multiDrawArraysInstancedWEBGL(n, c, 0, h, 0, u, 0, d);
      let _ = 0;
      for (let g = 0; g < d; g++)
        _ += h[g] * u[g];
      t.update(_, n, 1);
    }
  }
  this.setMode = o, this.render = s, this.renderInstances = r, this.renderMultiDraw = a, this.renderMultiDrawInstances = l;
}
function mf(i, e, t, n) {
  let o;
  function s() {
    if (o !== void 0) return o;
    if (e.has("EXT_texture_filter_anisotropic") === !0) {
      const T = e.get("EXT_texture_filter_anisotropic");
      o = i.getParameter(T.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    } else
      o = 0;
    return o;
  }
  function r(T) {
    return !(T !== Gt && n.convert(T) !== i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT));
  }
  function a(T) {
    const C = T === yo && (e.has("EXT_color_buffer_half_float") || e.has("EXT_color_buffer_float"));
    return !(T !== gn && n.convert(T) !== i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE) && // Edge and Chrome Mac < 52 (#9513)
    T !== hn && !C);
  }
  function l(T) {
    if (T === "highp") {
      if (i.getShaderPrecisionFormat(i.VERTEX_SHADER, i.HIGH_FLOAT).precision > 0 && i.getShaderPrecisionFormat(i.FRAGMENT_SHADER, i.HIGH_FLOAT).precision > 0)
        return "highp";
      T = "mediump";
    }
    return T === "mediump" && i.getShaderPrecisionFormat(i.VERTEX_SHADER, i.MEDIUM_FLOAT).precision > 0 && i.getShaderPrecisionFormat(i.FRAGMENT_SHADER, i.MEDIUM_FLOAT).precision > 0 ? "mediump" : "lowp";
  }
  let c = t.precision !== void 0 ? t.precision : "highp";
  const h = l(c);
  h !== c && (console.warn("THREE.WebGLRenderer:", c, "not supported, using", h, "instead."), c = h);
  const d = t.logarithmicDepthBuffer === !0, u = t.reverseDepthBuffer === !0 && e.has("EXT_clip_control"), m = i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS), _ = i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS), g = i.getParameter(i.MAX_TEXTURE_SIZE), p = i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE), f = i.getParameter(i.MAX_VERTEX_ATTRIBS), y = i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS), v = i.getParameter(i.MAX_VARYING_VECTORS), b = i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS), A = _ > 0, E = i.getParameter(i.MAX_SAMPLES);
  return {
    isWebGL2: !0,
    // keeping this for backwards compatibility
    getMaxAnisotropy: s,
    getMaxPrecision: l,
    textureFormatReadable: r,
    textureTypeReadable: a,
    precision: c,
    logarithmicDepthBuffer: d,
    reverseDepthBuffer: u,
    maxTextures: m,
    maxVertexTextures: _,
    maxTextureSize: g,
    maxCubemapSize: p,
    maxAttributes: f,
    maxVertexUniforms: y,
    maxVaryings: v,
    maxFragmentUniforms: b,
    vertexTextures: A,
    maxSamples: E
  };
}
function gf(i) {
  const e = this;
  let t = null, n = 0, o = !1, s = !1;
  const r = new Hn(), a = new Ke(), l = { value: null, needsUpdate: !1 };
  this.uniform = l, this.numPlanes = 0, this.numIntersection = 0, this.init = function(d, u) {
    const m = d.length !== 0 || u || // enable state of previous frame - the clipping code has to
    // run another frame in order to reset the state:
    n !== 0 || o;
    return o = u, n = d.length, m;
  }, this.beginShadows = function() {
    s = !0, h(null);
  }, this.endShadows = function() {
    s = !1;
  }, this.setGlobalState = function(d, u) {
    t = h(d, u, 0);
  }, this.setState = function(d, u, m) {
    const _ = d.clippingPlanes, g = d.clipIntersection, p = d.clipShadows, f = i.get(d);
    if (!o || _ === null || _.length === 0 || s && !p)
      s ? h(null) : c();
    else {
      const y = s ? 0 : n, v = y * 4;
      let b = f.clippingState || null;
      l.value = b, b = h(_, u, v, m);
      for (let A = 0; A !== v; ++A)
        b[A] = t[A];
      f.clippingState = b, this.numIntersection = g ? this.numPlanes : 0, this.numPlanes += y;
    }
  };
  function c() {
    l.value !== t && (l.value = t, l.needsUpdate = n > 0), e.numPlanes = n, e.numIntersection = 0;
  }
  function h(d, u, m, _) {
    const g = d !== null ? d.length : 0;
    let p = null;
    if (g !== 0) {
      if (p = l.value, _ !== !0 || p === null) {
        const f = m + g * 4, y = u.matrixWorldInverse;
        a.getNormalMatrix(y), (p === null || p.length < f) && (p = new Float32Array(f));
        for (let v = 0, b = m; v !== g; ++v, b += 4)
          r.copy(d[v]).applyMatrix4(y, a), r.normal.toArray(p, b), p[b + 3] = r.constant;
      }
      l.value = p, l.needsUpdate = !0;
    }
    return e.numPlanes = g, e.numIntersection = 0, p;
  }
}
function _f(i) {
  let e = /* @__PURE__ */ new WeakMap();
  function t(r, a) {
    return a === _r ? r.mapping = Zi : a === xr && (r.mapping = Ki), r;
  }
  function n(r) {
    if (r && r.isTexture) {
      const a = r.mapping;
      if (a === _r || a === xr)
        if (e.has(r)) {
          const l = e.get(r).texture;
          return t(l, r.mapping);
        } else {
          const l = r.image;
          if (l && l.height > 0) {
            const c = new Ah(l.height);
            return c.fromEquirectangularTexture(i, r), e.set(r, c), r.addEventListener("dispose", o), t(c.texture, r.mapping);
          } else
            return null;
        }
    }
    return r;
  }
  function o(r) {
    const a = r.target;
    a.removeEventListener("dispose", o);
    const l = e.get(a);
    l !== void 0 && (e.delete(a), l.dispose());
  }
  function s() {
    e = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: n,
    dispose: s
  };
}
class Nc extends Dc {
  constructor(e = -1, t = 1, n = 1, o = -1, s = 0.1, r = 2e3) {
    super(), this.isOrthographicCamera = !0, this.type = "OrthographicCamera", this.zoom = 1, this.view = null, this.left = e, this.right = t, this.top = n, this.bottom = o, this.near = s, this.far = r, this.updateProjectionMatrix();
  }
  copy(e, t) {
    return super.copy(e, t), this.left = e.left, this.right = e.right, this.top = e.top, this.bottom = e.bottom, this.near = e.near, this.far = e.far, this.zoom = e.zoom, this.view = e.view === null ? null : Object.assign({}, e.view), this;
  }
  setViewOffset(e, t, n, o, s, r) {
    this.view === null && (this.view = {
      enabled: !0,
      fullWidth: 1,
      fullHeight: 1,
      offsetX: 0,
      offsetY: 0,
      width: 1,
      height: 1
    }), this.view.enabled = !0, this.view.fullWidth = e, this.view.fullHeight = t, this.view.offsetX = n, this.view.offsetY = o, this.view.width = s, this.view.height = r, this.updateProjectionMatrix();
  }
  clearViewOffset() {
    this.view !== null && (this.view.enabled = !1), this.updateProjectionMatrix();
  }
  updateProjectionMatrix() {
    const e = (this.right - this.left) / (2 * this.zoom), t = (this.top - this.bottom) / (2 * this.zoom), n = (this.right + this.left) / 2, o = (this.top + this.bottom) / 2;
    let s = n - e, r = n + e, a = o + t, l = o - t;
    if (this.view !== null && this.view.enabled) {
      const c = (this.right - this.left) / this.view.fullWidth / this.zoom, h = (this.top - this.bottom) / this.view.fullHeight / this.zoom;
      s += c * this.view.offsetX, r = s + c * this.view.width, a -= h * this.view.offsetY, l = a - h * this.view.height;
    }
    this.projectionMatrix.makeOrthographic(s, r, a, l, this.near, this.far, this.coordinateSystem), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
  toJSON(e) {
    const t = super.toJSON(e);
    return t.object.zoom = this.zoom, t.object.left = this.left, t.object.right = this.right, t.object.top = this.top, t.object.bottom = this.bottom, t.object.near = this.near, t.object.far = this.far, this.view !== null && (t.object.view = Object.assign({}, this.view)), t;
  }
}
const Fi = 4, Qa = [0.125, 0.215, 0.35, 0.446, 0.526, 0.582], ri = 20, Vs = /* @__PURE__ */ new Nc(), el = /* @__PURE__ */ new ot();
let Gs = null, Ws = 0, Xs = 0, qs = !1;
const ii = (1 + Math.sqrt(5)) / 2, Li = 1 / ii, tl = [
  /* @__PURE__ */ new V(-ii, Li, 0),
  /* @__PURE__ */ new V(ii, Li, 0),
  /* @__PURE__ */ new V(-Li, 0, ii),
  /* @__PURE__ */ new V(Li, 0, ii),
  /* @__PURE__ */ new V(0, ii, -Li),
  /* @__PURE__ */ new V(0, ii, Li),
  /* @__PURE__ */ new V(-1, 1, -1),
  /* @__PURE__ */ new V(1, 1, -1),
  /* @__PURE__ */ new V(-1, 1, 1),
  /* @__PURE__ */ new V(1, 1, 1)
];
class Br {
  constructor(e) {
    this._renderer = e, this._pingPongRenderTarget = null, this._lodMax = 0, this._cubeSize = 0, this._lodPlanes = [], this._sizeLods = [], this._sigmas = [], this._blurMaterial = null, this._cubemapMaterial = null, this._equirectMaterial = null, this._compileMaterial(this._blurMaterial);
  }
  /**
   * Generates a PMREM from a supplied Scene, which can be faster than using an
   * image if networking bandwidth is low. Optional sigma specifies a blur radius
   * in radians to be applied to the scene before PMREM generation. Optional near
   * and far planes ensure the scene is rendered in its entirety (the cubeCamera
   * is placed at the origin).
   */
  fromScene(e, t = 0, n = 0.1, o = 100) {
    Gs = this._renderer.getRenderTarget(), Ws = this._renderer.getActiveCubeFace(), Xs = this._renderer.getActiveMipmapLevel(), qs = this._renderer.xr.enabled, this._renderer.xr.enabled = !1, this._setSize(256);
    const s = this._allocateTargets();
    return s.depthBuffer = !0, this._sceneToCubeUV(e, n, o, s), t > 0 && this._blur(s, 0, 0, t), this._applyPMREM(s), this._cleanup(s), s;
  }
  /**
   * Generates a PMREM from an equirectangular texture, which can be either LDR
   * or HDR. The ideal input image size is 1k (1024 x 512),
   * as this matches best with the 256 x 256 cubemap output.
   * The smallest supported equirectangular image size is 64 x 32.
   */
  fromEquirectangular(e, t = null) {
    return this._fromTexture(e, t);
  }
  /**
   * Generates a PMREM from an cubemap texture, which can be either LDR
   * or HDR. The ideal input cube size is 256 x 256,
   * as this matches best with the 256 x 256 cubemap output.
   * The smallest supported cube size is 16 x 16.
   */
  fromCubemap(e, t = null) {
    return this._fromTexture(e, t);
  }
  /**
   * Pre-compiles the cubemap shader. You can get faster start-up by invoking this method during
   * your texture's network fetch for increased concurrency.
   */
  compileCubemapShader() {
    this._cubemapMaterial === null && (this._cubemapMaterial = ol(), this._compileMaterial(this._cubemapMaterial));
  }
  /**
   * Pre-compiles the equirectangular shader. You can get faster start-up by invoking this method during
   * your texture's network fetch for increased concurrency.
   */
  compileEquirectangularShader() {
    this._equirectMaterial === null && (this._equirectMaterial = il(), this._compileMaterial(this._equirectMaterial));
  }
  /**
   * Disposes of the PMREMGenerator's internal memory. Note that PMREMGenerator is a static class,
   * so you should not need more than one PMREMGenerator object. If you do, calling dispose() on
   * one of them will cause any others to also become unusable.
   */
  dispose() {
    this._dispose(), this._cubemapMaterial !== null && this._cubemapMaterial.dispose(), this._equirectMaterial !== null && this._equirectMaterial.dispose();
  }
  // private interface
  _setSize(e) {
    this._lodMax = Math.floor(Math.log2(e)), this._cubeSize = Math.pow(2, this._lodMax);
  }
  _dispose() {
    this._blurMaterial !== null && this._blurMaterial.dispose(), this._pingPongRenderTarget !== null && this._pingPongRenderTarget.dispose();
    for (let e = 0; e < this._lodPlanes.length; e++)
      this._lodPlanes[e].dispose();
  }
  _cleanup(e) {
    this._renderer.setRenderTarget(Gs, Ws, Xs), this._renderer.xr.enabled = qs, e.scissorTest = !1, qo(e, 0, 0, e.width, e.height);
  }
  _fromTexture(e, t) {
    e.mapping === Zi || e.mapping === Ki ? this._setSize(e.image.length === 0 ? 16 : e.image[0].width || e.image[0].image.width) : this._setSize(e.image.width / 4), Gs = this._renderer.getRenderTarget(), Ws = this._renderer.getActiveCubeFace(), Xs = this._renderer.getActiveMipmapLevel(), qs = this._renderer.xr.enabled, this._renderer.xr.enabled = !1;
    const n = t || this._allocateTargets();
    return this._textureToCubeUV(e, n), this._applyPMREM(n), this._cleanup(n), n;
  }
  _allocateTargets() {
    const e = 3 * Math.max(this._cubeSize, 112), t = 4 * this._cubeSize, n = {
      magFilter: fn,
      minFilter: fn,
      generateMipmaps: !1,
      type: yo,
      format: Gt,
      colorSpace: to,
      depthBuffer: !1
    }, o = nl(e, t, n);
    if (this._pingPongRenderTarget === null || this._pingPongRenderTarget.width !== e || this._pingPongRenderTarget.height !== t) {
      this._pingPongRenderTarget !== null && this._dispose(), this._pingPongRenderTarget = nl(e, t, n);
      const { _lodMax: s } = this;
      ({ sizeLods: this._sizeLods, lodPlanes: this._lodPlanes, sigmas: this._sigmas } = xf(s)), this._blurMaterial = bf(s, e, t);
    }
    return o;
  }
  _compileMaterial(e) {
    const t = new mt(this._lodPlanes[0], e);
    this._renderer.compile(t, Vs);
  }
  _sceneToCubeUV(e, t, n, o) {
    const a = new Yt(90, 1, t, n), l = [1, -1, 1, 1, 1, 1], c = [1, 1, 1, -1, -1, -1], h = this._renderer, d = h.autoClear, u = h.toneMapping;
    h.getClearColor(el), h.toneMapping = Bn, h.autoClear = !1;
    const m = new la({
      name: "PMREM.Background",
      side: Ot,
      depthWrite: !1,
      depthTest: !1
    }), _ = new mt(new oo(), m);
    let g = !1;
    const p = e.background;
    p ? p.isColor && (m.color.copy(p), e.background = null, g = !0) : (m.color.copy(el), g = !0);
    for (let f = 0; f < 6; f++) {
      const y = f % 3;
      y === 0 ? (a.up.set(0, l[f], 0), a.lookAt(c[f], 0, 0)) : y === 1 ? (a.up.set(0, 0, l[f]), a.lookAt(0, c[f], 0)) : (a.up.set(0, l[f], 0), a.lookAt(0, 0, c[f]));
      const v = this._cubeSize;
      qo(o, y * v, f > 2 ? v : 0, v, v), h.setRenderTarget(o), g && h.render(_, a), h.render(e, a);
    }
    _.geometry.dispose(), _.material.dispose(), h.toneMapping = u, h.autoClear = d, e.background = p;
  }
  _textureToCubeUV(e, t) {
    const n = this._renderer, o = e.mapping === Zi || e.mapping === Ki;
    o ? (this._cubemapMaterial === null && (this._cubemapMaterial = ol()), this._cubemapMaterial.uniforms.flipEnvMap.value = e.isRenderTargetTexture === !1 ? -1 : 1) : this._equirectMaterial === null && (this._equirectMaterial = il());
    const s = o ? this._cubemapMaterial : this._equirectMaterial, r = new mt(this._lodPlanes[0], s), a = s.uniforms;
    a.envMap.value = e;
    const l = this._cubeSize;
    qo(t, 0, 0, 3 * l, 2 * l), n.setRenderTarget(t), n.render(r, Vs);
  }
  _applyPMREM(e) {
    const t = this._renderer, n = t.autoClear;
    t.autoClear = !1;
    const o = this._lodPlanes.length;
    for (let s = 1; s < o; s++) {
      const r = Math.sqrt(this._sigmas[s] * this._sigmas[s] - this._sigmas[s - 1] * this._sigmas[s - 1]), a = tl[(o - s - 1) % tl.length];
      this._blur(e, s - 1, s, r, a);
    }
    t.autoClear = n;
  }
  /**
   * This is a two-pass Gaussian blur for a cubemap. Normally this is done
   * vertically and horizontally, but this breaks down on a cube. Here we apply
   * the blur latitudinally (around the poles), and then longitudinally (towards
   * the poles) to approximate the orthogonally-separable blur. It is least
   * accurate at the poles, but still does a decent job.
   */
  _blur(e, t, n, o, s) {
    const r = this._pingPongRenderTarget;
    this._halfBlur(
      e,
      r,
      t,
      n,
      o,
      "latitudinal",
      s
    ), this._halfBlur(
      r,
      e,
      n,
      n,
      o,
      "longitudinal",
      s
    );
  }
  _halfBlur(e, t, n, o, s, r, a) {
    const l = this._renderer, c = this._blurMaterial;
    r !== "latitudinal" && r !== "longitudinal" && console.error(
      "blur direction must be either latitudinal or longitudinal!"
    );
    const h = 3, d = new mt(this._lodPlanes[o], c), u = c.uniforms, m = this._sizeLods[n] - 1, _ = isFinite(s) ? Math.PI / (2 * m) : 2 * Math.PI / (2 * ri - 1), g = s / _, p = isFinite(s) ? 1 + Math.floor(h * g) : ri;
    p > ri && console.warn(`sigmaRadians, ${s}, is too large and will clip, as it requested ${p} samples when the maximum is set to ${ri}`);
    const f = [];
    let y = 0;
    for (let T = 0; T < ri; ++T) {
      const C = T / g, S = Math.exp(-C * C / 2);
      f.push(S), T === 0 ? y += S : T < p && (y += 2 * S);
    }
    for (let T = 0; T < f.length; T++)
      f[T] = f[T] / y;
    u.envMap.value = e.texture, u.samples.value = p, u.weights.value = f, u.latitudinal.value = r === "latitudinal", a && (u.poleAxis.value = a);
    const { _lodMax: v } = this;
    u.dTheta.value = _, u.mipInt.value = v - n;
    const b = this._sizeLods[o], A = 3 * b * (o > v - Fi ? o - v + Fi : 0), E = 4 * (this._cubeSize - b);
    qo(t, A, E, 3 * b, 2 * b), l.setRenderTarget(t), l.render(d, Vs);
  }
}
function xf(i) {
  const e = [], t = [], n = [];
  let o = i;
  const s = i - Fi + 1 + Qa.length;
  for (let r = 0; r < s; r++) {
    const a = Math.pow(2, o);
    t.push(a);
    let l = 1 / a;
    r > i - Fi ? l = Qa[r - i + Fi - 1] : r === 0 && (l = 0), n.push(l);
    const c = 1 / (a - 2), h = -c, d = 1 + c, u = [h, h, d, h, d, d, h, h, d, d, h, d], m = 6, _ = 6, g = 3, p = 2, f = 1, y = new Float32Array(g * _ * m), v = new Float32Array(p * _ * m), b = new Float32Array(f * _ * m);
    for (let E = 0; E < m; E++) {
      const T = E % 3 * 2 / 3 - 1, C = E > 2 ? 0 : -1, S = [
        T,
        C,
        0,
        T + 2 / 3,
        C,
        0,
        T + 2 / 3,
        C + 1,
        0,
        T,
        C,
        0,
        T + 2 / 3,
        C + 1,
        0,
        T,
        C + 1,
        0
      ];
      y.set(S, g * _ * E), v.set(u, p * _ * E);
      const M = [E, E, E, E, E, E];
      b.set(M, f * _ * E);
    }
    const A = new nn();
    A.setAttribute("position", new pt(y, g)), A.setAttribute("uv", new pt(v, p)), A.setAttribute("faceIndex", new pt(b, f)), e.push(A), o > Fi && o--;
  }
  return { lodPlanes: e, sizeLods: t, sigmas: n };
}
function nl(i, e, t) {
  const n = new ui(i, e, t);
  return n.texture.mapping = fs, n.texture.name = "PMREM.cubeUv", n.scissorTest = !0, n;
}
function qo(i, e, t, n, o) {
  i.viewport.set(e, t, n, o), i.scissor.set(e, t, n, o);
}
function bf(i, e, t) {
  const n = new Float32Array(ri), o = new V(0, 1, 0);
  return new Yn({
    name: "SphericalGaussianBlur",
    defines: {
      n: ri,
      CUBEUV_TEXEL_WIDTH: 1 / e,
      CUBEUV_TEXEL_HEIGHT: 1 / t,
      CUBEUV_MAX_MIP: `${i}.0`
    },
    uniforms: {
      envMap: { value: null },
      samples: { value: 1 },
      weights: { value: n },
      latitudinal: { value: !1 },
      dTheta: { value: 0 },
      mipInt: { value: 0 },
      poleAxis: { value: o }
    },
    vertexShader: ha(),
    fragmentShader: (
      /* glsl */
      `

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`
    ),
    blending: jn,
    depthTest: !1,
    depthWrite: !1
  });
}
function il() {
  return new Yn({
    name: "EquirectangularToCubeUV",
    uniforms: {
      envMap: { value: null }
    },
    vertexShader: ha(),
    fragmentShader: (
      /* glsl */
      `

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`
    ),
    blending: jn,
    depthTest: !1,
    depthWrite: !1
  });
}
function ol() {
  return new Yn({
    name: "CubemapToCubeUV",
    uniforms: {
      envMap: { value: null },
      flipEnvMap: { value: -1 }
    },
    vertexShader: ha(),
    fragmentShader: (
      /* glsl */
      `

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`
    ),
    blending: jn,
    depthTest: !1,
    depthWrite: !1
  });
}
function ha() {
  return (
    /* glsl */
    `

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`
  );
}
function vf(i) {
  let e = /* @__PURE__ */ new WeakMap(), t = null;
  function n(a) {
    if (a && a.isTexture) {
      const l = a.mapping, c = l === _r || l === xr, h = l === Zi || l === Ki;
      if (c || h) {
        let d = e.get(a);
        const u = d !== void 0 ? d.texture.pmremVersion : 0;
        if (a.isRenderTargetTexture && a.pmremVersion !== u)
          return t === null && (t = new Br(i)), d = c ? t.fromEquirectangular(a, d) : t.fromCubemap(a, d), d.texture.pmremVersion = a.pmremVersion, e.set(a, d), d.texture;
        if (d !== void 0)
          return d.texture;
        {
          const m = a.image;
          return c && m && m.height > 0 || h && m && o(m) ? (t === null && (t = new Br(i)), d = c ? t.fromEquirectangular(a) : t.fromCubemap(a), d.texture.pmremVersion = a.pmremVersion, e.set(a, d), a.addEventListener("dispose", s), d.texture) : null;
        }
      }
    }
    return a;
  }
  function o(a) {
    let l = 0;
    const c = 6;
    for (let h = 0; h < c; h++)
      a[h] !== void 0 && l++;
    return l === c;
  }
  function s(a) {
    const l = a.target;
    l.removeEventListener("dispose", s);
    const c = e.get(l);
    c !== void 0 && (e.delete(l), c.dispose());
  }
  function r() {
    e = /* @__PURE__ */ new WeakMap(), t !== null && (t.dispose(), t = null);
  }
  return {
    get: n,
    dispose: r
  };
}
function yf(i) {
  const e = {};
  function t(n) {
    if (e[n] !== void 0)
      return e[n];
    let o;
    switch (n) {
      case "WEBGL_depth_texture":
        o = i.getExtension("WEBGL_depth_texture") || i.getExtension("MOZ_WEBGL_depth_texture") || i.getExtension("WEBKIT_WEBGL_depth_texture");
        break;
      case "EXT_texture_filter_anisotropic":
        o = i.getExtension("EXT_texture_filter_anisotropic") || i.getExtension("MOZ_EXT_texture_filter_anisotropic") || i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
        break;
      case "WEBGL_compressed_texture_s3tc":
        o = i.getExtension("WEBGL_compressed_texture_s3tc") || i.getExtension("MOZ_WEBGL_compressed_texture_s3tc") || i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");
        break;
      case "WEBGL_compressed_texture_pvrtc":
        o = i.getExtension("WEBGL_compressed_texture_pvrtc") || i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");
        break;
      default:
        o = i.getExtension(n);
    }
    return e[n] = o, o;
  }
  return {
    has: function(n) {
      return t(n) !== null;
    },
    init: function() {
      t("EXT_color_buffer_float"), t("WEBGL_clip_cull_distance"), t("OES_texture_float_linear"), t("EXT_color_buffer_half_float"), t("WEBGL_multisampled_render_to_texture"), t("WEBGL_render_shared_exponent");
    },
    get: function(n) {
      const o = t(n);
      return o === null && go("THREE.WebGLRenderer: " + n + " extension not supported."), o;
    }
  };
}
function Mf(i, e, t, n) {
  const o = {}, s = /* @__PURE__ */ new WeakMap();
  function r(d) {
    const u = d.target;
    u.index !== null && e.remove(u.index);
    for (const _ in u.attributes)
      e.remove(u.attributes[_]);
    for (const _ in u.morphAttributes) {
      const g = u.morphAttributes[_];
      for (let p = 0, f = g.length; p < f; p++)
        e.remove(g[p]);
    }
    u.removeEventListener("dispose", r), delete o[u.id];
    const m = s.get(u);
    m && (e.remove(m), s.delete(u)), n.releaseStatesOfGeometry(u), u.isInstancedBufferGeometry === !0 && delete u._maxInstanceCount, t.memory.geometries--;
  }
  function a(d, u) {
    return o[u.id] === !0 || (u.addEventListener("dispose", r), o[u.id] = !0, t.memory.geometries++), u;
  }
  function l(d) {
    const u = d.attributes;
    for (const _ in u)
      e.update(u[_], i.ARRAY_BUFFER);
    const m = d.morphAttributes;
    for (const _ in m) {
      const g = m[_];
      for (let p = 0, f = g.length; p < f; p++)
        e.update(g[p], i.ARRAY_BUFFER);
    }
  }
  function c(d) {
    const u = [], m = d.index, _ = d.attributes.position;
    let g = 0;
    if (m !== null) {
      const y = m.array;
      g = m.version;
      for (let v = 0, b = y.length; v < b; v += 3) {
        const A = y[v + 0], E = y[v + 1], T = y[v + 2];
        u.push(A, E, E, T, T, A);
      }
    } else if (_ !== void 0) {
      const y = _.array;
      g = _.version;
      for (let v = 0, b = y.length / 3 - 1; v < b; v += 3) {
        const A = v + 0, E = v + 1, T = v + 2;
        u.push(A, E, E, T, T, A);
      }
    } else
      return;
    const p = new (Sc(u) ? Pc : Cc)(u, 1);
    p.version = g;
    const f = s.get(d);
    f && e.remove(f), s.set(d, p);
  }
  function h(d) {
    const u = s.get(d);
    if (u) {
      const m = d.index;
      m !== null && u.version < m.version && c(d);
    } else
      c(d);
    return s.get(d);
  }
  return {
    get: a,
    update: l,
    getWireframeAttribute: h
  };
}
function Sf(i, e, t) {
  let n;
  function o(u) {
    n = u;
  }
  let s, r;
  function a(u) {
    s = u.type, r = u.bytesPerElement;
  }
  function l(u, m) {
    i.drawElements(n, m, s, u * r), t.update(m, n, 1);
  }
  function c(u, m, _) {
    _ !== 0 && (i.drawElementsInstanced(n, m, s, u * r, _), t.update(m, n, _));
  }
  function h(u, m, _) {
    if (_ === 0) return;
    e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n, m, 0, s, u, 0, _);
    let p = 0;
    for (let f = 0; f < _; f++)
      p += m[f];
    t.update(p, n, 1);
  }
  function d(u, m, _, g) {
    if (_ === 0) return;
    const p = e.get("WEBGL_multi_draw");
    if (p === null)
      for (let f = 0; f < u.length; f++)
        c(u[f] / r, m[f], g[f]);
    else {
      p.multiDrawElementsInstancedWEBGL(n, m, 0, s, u, 0, g, 0, _);
      let f = 0;
      for (let y = 0; y < _; y++)
        f += m[y] * g[y];
      t.update(f, n, 1);
    }
  }
  this.setMode = o, this.setIndex = a, this.render = l, this.renderInstances = c, this.renderMultiDraw = h, this.renderMultiDrawInstances = d;
}
function wf(i) {
  const e = {
    geometries: 0,
    textures: 0
  }, t = {
    frame: 0,
    calls: 0,
    triangles: 0,
    points: 0,
    lines: 0
  };
  function n(s, r, a) {
    switch (t.calls++, r) {
      case i.TRIANGLES:
        t.triangles += a * (s / 3);
        break;
      case i.LINES:
        t.lines += a * (s / 2);
        break;
      case i.LINE_STRIP:
        t.lines += a * (s - 1);
        break;
      case i.LINE_LOOP:
        t.lines += a * s;
        break;
      case i.POINTS:
        t.points += a * s;
        break;
      default:
        console.error("THREE.WebGLInfo: Unknown draw mode:", r);
        break;
    }
  }
  function o() {
    t.calls = 0, t.triangles = 0, t.points = 0, t.lines = 0;
  }
  return {
    memory: e,
    render: t,
    programs: null,
    autoReset: !0,
    reset: o,
    update: n
  };
}
function Ef(i, e, t) {
  const n = /* @__PURE__ */ new WeakMap(), o = new ft();
  function s(r, a, l) {
    const c = r.morphTargetInfluences, h = a.morphAttributes.position || a.morphAttributes.normal || a.morphAttributes.color, d = h !== void 0 ? h.length : 0;
    let u = n.get(a);
    if (u === void 0 || u.count !== d) {
      let S = function() {
        T.dispose(), n.delete(a), a.removeEventListener("dispose", S);
      };
      u !== void 0 && u.texture.dispose();
      const m = a.morphAttributes.position !== void 0, _ = a.morphAttributes.normal !== void 0, g = a.morphAttributes.color !== void 0, p = a.morphAttributes.position || [], f = a.morphAttributes.normal || [], y = a.morphAttributes.color || [];
      let v = 0;
      m === !0 && (v = 1), _ === !0 && (v = 2), g === !0 && (v = 3);
      let b = a.attributes.position.count * v, A = 1;
      b > e.maxTextureSize && (A = Math.ceil(b / e.maxTextureSize), b = e.maxTextureSize);
      const E = new Float32Array(b * A * 4 * d), T = new Ec(E, b, A, d);
      T.type = hn, T.needsUpdate = !0;
      const C = v * 4;
      for (let M = 0; M < d; M++) {
        const D = p[M], W = f[M], k = y[M], q = b * A * 4 * M;
        for (let ne = 0; ne < D.count; ne++) {
          const O = ne * C;
          m === !0 && (o.fromBufferAttribute(D, ne), E[q + O + 0] = o.x, E[q + O + 1] = o.y, E[q + O + 2] = o.z, E[q + O + 3] = 0), _ === !0 && (o.fromBufferAttribute(W, ne), E[q + O + 4] = o.x, E[q + O + 5] = o.y, E[q + O + 6] = o.z, E[q + O + 7] = 0), g === !0 && (o.fromBufferAttribute(k, ne), E[q + O + 8] = o.x, E[q + O + 9] = o.y, E[q + O + 10] = o.z, E[q + O + 11] = k.itemSize === 4 ? o.w : 1);
        }
      }
      u = {
        count: d,
        texture: T,
        size: new Ye(b, A)
      }, n.set(a, u), a.addEventListener("dispose", S);
    }
    if (r.isInstancedMesh === !0 && r.morphTexture !== null)
      l.getUniforms().setValue(i, "morphTexture", r.morphTexture, t);
    else {
      let m = 0;
      for (let g = 0; g < c.length; g++)
        m += c[g];
      const _ = a.morphTargetsRelative ? 1 : 1 - m;
      l.getUniforms().setValue(i, "morphTargetBaseInfluence", _), l.getUniforms().setValue(i, "morphTargetInfluences", c);
    }
    l.getUniforms().setValue(i, "morphTargetsTexture", u.texture, t), l.getUniforms().setValue(i, "morphTargetsTextureSize", u.size);
  }
  return {
    update: s
  };
}
function Tf(i, e, t, n) {
  let o = /* @__PURE__ */ new WeakMap();
  function s(l) {
    const c = n.render.frame, h = l.geometry, d = e.get(l, h);
    if (o.get(d) !== c && (e.update(d), o.set(d, c)), l.isInstancedMesh && (l.hasEventListener("dispose", a) === !1 && l.addEventListener("dispose", a), o.get(l) !== c && (t.update(l.instanceMatrix, i.ARRAY_BUFFER), l.instanceColor !== null && t.update(l.instanceColor, i.ARRAY_BUFFER), o.set(l, c))), l.isSkinnedMesh) {
      const u = l.skeleton;
      o.get(u) !== c && (u.update(), o.set(u, c));
    }
    return d;
  }
  function r() {
    o = /* @__PURE__ */ new WeakMap();
  }
  function a(l) {
    const c = l.target;
    c.removeEventListener("dispose", a), t.remove(c.instanceMatrix), c.instanceColor !== null && t.remove(c.instanceColor);
  }
  return {
    update: s,
    dispose: r
  };
}
class Oc extends Ct {
  constructor(e, t, n, o, s, r, a, l, c, h = qi) {
    if (h !== qi && h !== Qi)
      throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");
    n === void 0 && h === qi && (n = di), n === void 0 && h === Qi && (n = Ji), super(null, o, s, r, a, l, h, n, c), this.isDepthTexture = !0, this.image = { width: e, height: t }, this.magFilter = a !== void 0 ? a : Kt, this.minFilter = l !== void 0 ? l : Kt, this.flipY = !1, this.generateMipmaps = !1, this.compareFunction = null;
  }
  copy(e) {
    return super.copy(e), this.compareFunction = e.compareFunction, this;
  }
  toJSON(e) {
    const t = super.toJSON(e);
    return this.compareFunction !== null && (t.compareFunction = this.compareFunction), t;
  }
}
const kc = /* @__PURE__ */ new Ct(), sl = /* @__PURE__ */ new Oc(1, 1), Fc = /* @__PURE__ */ new Ec(), zc = /* @__PURE__ */ new dh(), Hc = /* @__PURE__ */ new Ic(), rl = [], al = [], ll = new Float32Array(16), cl = new Float32Array(9), hl = new Float32Array(4);
function so(i, e, t) {
  const n = i[0];
  if (n <= 0 || n > 0) return i;
  const o = e * t;
  let s = rl[o];
  if (s === void 0 && (s = new Float32Array(o), rl[o] = s), e !== 0) {
    n.toArray(s, 0);
    for (let r = 1, a = 0; r !== e; ++r)
      a += t, i[r].toArray(s, a);
  }
  return s;
}
function Tt(i, e) {
  if (i.length !== e.length) return !1;
  for (let t = 0, n = i.length; t < n; t++)
    if (i[t] !== e[t]) return !1;
  return !0;
}
function At(i, e) {
  for (let t = 0, n = e.length; t < n; t++)
    i[t] = e[t];
}
function gs(i, e) {
  let t = al[e];
  t === void 0 && (t = new Int32Array(e), al[e] = t);
  for (let n = 0; n !== e; ++n)
    t[n] = i.allocateTextureUnit();
  return t;
}
function Af(i, e) {
  const t = this.cache;
  t[0] !== e && (i.uniform1f(this.addr, e), t[0] = e);
}
function Rf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y) && (i.uniform2f(this.addr, e.x, e.y), t[0] = e.x, t[1] = e.y);
  else {
    if (Tt(t, e)) return;
    i.uniform2fv(this.addr, e), At(t, e);
  }
}
function Cf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y || t[2] !== e.z) && (i.uniform3f(this.addr, e.x, e.y, e.z), t[0] = e.x, t[1] = e.y, t[2] = e.z);
  else if (e.r !== void 0)
    (t[0] !== e.r || t[1] !== e.g || t[2] !== e.b) && (i.uniform3f(this.addr, e.r, e.g, e.b), t[0] = e.r, t[1] = e.g, t[2] = e.b);
  else {
    if (Tt(t, e)) return;
    i.uniform3fv(this.addr, e), At(t, e);
  }
}
function Pf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y || t[2] !== e.z || t[3] !== e.w) && (i.uniform4f(this.addr, e.x, e.y, e.z, e.w), t[0] = e.x, t[1] = e.y, t[2] = e.z, t[3] = e.w);
  else {
    if (Tt(t, e)) return;
    i.uniform4fv(this.addr, e), At(t, e);
  }
}
function Lf(i, e) {
  const t = this.cache, n = e.elements;
  if (n === void 0) {
    if (Tt(t, e)) return;
    i.uniformMatrix2fv(this.addr, !1, e), At(t, e);
  } else {
    if (Tt(t, n)) return;
    hl.set(n), i.uniformMatrix2fv(this.addr, !1, hl), At(t, n);
  }
}
function Df(i, e) {
  const t = this.cache, n = e.elements;
  if (n === void 0) {
    if (Tt(t, e)) return;
    i.uniformMatrix3fv(this.addr, !1, e), At(t, e);
  } else {
    if (Tt(t, n)) return;
    cl.set(n), i.uniformMatrix3fv(this.addr, !1, cl), At(t, n);
  }
}
function If(i, e) {
  const t = this.cache, n = e.elements;
  if (n === void 0) {
    if (Tt(t, e)) return;
    i.uniformMatrix4fv(this.addr, !1, e), At(t, e);
  } else {
    if (Tt(t, n)) return;
    ll.set(n), i.uniformMatrix4fv(this.addr, !1, ll), At(t, n);
  }
}
function Uf(i, e) {
  const t = this.cache;
  t[0] !== e && (i.uniform1i(this.addr, e), t[0] = e);
}
function Nf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y) && (i.uniform2i(this.addr, e.x, e.y), t[0] = e.x, t[1] = e.y);
  else {
    if (Tt(t, e)) return;
    i.uniform2iv(this.addr, e), At(t, e);
  }
}
function Of(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y || t[2] !== e.z) && (i.uniform3i(this.addr, e.x, e.y, e.z), t[0] = e.x, t[1] = e.y, t[2] = e.z);
  else {
    if (Tt(t, e)) return;
    i.uniform3iv(this.addr, e), At(t, e);
  }
}
function kf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y || t[2] !== e.z || t[3] !== e.w) && (i.uniform4i(this.addr, e.x, e.y, e.z, e.w), t[0] = e.x, t[1] = e.y, t[2] = e.z, t[3] = e.w);
  else {
    if (Tt(t, e)) return;
    i.uniform4iv(this.addr, e), At(t, e);
  }
}
function Ff(i, e) {
  const t = this.cache;
  t[0] !== e && (i.uniform1ui(this.addr, e), t[0] = e);
}
function zf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y) && (i.uniform2ui(this.addr, e.x, e.y), t[0] = e.x, t[1] = e.y);
  else {
    if (Tt(t, e)) return;
    i.uniform2uiv(this.addr, e), At(t, e);
  }
}
function Hf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y || t[2] !== e.z) && (i.uniform3ui(this.addr, e.x, e.y, e.z), t[0] = e.x, t[1] = e.y, t[2] = e.z);
  else {
    if (Tt(t, e)) return;
    i.uniform3uiv(this.addr, e), At(t, e);
  }
}
function Vf(i, e) {
  const t = this.cache;
  if (e.x !== void 0)
    (t[0] !== e.x || t[1] !== e.y || t[2] !== e.z || t[3] !== e.w) && (i.uniform4ui(this.addr, e.x, e.y, e.z, e.w), t[0] = e.x, t[1] = e.y, t[2] = e.z, t[3] = e.w);
  else {
    if (Tt(t, e)) return;
    i.uniform4uiv(this.addr, e), At(t, e);
  }
}
function Gf(i, e, t) {
  const n = this.cache, o = t.allocateTextureUnit();
  n[0] !== o && (i.uniform1i(this.addr, o), n[0] = o);
  let s;
  this.type === i.SAMPLER_2D_SHADOW ? (sl.compareFunction = Mc, s = sl) : s = kc, t.setTexture2D(e || s, o);
}
function Wf(i, e, t) {
  const n = this.cache, o = t.allocateTextureUnit();
  n[0] !== o && (i.uniform1i(this.addr, o), n[0] = o), t.setTexture3D(e || zc, o);
}
function Xf(i, e, t) {
  const n = this.cache, o = t.allocateTextureUnit();
  n[0] !== o && (i.uniform1i(this.addr, o), n[0] = o), t.setTextureCube(e || Hc, o);
}
function qf(i, e, t) {
  const n = this.cache, o = t.allocateTextureUnit();
  n[0] !== o && (i.uniform1i(this.addr, o), n[0] = o), t.setTexture2DArray(e || Fc, o);
}
function $f(i) {
  switch (i) {
    case 5126:
      return Af;
    // FLOAT
    case 35664:
      return Rf;
    // _VEC2
    case 35665:
      return Cf;
    // _VEC3
    case 35666:
      return Pf;
    // _VEC4
    case 35674:
      return Lf;
    // _MAT2
    case 35675:
      return Df;
    // _MAT3
    case 35676:
      return If;
    // _MAT4
    case 5124:
    case 35670:
      return Uf;
    // INT, BOOL
    case 35667:
    case 35671:
      return Nf;
    // _VEC2
    case 35668:
    case 35672:
      return Of;
    // _VEC3
    case 35669:
    case 35673:
      return kf;
    // _VEC4
    case 5125:
      return Ff;
    // UINT
    case 36294:
      return zf;
    // _VEC2
    case 36295:
      return Hf;
    // _VEC3
    case 36296:
      return Vf;
    // _VEC4
    case 35678:
    // SAMPLER_2D
    case 36198:
    // SAMPLER_EXTERNAL_OES
    case 36298:
    // INT_SAMPLER_2D
    case 36306:
    // UNSIGNED_INT_SAMPLER_2D
    case 35682:
      return Gf;
    case 35679:
    // SAMPLER_3D
    case 36299:
    // INT_SAMPLER_3D
    case 36307:
      return Wf;
    case 35680:
    // SAMPLER_CUBE
    case 36300:
    // INT_SAMPLER_CUBE
    case 36308:
    // UNSIGNED_INT_SAMPLER_CUBE
    case 36293:
      return Xf;
    case 36289:
    // SAMPLER_2D_ARRAY
    case 36303:
    // INT_SAMPLER_2D_ARRAY
    case 36311:
    // UNSIGNED_INT_SAMPLER_2D_ARRAY
    case 36292:
      return qf;
  }
}
function jf(i, e) {
  i.uniform1fv(this.addr, e);
}
function Bf(i, e) {
  const t = so(e, this.size, 2);
  i.uniform2fv(this.addr, t);
}
function Yf(i, e) {
  const t = so(e, this.size, 3);
  i.uniform3fv(this.addr, t);
}
function Zf(i, e) {
  const t = so(e, this.size, 4);
  i.uniform4fv(this.addr, t);
}
function Kf(i, e) {
  const t = so(e, this.size, 4);
  i.uniformMatrix2fv(this.addr, !1, t);
}
function Jf(i, e) {
  const t = so(e, this.size, 9);
  i.uniformMatrix3fv(this.addr, !1, t);
}
function Qf(i, e) {
  const t = so(e, this.size, 16);
  i.uniformMatrix4fv(this.addr, !1, t);
}
function ep(i, e) {
  i.uniform1iv(this.addr, e);
}
function tp(i, e) {
  i.uniform2iv(this.addr, e);
}
function np(i, e) {
  i.uniform3iv(this.addr, e);
}
function ip(i, e) {
  i.uniform4iv(this.addr, e);
}
function op(i, e) {
  i.uniform1uiv(this.addr, e);
}
function sp(i, e) {
  i.uniform2uiv(this.addr, e);
}
function rp(i, e) {
  i.uniform3uiv(this.addr, e);
}
function ap(i, e) {
  i.uniform4uiv(this.addr, e);
}
function lp(i, e, t) {
  const n = this.cache, o = e.length, s = gs(t, o);
  Tt(n, s) || (i.uniform1iv(this.addr, s), At(n, s));
  for (let r = 0; r !== o; ++r)
    t.setTexture2D(e[r] || kc, s[r]);
}
function cp(i, e, t) {
  const n = this.cache, o = e.length, s = gs(t, o);
  Tt(n, s) || (i.uniform1iv(this.addr, s), At(n, s));
  for (let r = 0; r !== o; ++r)
    t.setTexture3D(e[r] || zc, s[r]);
}
function hp(i, e, t) {
  const n = this.cache, o = e.length, s = gs(t, o);
  Tt(n, s) || (i.uniform1iv(this.addr, s), At(n, s));
  for (let r = 0; r !== o; ++r)
    t.setTextureCube(e[r] || Hc, s[r]);
}
function dp(i, e, t) {
  const n = this.cache, o = e.length, s = gs(t, o);
  Tt(n, s) || (i.uniform1iv(this.addr, s), At(n, s));
  for (let r = 0; r !== o; ++r)
    t.setTexture2DArray(e[r] || Fc, s[r]);
}
function up(i) {
  switch (i) {
    case 5126:
      return jf;
    // FLOAT
    case 35664:
      return Bf;
    // _VEC2
    case 35665:
      return Yf;
    // _VEC3
    case 35666:
      return Zf;
    // _VEC4
    case 35674:
      return Kf;
    // _MAT2
    case 35675:
      return Jf;
    // _MAT3
    case 35676:
      return Qf;
    // _MAT4
    case 5124:
    case 35670:
      return ep;
    // INT, BOOL
    case 35667:
    case 35671:
      return tp;
    // _VEC2
    case 35668:
    case 35672:
      return np;
    // _VEC3
    case 35669:
    case 35673:
      return ip;
    // _VEC4
    case 5125:
      return op;
    // UINT
    case 36294:
      return sp;
    // _VEC2
    case 36295:
      return rp;
    // _VEC3
    case 36296:
      return ap;
    // _VEC4
    case 35678:
    // SAMPLER_2D
    case 36198:
    // SAMPLER_EXTERNAL_OES
    case 36298:
    // INT_SAMPLER_2D
    case 36306:
    // UNSIGNED_INT_SAMPLER_2D
    case 35682:
      return lp;
    case 35679:
    // SAMPLER_3D
    case 36299:
    // INT_SAMPLER_3D
    case 36307:
      return cp;
    case 35680:
    // SAMPLER_CUBE
    case 36300:
    // INT_SAMPLER_CUBE
    case 36308:
    // UNSIGNED_INT_SAMPLER_CUBE
    case 36293:
      return hp;
    case 36289:
    // SAMPLER_2D_ARRAY
    case 36303:
    // INT_SAMPLER_2D_ARRAY
    case 36311:
    // UNSIGNED_INT_SAMPLER_2D_ARRAY
    case 36292:
      return dp;
  }
}
class fp {
  constructor(e, t, n) {
    this.id = e, this.addr = n, this.cache = [], this.type = t.type, this.setValue = $f(t.type);
  }
}
class pp {
  constructor(e, t, n) {
    this.id = e, this.addr = n, this.cache = [], this.type = t.type, this.size = t.size, this.setValue = up(t.type);
  }
}
class mp {
  constructor(e) {
    this.id = e, this.seq = [], this.map = {};
  }
  setValue(e, t, n) {
    const o = this.seq;
    for (let s = 0, r = o.length; s !== r; ++s) {
      const a = o[s];
      a.setValue(e, t[a.id], n);
    }
  }
}
const $s = /(\w+)(\])?(\[|\.)?/g;
function dl(i, e) {
  i.seq.push(e), i.map[e.id] = e;
}
function gp(i, e, t) {
  const n = i.name, o = n.length;
  for ($s.lastIndex = 0; ; ) {
    const s = $s.exec(n), r = $s.lastIndex;
    let a = s[1];
    const l = s[2] === "]", c = s[3];
    if (l && (a = a | 0), c === void 0 || c === "[" && r + 2 === o) {
      dl(t, c === void 0 ? new fp(a, i, e) : new pp(a, i, e));
      break;
    } else {
      let d = t.map[a];
      d === void 0 && (d = new mp(a), dl(t, d)), t = d;
    }
  }
}
class os {
  constructor(e, t) {
    this.seq = [], this.map = {};
    const n = e.getProgramParameter(t, e.ACTIVE_UNIFORMS);
    for (let o = 0; o < n; ++o) {
      const s = e.getActiveUniform(t, o), r = e.getUniformLocation(t, s.name);
      gp(s, r, this);
    }
  }
  setValue(e, t, n, o) {
    const s = this.map[t];
    s !== void 0 && s.setValue(e, n, o);
  }
  setOptional(e, t, n) {
    const o = t[n];
    o !== void 0 && this.setValue(e, n, o);
  }
  static upload(e, t, n, o) {
    for (let s = 0, r = t.length; s !== r; ++s) {
      const a = t[s], l = n[a.id];
      l.needsUpdate !== !1 && a.setValue(e, l.value, o);
    }
  }
  static seqWithValue(e, t) {
    const n = [];
    for (let o = 0, s = e.length; o !== s; ++o) {
      const r = e[o];
      r.id in t && n.push(r);
    }
    return n;
  }
}
function ul(i, e, t) {
  const n = i.createShader(e);
  return i.shaderSource(n, t), i.compileShader(n), n;
}
const _p = 37297;
let xp = 0;
function bp(i, e) {
  const t = i.split(`
`), n = [], o = Math.max(e - 6, 0), s = Math.min(e + 6, t.length);
  for (let r = o; r < s; r++) {
    const a = r + 1;
    n.push(`${a === e ? ">" : " "} ${a}: ${t[r]}`);
  }
  return n.join(`
`);
}
const fl = /* @__PURE__ */ new Ke();
function vp(i) {
  st._getMatrix(fl, st.workingColorSpace, i);
  const e = `mat3( ${fl.elements.map((t) => t.toFixed(4))} )`;
  switch (st.getTransfer(i)) {
    case ps:
      return [e, "LinearTransferOETF"];
    case dt:
      return [e, "sRGBTransferOETF"];
    default:
      return console.warn("THREE.WebGLProgram: Unsupported color space: ", i), [e, "LinearTransferOETF"];
  }
}
function pl(i, e, t) {
  const n = i.getShaderParameter(e, i.COMPILE_STATUS), o = i.getShaderInfoLog(e).trim();
  if (n && o === "") return "";
  const s = /ERROR: 0:(\d+)/.exec(o);
  if (s) {
    const r = parseInt(s[1]);
    return t.toUpperCase() + `

` + o + `

` + bp(i.getShaderSource(e), r);
  } else
    return o;
}
function yp(i, e) {
  const t = vp(e);
  return [
    `vec4 ${i}( vec4 value ) {`,
    `	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,
    "}"
  ].join(`
`);
}
function Mp(i, e) {
  let t;
  switch (e) {
    case z0:
      t = "Linear";
      break;
    case H0:
      t = "Reinhard";
      break;
    case V0:
      t = "Cineon";
      break;
    case G0:
      t = "ACESFilmic";
      break;
    case X0:
      t = "AgX";
      break;
    case cc:
      t = "Neutral";
      break;
    case W0:
      t = "Custom";
      break;
    default:
      console.warn("THREE.WebGLProgram: Unsupported toneMapping:", e), t = "Linear";
  }
  return "vec3 " + i + "( vec3 color ) { return " + t + "ToneMapping( color ); }";
}
const $o = /* @__PURE__ */ new V();
function Sp() {
  st.getLuminanceCoefficients($o);
  const i = $o.x.toFixed(4), e = $o.y.toFixed(4), t = $o.z.toFixed(4);
  return [
    "float luminance( const in vec3 rgb ) {",
    `	const vec3 weights = vec3( ${i}, ${e}, ${t} );`,
    "	return dot( weights, rgb );",
    "}"
  ].join(`
`);
}
function wp(i) {
  return [
    i.extensionClipCullDistance ? "#extension GL_ANGLE_clip_cull_distance : require" : "",
    i.extensionMultiDraw ? "#extension GL_ANGLE_multi_draw : require" : ""
  ].filter(_o).join(`
`);
}
function Ep(i) {
  const e = [];
  for (const t in i) {
    const n = i[t];
    n !== !1 && e.push("#define " + t + " " + n);
  }
  return e.join(`
`);
}
function Tp(i, e) {
  const t = {}, n = i.getProgramParameter(e, i.ACTIVE_ATTRIBUTES);
  for (let o = 0; o < n; o++) {
    const s = i.getActiveAttrib(e, o), r = s.name;
    let a = 1;
    s.type === i.FLOAT_MAT2 && (a = 2), s.type === i.FLOAT_MAT3 && (a = 3), s.type === i.FLOAT_MAT4 && (a = 4), t[r] = {
      type: s.type,
      location: i.getAttribLocation(e, r),
      locationSize: a
    };
  }
  return t;
}
function _o(i) {
  return i !== "";
}
function ml(i, e) {
  const t = e.numSpotLightShadows + e.numSpotLightMaps - e.numSpotLightShadowsWithMaps;
  return i.replace(/NUM_DIR_LIGHTS/g, e.numDirLights).replace(/NUM_SPOT_LIGHTS/g, e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g, e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g, t).replace(/NUM_RECT_AREA_LIGHTS/g, e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g, e.numPointLights).replace(/NUM_HEMI_LIGHTS/g, e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g, e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g, e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g, e.numPointLightShadows);
}
function gl(i, e) {
  return i.replace(/NUM_CLIPPING_PLANES/g, e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g, e.numClippingPlanes - e.numClipIntersection);
}
const Ap = /^[ \t]*#include +<([\w\d./]+)>/gm;
function Yr(i) {
  return i.replace(Ap, Cp);
}
const Rp = /* @__PURE__ */ new Map();
function Cp(i, e) {
  let t = Qe[e];
  if (t === void 0) {
    const n = Rp.get(e);
    if (n !== void 0)
      t = Qe[n], console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.', e, n);
    else
      throw new Error("Can not resolve #include <" + e + ">");
  }
  return Yr(t);
}
const Pp = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
function _l(i) {
  return i.replace(Pp, Lp);
}
function Lp(i, e, t, n) {
  let o = "";
  for (let s = parseInt(e); s < parseInt(t); s++)
    o += n.replace(/\[\s*i\s*\]/g, "[ " + s + " ]").replace(/UNROLLED_LOOP_INDEX/g, s);
  return o;
}
function xl(i) {
  let e = `precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;
  return i.precision === "highp" ? e += `
#define HIGH_PRECISION` : i.precision === "mediump" ? e += `
#define MEDIUM_PRECISION` : i.precision === "lowp" && (e += `
#define LOW_PRECISION`), e;
}
function Dp(i) {
  let e = "SHADOWMAP_TYPE_BASIC";
  return i.shadowMapType === rc ? e = "SHADOWMAP_TYPE_PCF" : i.shadowMapType === ac ? e = "SHADOWMAP_TYPE_PCF_SOFT" : i.shadowMapType === En && (e = "SHADOWMAP_TYPE_VSM"), e;
}
function Ip(i) {
  let e = "ENVMAP_TYPE_CUBE";
  if (i.envMap)
    switch (i.envMapMode) {
      case Zi:
      case Ki:
        e = "ENVMAP_TYPE_CUBE";
        break;
      case fs:
        e = "ENVMAP_TYPE_CUBE_UV";
        break;
    }
  return e;
}
function Up(i) {
  let e = "ENVMAP_MODE_REFLECTION";
  if (i.envMap)
    switch (i.envMapMode) {
      case Ki:
        e = "ENVMAP_MODE_REFRACTION";
        break;
    }
  return e;
}
function Np(i) {
  let e = "ENVMAP_BLENDING_NONE";
  if (i.envMap)
    switch (i.combine) {
      case lc:
        e = "ENVMAP_BLENDING_MULTIPLY";
        break;
      case k0:
        e = "ENVMAP_BLENDING_MIX";
        break;
      case F0:
        e = "ENVMAP_BLENDING_ADD";
        break;
    }
  return e;
}
function Op(i) {
  const e = i.envMapCubeUVHeight;
  if (e === null) return null;
  const t = Math.log2(e) - 2, n = 1 / e;
  return { texelWidth: 1 / (3 * Math.max(Math.pow(2, t), 112)), texelHeight: n, maxMip: t };
}
function kp(i, e, t, n) {
  const o = i.getContext(), s = t.defines;
  let r = t.vertexShader, a = t.fragmentShader;
  const l = Dp(t), c = Ip(t), h = Up(t), d = Np(t), u = Op(t), m = wp(t), _ = Ep(s), g = o.createProgram();
  let p, f, y = t.glslVersion ? "#version " + t.glslVersion + `
` : "";
  t.isRawShaderMaterial ? (p = [
    "#define SHADER_TYPE " + t.shaderType,
    "#define SHADER_NAME " + t.shaderName,
    _
  ].filter(_o).join(`
`), p.length > 0 && (p += `
`), f = [
    "#define SHADER_TYPE " + t.shaderType,
    "#define SHADER_NAME " + t.shaderName,
    _
  ].filter(_o).join(`
`), f.length > 0 && (f += `
`)) : (p = [
    xl(t),
    "#define SHADER_TYPE " + t.shaderType,
    "#define SHADER_NAME " + t.shaderName,
    _,
    t.extensionClipCullDistance ? "#define USE_CLIP_DISTANCE" : "",
    t.batching ? "#define USE_BATCHING" : "",
    t.batchingColor ? "#define USE_BATCHING_COLOR" : "",
    t.instancing ? "#define USE_INSTANCING" : "",
    t.instancingColor ? "#define USE_INSTANCING_COLOR" : "",
    t.instancingMorph ? "#define USE_INSTANCING_MORPH" : "",
    t.useFog && t.fog ? "#define USE_FOG" : "",
    t.useFog && t.fogExp2 ? "#define FOG_EXP2" : "",
    t.map ? "#define USE_MAP" : "",
    t.envMap ? "#define USE_ENVMAP" : "",
    t.envMap ? "#define " + h : "",
    t.lightMap ? "#define USE_LIGHTMAP" : "",
    t.aoMap ? "#define USE_AOMAP" : "",
    t.bumpMap ? "#define USE_BUMPMAP" : "",
    t.normalMap ? "#define USE_NORMALMAP" : "",
    t.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "",
    t.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "",
    t.displacementMap ? "#define USE_DISPLACEMENTMAP" : "",
    t.emissiveMap ? "#define USE_EMISSIVEMAP" : "",
    t.anisotropy ? "#define USE_ANISOTROPY" : "",
    t.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "",
    t.clearcoatMap ? "#define USE_CLEARCOATMAP" : "",
    t.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "",
    t.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "",
    t.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "",
    t.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "",
    t.specularMap ? "#define USE_SPECULARMAP" : "",
    t.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "",
    t.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "",
    t.roughnessMap ? "#define USE_ROUGHNESSMAP" : "",
    t.metalnessMap ? "#define USE_METALNESSMAP" : "",
    t.alphaMap ? "#define USE_ALPHAMAP" : "",
    t.alphaHash ? "#define USE_ALPHAHASH" : "",
    t.transmission ? "#define USE_TRANSMISSION" : "",
    t.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "",
    t.thicknessMap ? "#define USE_THICKNESSMAP" : "",
    t.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "",
    t.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "",
    //
    t.mapUv ? "#define MAP_UV " + t.mapUv : "",
    t.alphaMapUv ? "#define ALPHAMAP_UV " + t.alphaMapUv : "",
    t.lightMapUv ? "#define LIGHTMAP_UV " + t.lightMapUv : "",
    t.aoMapUv ? "#define AOMAP_UV " + t.aoMapUv : "",
    t.emissiveMapUv ? "#define EMISSIVEMAP_UV " + t.emissiveMapUv : "",
    t.bumpMapUv ? "#define BUMPMAP_UV " + t.bumpMapUv : "",
    t.normalMapUv ? "#define NORMALMAP_UV " + t.normalMapUv : "",
    t.displacementMapUv ? "#define DISPLACEMENTMAP_UV " + t.displacementMapUv : "",
    t.metalnessMapUv ? "#define METALNESSMAP_UV " + t.metalnessMapUv : "",
    t.roughnessMapUv ? "#define ROUGHNESSMAP_UV " + t.roughnessMapUv : "",
    t.anisotropyMapUv ? "#define ANISOTROPYMAP_UV " + t.anisotropyMapUv : "",
    t.clearcoatMapUv ? "#define CLEARCOATMAP_UV " + t.clearcoatMapUv : "",
    t.clearcoatNormalMapUv ? "#define CLEARCOAT_NORMALMAP_UV " + t.clearcoatNormalMapUv : "",
    t.clearcoatRoughnessMapUv ? "#define CLEARCOAT_ROUGHNESSMAP_UV " + t.clearcoatRoughnessMapUv : "",
    t.iridescenceMapUv ? "#define IRIDESCENCEMAP_UV " + t.iridescenceMapUv : "",
    t.iridescenceThicknessMapUv ? "#define IRIDESCENCE_THICKNESSMAP_UV " + t.iridescenceThicknessMapUv : "",
    t.sheenColorMapUv ? "#define SHEEN_COLORMAP_UV " + t.sheenColorMapUv : "",
    t.sheenRoughnessMapUv ? "#define SHEEN_ROUGHNESSMAP_UV " + t.sheenRoughnessMapUv : "",
    t.specularMapUv ? "#define SPECULARMAP_UV " + t.specularMapUv : "",
    t.specularColorMapUv ? "#define SPECULAR_COLORMAP_UV " + t.specularColorMapUv : "",
    t.specularIntensityMapUv ? "#define SPECULAR_INTENSITYMAP_UV " + t.specularIntensityMapUv : "",
    t.transmissionMapUv ? "#define TRANSMISSIONMAP_UV " + t.transmissionMapUv : "",
    t.thicknessMapUv ? "#define THICKNESSMAP_UV " + t.thicknessMapUv : "",
    //
    t.vertexTangents && t.flatShading === !1 ? "#define USE_TANGENT" : "",
    t.vertexColors ? "#define USE_COLOR" : "",
    t.vertexAlphas ? "#define USE_COLOR_ALPHA" : "",
    t.vertexUv1s ? "#define USE_UV1" : "",
    t.vertexUv2s ? "#define USE_UV2" : "",
    t.vertexUv3s ? "#define USE_UV3" : "",
    t.pointsUvs ? "#define USE_POINTS_UV" : "",
    t.flatShading ? "#define FLAT_SHADED" : "",
    t.skinning ? "#define USE_SKINNING" : "",
    t.morphTargets ? "#define USE_MORPHTARGETS" : "",
    t.morphNormals && t.flatShading === !1 ? "#define USE_MORPHNORMALS" : "",
    t.morphColors ? "#define USE_MORPHCOLORS" : "",
    t.morphTargetsCount > 0 ? "#define MORPHTARGETS_TEXTURE_STRIDE " + t.morphTextureStride : "",
    t.morphTargetsCount > 0 ? "#define MORPHTARGETS_COUNT " + t.morphTargetsCount : "",
    t.doubleSided ? "#define DOUBLE_SIDED" : "",
    t.flipSided ? "#define FLIP_SIDED" : "",
    t.shadowMapEnabled ? "#define USE_SHADOWMAP" : "",
    t.shadowMapEnabled ? "#define " + l : "",
    t.sizeAttenuation ? "#define USE_SIZEATTENUATION" : "",
    t.numLightProbes > 0 ? "#define USE_LIGHT_PROBES" : "",
    t.logarithmicDepthBuffer ? "#define USE_LOGDEPTHBUF" : "",
    t.reverseDepthBuffer ? "#define USE_REVERSEDEPTHBUF" : "",
    "uniform mat4 modelMatrix;",
    "uniform mat4 modelViewMatrix;",
    "uniform mat4 projectionMatrix;",
    "uniform mat4 viewMatrix;",
    "uniform mat3 normalMatrix;",
    "uniform vec3 cameraPosition;",
    "uniform bool isOrthographic;",
    "#ifdef USE_INSTANCING",
    "	attribute mat4 instanceMatrix;",
    "#endif",
    "#ifdef USE_INSTANCING_COLOR",
    "	attribute vec3 instanceColor;",
    "#endif",
    "#ifdef USE_INSTANCING_MORPH",
    "	uniform sampler2D morphTexture;",
    "#endif",
    "attribute vec3 position;",
    "attribute vec3 normal;",
    "attribute vec2 uv;",
    "#ifdef USE_UV1",
    "	attribute vec2 uv1;",
    "#endif",
    "#ifdef USE_UV2",
    "	attribute vec2 uv2;",
    "#endif",
    "#ifdef USE_UV3",
    "	attribute vec2 uv3;",
    "#endif",
    "#ifdef USE_TANGENT",
    "	attribute vec4 tangent;",
    "#endif",
    "#if defined( USE_COLOR_ALPHA )",
    "	attribute vec4 color;",
    "#elif defined( USE_COLOR )",
    "	attribute vec3 color;",
    "#endif",
    "#ifdef USE_SKINNING",
    "	attribute vec4 skinIndex;",
    "	attribute vec4 skinWeight;",
    "#endif",
    `
`
  ].filter(_o).join(`
`), f = [
    xl(t),
    "#define SHADER_TYPE " + t.shaderType,
    "#define SHADER_NAME " + t.shaderName,
    _,
    t.useFog && t.fog ? "#define USE_FOG" : "",
    t.useFog && t.fogExp2 ? "#define FOG_EXP2" : "",
    t.alphaToCoverage ? "#define ALPHA_TO_COVERAGE" : "",
    t.map ? "#define USE_MAP" : "",
    t.matcap ? "#define USE_MATCAP" : "",
    t.envMap ? "#define USE_ENVMAP" : "",
    t.envMap ? "#define " + c : "",
    t.envMap ? "#define " + h : "",
    t.envMap ? "#define " + d : "",
    u ? "#define CUBEUV_TEXEL_WIDTH " + u.texelWidth : "",
    u ? "#define CUBEUV_TEXEL_HEIGHT " + u.texelHeight : "",
    u ? "#define CUBEUV_MAX_MIP " + u.maxMip + ".0" : "",
    t.lightMap ? "#define USE_LIGHTMAP" : "",
    t.aoMap ? "#define USE_AOMAP" : "",
    t.bumpMap ? "#define USE_BUMPMAP" : "",
    t.normalMap ? "#define USE_NORMALMAP" : "",
    t.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "",
    t.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "",
    t.emissiveMap ? "#define USE_EMISSIVEMAP" : "",
    t.anisotropy ? "#define USE_ANISOTROPY" : "",
    t.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "",
    t.clearcoat ? "#define USE_CLEARCOAT" : "",
    t.clearcoatMap ? "#define USE_CLEARCOATMAP" : "",
    t.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "",
    t.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "",
    t.dispersion ? "#define USE_DISPERSION" : "",
    t.iridescence ? "#define USE_IRIDESCENCE" : "",
    t.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "",
    t.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "",
    t.specularMap ? "#define USE_SPECULARMAP" : "",
    t.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "",
    t.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "",
    t.roughnessMap ? "#define USE_ROUGHNESSMAP" : "",
    t.metalnessMap ? "#define USE_METALNESSMAP" : "",
    t.alphaMap ? "#define USE_ALPHAMAP" : "",
    t.alphaTest ? "#define USE_ALPHATEST" : "",
    t.alphaHash ? "#define USE_ALPHAHASH" : "",
    t.sheen ? "#define USE_SHEEN" : "",
    t.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "",
    t.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "",
    t.transmission ? "#define USE_TRANSMISSION" : "",
    t.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "",
    t.thicknessMap ? "#define USE_THICKNESSMAP" : "",
    t.vertexTangents && t.flatShading === !1 ? "#define USE_TANGENT" : "",
    t.vertexColors || t.instancingColor || t.batchingColor ? "#define USE_COLOR" : "",
    t.vertexAlphas ? "#define USE_COLOR_ALPHA" : "",
    t.vertexUv1s ? "#define USE_UV1" : "",
    t.vertexUv2s ? "#define USE_UV2" : "",
    t.vertexUv3s ? "#define USE_UV3" : "",
    t.pointsUvs ? "#define USE_POINTS_UV" : "",
    t.gradientMap ? "#define USE_GRADIENTMAP" : "",
    t.flatShading ? "#define FLAT_SHADED" : "",
    t.doubleSided ? "#define DOUBLE_SIDED" : "",
    t.flipSided ? "#define FLIP_SIDED" : "",
    t.shadowMapEnabled ? "#define USE_SHADOWMAP" : "",
    t.shadowMapEnabled ? "#define " + l : "",
    t.premultipliedAlpha ? "#define PREMULTIPLIED_ALPHA" : "",
    t.numLightProbes > 0 ? "#define USE_LIGHT_PROBES" : "",
    t.decodeVideoTexture ? "#define DECODE_VIDEO_TEXTURE" : "",
    t.decodeVideoTextureEmissive ? "#define DECODE_VIDEO_TEXTURE_EMISSIVE" : "",
    t.logarithmicDepthBuffer ? "#define USE_LOGDEPTHBUF" : "",
    t.reverseDepthBuffer ? "#define USE_REVERSEDEPTHBUF" : "",
    "uniform mat4 viewMatrix;",
    "uniform vec3 cameraPosition;",
    "uniform bool isOrthographic;",
    t.toneMapping !== Bn ? "#define TONE_MAPPING" : "",
    t.toneMapping !== Bn ? Qe.tonemapping_pars_fragment : "",
    // this code is required here because it is used by the toneMapping() function defined below
    t.toneMapping !== Bn ? Mp("toneMapping", t.toneMapping) : "",
    t.dithering ? "#define DITHERING" : "",
    t.opaque ? "#define OPAQUE" : "",
    Qe.colorspace_pars_fragment,
    // this code is required here because it is used by the various encoding/decoding function defined below
    yp("linearToOutputTexel", t.outputColorSpace),
    Sp(),
    t.useDepthPacking ? "#define DEPTH_PACKING " + t.depthPacking : "",
    `
`
  ].filter(_o).join(`
`)), r = Yr(r), r = ml(r, t), r = gl(r, t), a = Yr(a), a = ml(a, t), a = gl(a, t), r = _l(r), a = _l(a), t.isRawShaderMaterial !== !0 && (y = `#version 300 es
`, p = [
    m,
    "#define attribute in",
    "#define varying out",
    "#define texture2D texture"
  ].join(`
`) + `
` + p, f = [
    "#define varying in",
    t.glslVersion === Da ? "" : "layout(location = 0) out highp vec4 pc_fragColor;",
    t.glslVersion === Da ? "" : "#define gl_FragColor pc_fragColor",
    "#define gl_FragDepthEXT gl_FragDepth",
    "#define texture2D texture",
    "#define textureCube texture",
    "#define texture2DProj textureProj",
    "#define texture2DLodEXT textureLod",
    "#define texture2DProjLodEXT textureProjLod",
    "#define textureCubeLodEXT textureLod",
    "#define texture2DGradEXT textureGrad",
    "#define texture2DProjGradEXT textureProjGrad",
    "#define textureCubeGradEXT textureGrad"
  ].join(`
`) + `
` + f);
  const v = y + p + r, b = y + f + a, A = ul(o, o.VERTEX_SHADER, v), E = ul(o, o.FRAGMENT_SHADER, b);
  o.attachShader(g, A), o.attachShader(g, E), t.index0AttributeName !== void 0 ? o.bindAttribLocation(g, 0, t.index0AttributeName) : t.morphTargets === !0 && o.bindAttribLocation(g, 0, "position"), o.linkProgram(g);
  function T(D) {
    if (i.debug.checkShaderErrors) {
      const W = o.getProgramInfoLog(g).trim(), k = o.getShaderInfoLog(A).trim(), q = o.getShaderInfoLog(E).trim();
      let ne = !0, O = !0;
      if (o.getProgramParameter(g, o.LINK_STATUS) === !1)
        if (ne = !1, typeof i.debug.onShaderError == "function")
          i.debug.onShaderError(o, g, A, E);
        else {
          const $ = pl(o, A, "vertex"), F = pl(o, E, "fragment");
          console.error(
            "THREE.WebGLProgram: Shader Error " + o.getError() + " - VALIDATE_STATUS " + o.getProgramParameter(g, o.VALIDATE_STATUS) + `

Material Name: ` + D.name + `
Material Type: ` + D.type + `

Program Info Log: ` + W + `
` + $ + `
` + F
          );
        }
      else W !== "" ? console.warn("THREE.WebGLProgram: Program Info Log:", W) : (k === "" || q === "") && (O = !1);
      O && (D.diagnostics = {
        runnable: ne,
        programLog: W,
        vertexShader: {
          log: k,
          prefix: p
        },
        fragmentShader: {
          log: q,
          prefix: f
        }
      });
    }
    o.deleteShader(A), o.deleteShader(E), C = new os(o, g), S = Tp(o, g);
  }
  let C;
  this.getUniforms = function() {
    return C === void 0 && T(this), C;
  };
  let S;
  this.getAttributes = function() {
    return S === void 0 && T(this), S;
  };
  let M = t.rendererExtensionParallelShaderCompile === !1;
  return this.isReady = function() {
    return M === !1 && (M = o.getProgramParameter(g, _p)), M;
  }, this.destroy = function() {
    n.releaseStatesOfProgram(this), o.deleteProgram(g), this.program = void 0;
  }, this.type = t.shaderType, this.name = t.shaderName, this.id = xp++, this.cacheKey = e, this.usedTimes = 1, this.program = g, this.vertexShader = A, this.fragmentShader = E, this;
}
let Fp = 0;
class zp {
  constructor() {
    this.shaderCache = /* @__PURE__ */ new Map(), this.materialCache = /* @__PURE__ */ new Map();
  }
  update(e) {
    const t = e.vertexShader, n = e.fragmentShader, o = this._getShaderStage(t), s = this._getShaderStage(n), r = this._getShaderCacheForMaterial(e);
    return r.has(o) === !1 && (r.add(o), o.usedTimes++), r.has(s) === !1 && (r.add(s), s.usedTimes++), this;
  }
  remove(e) {
    const t = this.materialCache.get(e);
    for (const n of t)
      n.usedTimes--, n.usedTimes === 0 && this.shaderCache.delete(n.code);
    return this.materialCache.delete(e), this;
  }
  getVertexShaderID(e) {
    return this._getShaderStage(e.vertexShader).id;
  }
  getFragmentShaderID(e) {
    return this._getShaderStage(e.fragmentShader).id;
  }
  dispose() {
    this.shaderCache.clear(), this.materialCache.clear();
  }
  _getShaderCacheForMaterial(e) {
    const t = this.materialCache;
    let n = t.get(e);
    return n === void 0 && (n = /* @__PURE__ */ new Set(), t.set(e, n)), n;
  }
  _getShaderStage(e) {
    const t = this.shaderCache;
    let n = t.get(e);
    return n === void 0 && (n = new Hp(e), t.set(e, n)), n;
  }
}
class Hp {
  constructor(e) {
    this.id = Fp++, this.code = e, this.usedTimes = 0;
  }
}
function Vp(i, e, t, n, o, s, r) {
  const a = new Ac(), l = new zp(), c = /* @__PURE__ */ new Set(), h = [], d = o.logarithmicDepthBuffer, u = o.vertexTextures;
  let m = o.precision;
  const _ = {
    MeshDepthMaterial: "depth",
    MeshDistanceMaterial: "distanceRGBA",
    MeshNormalMaterial: "normal",
    MeshBasicMaterial: "basic",
    MeshLambertMaterial: "lambert",
    MeshPhongMaterial: "phong",
    MeshToonMaterial: "toon",
    MeshStandardMaterial: "physical",
    MeshPhysicalMaterial: "physical",
    MeshMatcapMaterial: "matcap",
    LineBasicMaterial: "basic",
    LineDashedMaterial: "dashed",
    PointsMaterial: "points",
    ShadowMaterial: "shadow",
    SpriteMaterial: "sprite"
  };
  function g(S) {
    return c.add(S), S === 0 ? "uv" : `uv${S}`;
  }
  function p(S, M, D, W, k) {
    const q = W.fog, ne = k.geometry, O = S.isMeshStandardMaterial ? W.environment : null, $ = (S.isMeshStandardMaterial ? t : e).get(S.envMap || O), F = $ && $.mapping === fs ? $.image.height : null, ie = _[S.type];
    S.precision !== null && (m = o.getMaxPrecision(S.precision), m !== S.precision && console.warn("THREE.WebGLProgram.getParameters:", S.precision, "not supported, using", m, "instead."));
    const pe = ne.morphAttributes.position || ne.morphAttributes.normal || ne.morphAttributes.color, ee = pe !== void 0 ? pe.length : 0;
    let ue = 0;
    ne.morphAttributes.position !== void 0 && (ue = 1), ne.morphAttributes.normal !== void 0 && (ue = 2), ne.morphAttributes.color !== void 0 && (ue = 3);
    let _e, G, N, Y;
    if (ie) {
      const qe = un[ie];
      _e = qe.vertexShader, G = qe.fragmentShader;
    } else
      _e = S.vertexShader, G = S.fragmentShader, l.update(S), N = l.getVertexShaderID(S), Y = l.getFragmentShaderID(S);
    const Z = i.getRenderTarget(), de = i.state.buffers.depth.getReversed(), we = k.isInstancedMesh === !0, Me = k.isBatchedMesh === !0, Se = !!S.map, Te = !!S.matcap, Je = !!$, U = !!S.aoMap, gt = !!S.lightMap, je = !!S.bumpMap, Ne = !!S.normalMap, le = !!S.displacementMap, tt = !!S.emissiveMap, De = !!S.metalnessMap, P = !!S.roughnessMap, w = S.anisotropy > 0, j = S.clearcoat > 0, ce = S.dispersion > 0, fe = S.iridescence > 0, ae = S.sheen > 0, Ie = S.transmission > 0, ye = w && !!S.anisotropyMap, Re = j && !!S.clearcoatMap, it = j && !!S.clearcoatNormalMap, me = j && !!S.clearcoatRoughnessMap, Pe = fe && !!S.iridescenceMap, Xe = fe && !!S.iridescenceThicknessMap, $e = ae && !!S.sheenColorMap, Ce = ae && !!S.sheenRoughnessMap, B = !!S.specularMap, he = !!S.specularColorMap, We = !!S.specularIntensityMap, I = Ie && !!S.transmissionMap, re = Ie && !!S.thicknessMap, X = !!S.gradientMap, te = !!S.alphaMap, xe = S.alphaTest > 0, ge = !!S.alphaHash, Ue = !!S.extensions;
    let et = Bn;
    S.toneMapped && (Z === null || Z.isXRRenderTarget === !0) && (et = i.toneMapping);
    const ct = {
      shaderID: ie,
      shaderType: S.type,
      shaderName: S.name,
      vertexShader: _e,
      fragmentShader: G,
      defines: S.defines,
      customVertexShaderID: N,
      customFragmentShaderID: Y,
      isRawShaderMaterial: S.isRawShaderMaterial === !0,
      glslVersion: S.glslVersion,
      precision: m,
      batching: Me,
      batchingColor: Me && k._colorsTexture !== null,
      instancing: we,
      instancingColor: we && k.instanceColor !== null,
      instancingMorph: we && k.morphTexture !== null,
      supportsVertexTextures: u,
      outputColorSpace: Z === null ? i.outputColorSpace : Z.isXRRenderTarget === !0 ? Z.texture.colorSpace : to,
      alphaToCoverage: !!S.alphaToCoverage,
      map: Se,
      matcap: Te,
      envMap: Je,
      envMapMode: Je && $.mapping,
      envMapCubeUVHeight: F,
      aoMap: U,
      lightMap: gt,
      bumpMap: je,
      normalMap: Ne,
      displacementMap: u && le,
      emissiveMap: tt,
      normalMapObjectSpace: Ne && S.normalMapType === j0,
      normalMapTangentSpace: Ne && S.normalMapType === yc,
      metalnessMap: De,
      roughnessMap: P,
      anisotropy: w,
      anisotropyMap: ye,
      clearcoat: j,
      clearcoatMap: Re,
      clearcoatNormalMap: it,
      clearcoatRoughnessMap: me,
      dispersion: ce,
      iridescence: fe,
      iridescenceMap: Pe,
      iridescenceThicknessMap: Xe,
      sheen: ae,
      sheenColorMap: $e,
      sheenRoughnessMap: Ce,
      specularMap: B,
      specularColorMap: he,
      specularIntensityMap: We,
      transmission: Ie,
      transmissionMap: I,
      thicknessMap: re,
      gradientMap: X,
      opaque: S.transparent === !1 && S.blending === Xi && S.alphaToCoverage === !1,
      alphaMap: te,
      alphaTest: xe,
      alphaHash: ge,
      combine: S.combine,
      //
      mapUv: Se && g(S.map.channel),
      aoMapUv: U && g(S.aoMap.channel),
      lightMapUv: gt && g(S.lightMap.channel),
      bumpMapUv: je && g(S.bumpMap.channel),
      normalMapUv: Ne && g(S.normalMap.channel),
      displacementMapUv: le && g(S.displacementMap.channel),
      emissiveMapUv: tt && g(S.emissiveMap.channel),
      metalnessMapUv: De && g(S.metalnessMap.channel),
      roughnessMapUv: P && g(S.roughnessMap.channel),
      anisotropyMapUv: ye && g(S.anisotropyMap.channel),
      clearcoatMapUv: Re && g(S.clearcoatMap.channel),
      clearcoatNormalMapUv: it && g(S.clearcoatNormalMap.channel),
      clearcoatRoughnessMapUv: me && g(S.clearcoatRoughnessMap.channel),
      iridescenceMapUv: Pe && g(S.iridescenceMap.channel),
      iridescenceThicknessMapUv: Xe && g(S.iridescenceThicknessMap.channel),
      sheenColorMapUv: $e && g(S.sheenColorMap.channel),
      sheenRoughnessMapUv: Ce && g(S.sheenRoughnessMap.channel),
      specularMapUv: B && g(S.specularMap.channel),
      specularColorMapUv: he && g(S.specularColorMap.channel),
      specularIntensityMapUv: We && g(S.specularIntensityMap.channel),
      transmissionMapUv: I && g(S.transmissionMap.channel),
      thicknessMapUv: re && g(S.thicknessMap.channel),
      alphaMapUv: te && g(S.alphaMap.channel),
      //
      vertexTangents: !!ne.attributes.tangent && (Ne || w),
      vertexColors: S.vertexColors,
      vertexAlphas: S.vertexColors === !0 && !!ne.attributes.color && ne.attributes.color.itemSize === 4,
      pointsUvs: k.isPoints === !0 && !!ne.attributes.uv && (Se || te),
      fog: !!q,
      useFog: S.fog === !0,
      fogExp2: !!q && q.isFogExp2,
      flatShading: S.flatShading === !0,
      sizeAttenuation: S.sizeAttenuation === !0,
      logarithmicDepthBuffer: d,
      reverseDepthBuffer: de,
      skinning: k.isSkinnedMesh === !0,
      morphTargets: ne.morphAttributes.position !== void 0,
      morphNormals: ne.morphAttributes.normal !== void 0,
      morphColors: ne.morphAttributes.color !== void 0,
      morphTargetsCount: ee,
      morphTextureStride: ue,
      numDirLights: M.directional.length,
      numPointLights: M.point.length,
      numSpotLights: M.spot.length,
      numSpotLightMaps: M.spotLightMap.length,
      numRectAreaLights: M.rectArea.length,
      numHemiLights: M.hemi.length,
      numDirLightShadows: M.directionalShadowMap.length,
      numPointLightShadows: M.pointShadowMap.length,
      numSpotLightShadows: M.spotShadowMap.length,
      numSpotLightShadowsWithMaps: M.numSpotLightShadowsWithMaps,
      numLightProbes: M.numLightProbes,
      numClippingPlanes: r.numPlanes,
      numClipIntersection: r.numIntersection,
      dithering: S.dithering,
      shadowMapEnabled: i.shadowMap.enabled && D.length > 0,
      shadowMapType: i.shadowMap.type,
      toneMapping: et,
      decodeVideoTexture: Se && S.map.isVideoTexture === !0 && st.getTransfer(S.map.colorSpace) === dt,
      decodeVideoTextureEmissive: tt && S.emissiveMap.isVideoTexture === !0 && st.getTransfer(S.emissiveMap.colorSpace) === dt,
      premultipliedAlpha: S.premultipliedAlpha,
      doubleSided: S.side === ln,
      flipSided: S.side === Ot,
      useDepthPacking: S.depthPacking >= 0,
      depthPacking: S.depthPacking || 0,
      index0AttributeName: S.index0AttributeName,
      extensionClipCullDistance: Ue && S.extensions.clipCullDistance === !0 && n.has("WEBGL_clip_cull_distance"),
      extensionMultiDraw: (Ue && S.extensions.multiDraw === !0 || Me) && n.has("WEBGL_multi_draw"),
      rendererExtensionParallelShaderCompile: n.has("KHR_parallel_shader_compile"),
      customProgramCacheKey: S.customProgramCacheKey()
    };
    return ct.vertexUv1s = c.has(1), ct.vertexUv2s = c.has(2), ct.vertexUv3s = c.has(3), c.clear(), ct;
  }
  function f(S) {
    const M = [];
    if (S.shaderID ? M.push(S.shaderID) : (M.push(S.customVertexShaderID), M.push(S.customFragmentShaderID)), S.defines !== void 0)
      for (const D in S.defines)
        M.push(D), M.push(S.defines[D]);
    return S.isRawShaderMaterial === !1 && (y(M, S), v(M, S), M.push(i.outputColorSpace)), M.push(S.customProgramCacheKey), M.join();
  }
  function y(S, M) {
    S.push(M.precision), S.push(M.outputColorSpace), S.push(M.envMapMode), S.push(M.envMapCubeUVHeight), S.push(M.mapUv), S.push(M.alphaMapUv), S.push(M.lightMapUv), S.push(M.aoMapUv), S.push(M.bumpMapUv), S.push(M.normalMapUv), S.push(M.displacementMapUv), S.push(M.emissiveMapUv), S.push(M.metalnessMapUv), S.push(M.roughnessMapUv), S.push(M.anisotropyMapUv), S.push(M.clearcoatMapUv), S.push(M.clearcoatNormalMapUv), S.push(M.clearcoatRoughnessMapUv), S.push(M.iridescenceMapUv), S.push(M.iridescenceThicknessMapUv), S.push(M.sheenColorMapUv), S.push(M.sheenRoughnessMapUv), S.push(M.specularMapUv), S.push(M.specularColorMapUv), S.push(M.specularIntensityMapUv), S.push(M.transmissionMapUv), S.push(M.thicknessMapUv), S.push(M.combine), S.push(M.fogExp2), S.push(M.sizeAttenuation), S.push(M.morphTargetsCount), S.push(M.morphAttributeCount), S.push(M.numDirLights), S.push(M.numPointLights), S.push(M.numSpotLights), S.push(M.numSpotLightMaps), S.push(M.numHemiLights), S.push(M.numRectAreaLights), S.push(M.numDirLightShadows), S.push(M.numPointLightShadows), S.push(M.numSpotLightShadows), S.push(M.numSpotLightShadowsWithMaps), S.push(M.numLightProbes), S.push(M.shadowMapType), S.push(M.toneMapping), S.push(M.numClippingPlanes), S.push(M.numClipIntersection), S.push(M.depthPacking);
  }
  function v(S, M) {
    a.disableAll(), M.supportsVertexTextures && a.enable(0), M.instancing && a.enable(1), M.instancingColor && a.enable(2), M.instancingMorph && a.enable(3), M.matcap && a.enable(4), M.envMap && a.enable(5), M.normalMapObjectSpace && a.enable(6), M.normalMapTangentSpace && a.enable(7), M.clearcoat && a.enable(8), M.iridescence && a.enable(9), M.alphaTest && a.enable(10), M.vertexColors && a.enable(11), M.vertexAlphas && a.enable(12), M.vertexUv1s && a.enable(13), M.vertexUv2s && a.enable(14), M.vertexUv3s && a.enable(15), M.vertexTangents && a.enable(16), M.anisotropy && a.enable(17), M.alphaHash && a.enable(18), M.batching && a.enable(19), M.dispersion && a.enable(20), M.batchingColor && a.enable(21), S.push(a.mask), a.disableAll(), M.fog && a.enable(0), M.useFog && a.enable(1), M.flatShading && a.enable(2), M.logarithmicDepthBuffer && a.enable(3), M.reverseDepthBuffer && a.enable(4), M.skinning && a.enable(5), M.morphTargets && a.enable(6), M.morphNormals && a.enable(7), M.morphColors && a.enable(8), M.premultipliedAlpha && a.enable(9), M.shadowMapEnabled && a.enable(10), M.doubleSided && a.enable(11), M.flipSided && a.enable(12), M.useDepthPacking && a.enable(13), M.dithering && a.enable(14), M.transmission && a.enable(15), M.sheen && a.enable(16), M.opaque && a.enable(17), M.pointsUvs && a.enable(18), M.decodeVideoTexture && a.enable(19), M.decodeVideoTextureEmissive && a.enable(20), M.alphaToCoverage && a.enable(21), S.push(a.mask);
  }
  function b(S) {
    const M = _[S.type];
    let D;
    if (M) {
      const W = un[M];
      D = Sh.clone(W.uniforms);
    } else
      D = S.uniforms;
    return D;
  }
  function A(S, M) {
    let D;
    for (let W = 0, k = h.length; W < k; W++) {
      const q = h[W];
      if (q.cacheKey === M) {
        D = q, ++D.usedTimes;
        break;
      }
    }
    return D === void 0 && (D = new kp(i, M, S, s), h.push(D)), D;
  }
  function E(S) {
    if (--S.usedTimes === 0) {
      const M = h.indexOf(S);
      h[M] = h[h.length - 1], h.pop(), S.destroy();
    }
  }
  function T(S) {
    l.remove(S);
  }
  function C() {
    l.dispose();
  }
  return {
    getParameters: p,
    getProgramCacheKey: f,
    getUniforms: b,
    acquireProgram: A,
    releaseProgram: E,
    releaseShaderCache: T,
    // Exposed for resource monitoring & error feedback via renderer.info:
    programs: h,
    dispose: C
  };
}
function Gp() {
  let i = /* @__PURE__ */ new WeakMap();
  function e(r) {
    return i.has(r);
  }
  function t(r) {
    let a = i.get(r);
    return a === void 0 && (a = {}, i.set(r, a)), a;
  }
  function n(r) {
    i.delete(r);
  }
  function o(r, a, l) {
    i.get(r)[a] = l;
  }
  function s() {
    i = /* @__PURE__ */ new WeakMap();
  }
  return {
    has: e,
    get: t,
    remove: n,
    update: o,
    dispose: s
  };
}
function Wp(i, e) {
  return i.groupOrder !== e.groupOrder ? i.groupOrder - e.groupOrder : i.renderOrder !== e.renderOrder ? i.renderOrder - e.renderOrder : i.material.id !== e.material.id ? i.material.id - e.material.id : i.z !== e.z ? i.z - e.z : i.id - e.id;
}
function bl(i, e) {
  return i.groupOrder !== e.groupOrder ? i.groupOrder - e.groupOrder : i.renderOrder !== e.renderOrder ? i.renderOrder - e.renderOrder : i.z !== e.z ? e.z - i.z : i.id - e.id;
}
function vl() {
  const i = [];
  let e = 0;
  const t = [], n = [], o = [];
  function s() {
    e = 0, t.length = 0, n.length = 0, o.length = 0;
  }
  function r(d, u, m, _, g, p) {
    let f = i[e];
    return f === void 0 ? (f = {
      id: d.id,
      object: d,
      geometry: u,
      material: m,
      groupOrder: _,
      renderOrder: d.renderOrder,
      z: g,
      group: p
    }, i[e] = f) : (f.id = d.id, f.object = d, f.geometry = u, f.material = m, f.groupOrder = _, f.renderOrder = d.renderOrder, f.z = g, f.group = p), e++, f;
  }
  function a(d, u, m, _, g, p) {
    const f = r(d, u, m, _, g, p);
    m.transmission > 0 ? n.push(f) : m.transparent === !0 ? o.push(f) : t.push(f);
  }
  function l(d, u, m, _, g, p) {
    const f = r(d, u, m, _, g, p);
    m.transmission > 0 ? n.unshift(f) : m.transparent === !0 ? o.unshift(f) : t.unshift(f);
  }
  function c(d, u) {
    t.length > 1 && t.sort(d || Wp), n.length > 1 && n.sort(u || bl), o.length > 1 && o.sort(u || bl);
  }
  function h() {
    for (let d = e, u = i.length; d < u; d++) {
      const m = i[d];
      if (m.id === null) break;
      m.id = null, m.object = null, m.geometry = null, m.material = null, m.group = null;
    }
  }
  return {
    opaque: t,
    transmissive: n,
    transparent: o,
    init: s,
    push: a,
    unshift: l,
    finish: h,
    sort: c
  };
}
function Xp() {
  let i = /* @__PURE__ */ new WeakMap();
  function e(n, o) {
    const s = i.get(n);
    let r;
    return s === void 0 ? (r = new vl(), i.set(n, [r])) : o >= s.length ? (r = new vl(), s.push(r)) : r = s[o], r;
  }
  function t() {
    i = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: e,
    dispose: t
  };
}
function qp() {
  const i = {};
  return {
    get: function(e) {
      if (i[e.id] !== void 0)
        return i[e.id];
      let t;
      switch (e.type) {
        case "DirectionalLight":
          t = {
            direction: new V(),
            color: new ot()
          };
          break;
        case "SpotLight":
          t = {
            position: new V(),
            direction: new V(),
            color: new ot(),
            distance: 0,
            coneCos: 0,
            penumbraCos: 0,
            decay: 0
          };
          break;
        case "PointLight":
          t = {
            position: new V(),
            color: new ot(),
            distance: 0,
            decay: 0
          };
          break;
        case "HemisphereLight":
          t = {
            direction: new V(),
            skyColor: new ot(),
            groundColor: new ot()
          };
          break;
        case "RectAreaLight":
          t = {
            color: new ot(),
            position: new V(),
            halfWidth: new V(),
            halfHeight: new V()
          };
          break;
      }
      return i[e.id] = t, t;
    }
  };
}
function $p() {
  const i = {};
  return {
    get: function(e) {
      if (i[e.id] !== void 0)
        return i[e.id];
      let t;
      switch (e.type) {
        case "DirectionalLight":
          t = {
            shadowIntensity: 1,
            shadowBias: 0,
            shadowNormalBias: 0,
            shadowRadius: 1,
            shadowMapSize: new Ye()
          };
          break;
        case "SpotLight":
          t = {
            shadowIntensity: 1,
            shadowBias: 0,
            shadowNormalBias: 0,
            shadowRadius: 1,
            shadowMapSize: new Ye()
          };
          break;
        case "PointLight":
          t = {
            shadowIntensity: 1,
            shadowBias: 0,
            shadowNormalBias: 0,
            shadowRadius: 1,
            shadowMapSize: new Ye(),
            shadowCameraNear: 1,
            shadowCameraFar: 1e3
          };
          break;
      }
      return i[e.id] = t, t;
    }
  };
}
let jp = 0;
function Bp(i, e) {
  return (e.castShadow ? 2 : 0) - (i.castShadow ? 2 : 0) + (e.map ? 1 : 0) - (i.map ? 1 : 0);
}
function Yp(i) {
  const e = new qp(), t = $p(), n = {
    version: 0,
    hash: {
      directionalLength: -1,
      pointLength: -1,
      spotLength: -1,
      rectAreaLength: -1,
      hemiLength: -1,
      numDirectionalShadows: -1,
      numPointShadows: -1,
      numSpotShadows: -1,
      numSpotMaps: -1,
      numLightProbes: -1
    },
    ambient: [0, 0, 0],
    probe: [],
    directional: [],
    directionalShadow: [],
    directionalShadowMap: [],
    directionalShadowMatrix: [],
    spot: [],
    spotLightMap: [],
    spotShadow: [],
    spotShadowMap: [],
    spotLightMatrix: [],
    rectArea: [],
    rectAreaLTC1: null,
    rectAreaLTC2: null,
    point: [],
    pointShadow: [],
    pointShadowMap: [],
    pointShadowMatrix: [],
    hemi: [],
    numSpotLightShadowsWithMaps: 0,
    numLightProbes: 0
  };
  for (let c = 0; c < 9; c++) n.probe.push(new V());
  const o = new V(), s = new Mt(), r = new Mt();
  function a(c) {
    let h = 0, d = 0, u = 0;
    for (let S = 0; S < 9; S++) n.probe[S].set(0, 0, 0);
    let m = 0, _ = 0, g = 0, p = 0, f = 0, y = 0, v = 0, b = 0, A = 0, E = 0, T = 0;
    c.sort(Bp);
    for (let S = 0, M = c.length; S < M; S++) {
      const D = c[S], W = D.color, k = D.intensity, q = D.distance, ne = D.shadow && D.shadow.map ? D.shadow.map.texture : null;
      if (D.isAmbientLight)
        h += W.r * k, d += W.g * k, u += W.b * k;
      else if (D.isLightProbe) {
        for (let O = 0; O < 9; O++)
          n.probe[O].addScaledVector(D.sh.coefficients[O], k);
        T++;
      } else if (D.isDirectionalLight) {
        const O = e.get(D);
        if (O.color.copy(D.color).multiplyScalar(D.intensity), D.castShadow) {
          const $ = D.shadow, F = t.get(D);
          F.shadowIntensity = $.intensity, F.shadowBias = $.bias, F.shadowNormalBias = $.normalBias, F.shadowRadius = $.radius, F.shadowMapSize = $.mapSize, n.directionalShadow[m] = F, n.directionalShadowMap[m] = ne, n.directionalShadowMatrix[m] = D.shadow.matrix, y++;
        }
        n.directional[m] = O, m++;
      } else if (D.isSpotLight) {
        const O = e.get(D);
        O.position.setFromMatrixPosition(D.matrixWorld), O.color.copy(W).multiplyScalar(k), O.distance = q, O.coneCos = Math.cos(D.angle), O.penumbraCos = Math.cos(D.angle * (1 - D.penumbra)), O.decay = D.decay, n.spot[g] = O;
        const $ = D.shadow;
        if (D.map && (n.spotLightMap[A] = D.map, A++, $.updateMatrices(D), D.castShadow && E++), n.spotLightMatrix[g] = $.matrix, D.castShadow) {
          const F = t.get(D);
          F.shadowIntensity = $.intensity, F.shadowBias = $.bias, F.shadowNormalBias = $.normalBias, F.shadowRadius = $.radius, F.shadowMapSize = $.mapSize, n.spotShadow[g] = F, n.spotShadowMap[g] = ne, b++;
        }
        g++;
      } else if (D.isRectAreaLight) {
        const O = e.get(D);
        O.color.copy(W).multiplyScalar(k), O.halfWidth.set(D.width * 0.5, 0, 0), O.halfHeight.set(0, D.height * 0.5, 0), n.rectArea[p] = O, p++;
      } else if (D.isPointLight) {
        const O = e.get(D);
        if (O.color.copy(D.color).multiplyScalar(D.intensity), O.distance = D.distance, O.decay = D.decay, D.castShadow) {
          const $ = D.shadow, F = t.get(D);
          F.shadowIntensity = $.intensity, F.shadowBias = $.bias, F.shadowNormalBias = $.normalBias, F.shadowRadius = $.radius, F.shadowMapSize = $.mapSize, F.shadowCameraNear = $.camera.near, F.shadowCameraFar = $.camera.far, n.pointShadow[_] = F, n.pointShadowMap[_] = ne, n.pointShadowMatrix[_] = D.shadow.matrix, v++;
        }
        n.point[_] = O, _++;
      } else if (D.isHemisphereLight) {
        const O = e.get(D);
        O.skyColor.copy(D.color).multiplyScalar(k), O.groundColor.copy(D.groundColor).multiplyScalar(k), n.hemi[f] = O, f++;
      }
    }
    p > 0 && (i.has("OES_texture_float_linear") === !0 ? (n.rectAreaLTC1 = Ee.LTC_FLOAT_1, n.rectAreaLTC2 = Ee.LTC_FLOAT_2) : (n.rectAreaLTC1 = Ee.LTC_HALF_1, n.rectAreaLTC2 = Ee.LTC_HALF_2)), n.ambient[0] = h, n.ambient[1] = d, n.ambient[2] = u;
    const C = n.hash;
    (C.directionalLength !== m || C.pointLength !== _ || C.spotLength !== g || C.rectAreaLength !== p || C.hemiLength !== f || C.numDirectionalShadows !== y || C.numPointShadows !== v || C.numSpotShadows !== b || C.numSpotMaps !== A || C.numLightProbes !== T) && (n.directional.length = m, n.spot.length = g, n.rectArea.length = p, n.point.length = _, n.hemi.length = f, n.directionalShadow.length = y, n.directionalShadowMap.length = y, n.pointShadow.length = v, n.pointShadowMap.length = v, n.spotShadow.length = b, n.spotShadowMap.length = b, n.directionalShadowMatrix.length = y, n.pointShadowMatrix.length = v, n.spotLightMatrix.length = b + A - E, n.spotLightMap.length = A, n.numSpotLightShadowsWithMaps = E, n.numLightProbes = T, C.directionalLength = m, C.pointLength = _, C.spotLength = g, C.rectAreaLength = p, C.hemiLength = f, C.numDirectionalShadows = y, C.numPointShadows = v, C.numSpotShadows = b, C.numSpotMaps = A, C.numLightProbes = T, n.version = jp++);
  }
  function l(c, h) {
    let d = 0, u = 0, m = 0, _ = 0, g = 0;
    const p = h.matrixWorldInverse;
    for (let f = 0, y = c.length; f < y; f++) {
      const v = c[f];
      if (v.isDirectionalLight) {
        const b = n.directional[d];
        b.direction.setFromMatrixPosition(v.matrixWorld), o.setFromMatrixPosition(v.target.matrixWorld), b.direction.sub(o), b.direction.transformDirection(p), d++;
      } else if (v.isSpotLight) {
        const b = n.spot[m];
        b.position.setFromMatrixPosition(v.matrixWorld), b.position.applyMatrix4(p), b.direction.setFromMatrixPosition(v.matrixWorld), o.setFromMatrixPosition(v.target.matrixWorld), b.direction.sub(o), b.direction.transformDirection(p), m++;
      } else if (v.isRectAreaLight) {
        const b = n.rectArea[_];
        b.position.setFromMatrixPosition(v.matrixWorld), b.position.applyMatrix4(p), r.identity(), s.copy(v.matrixWorld), s.premultiply(p), r.extractRotation(s), b.halfWidth.set(v.width * 0.5, 0, 0), b.halfHeight.set(0, v.height * 0.5, 0), b.halfWidth.applyMatrix4(r), b.halfHeight.applyMatrix4(r), _++;
      } else if (v.isPointLight) {
        const b = n.point[u];
        b.position.setFromMatrixPosition(v.matrixWorld), b.position.applyMatrix4(p), u++;
      } else if (v.isHemisphereLight) {
        const b = n.hemi[g];
        b.direction.setFromMatrixPosition(v.matrixWorld), b.direction.transformDirection(p), g++;
      }
    }
  }
  return {
    setup: a,
    setupView: l,
    state: n
  };
}
function yl(i) {
  const e = new Yp(i), t = [], n = [];
  function o(h) {
    c.camera = h, t.length = 0, n.length = 0;
  }
  function s(h) {
    t.push(h);
  }
  function r(h) {
    n.push(h);
  }
  function a() {
    e.setup(t);
  }
  function l(h) {
    e.setupView(t, h);
  }
  const c = {
    lightsArray: t,
    shadowsArray: n,
    camera: null,
    lights: e,
    transmissionRenderTarget: {}
  };
  return {
    init: o,
    state: c,
    setupLights: a,
    setupLightsView: l,
    pushLight: s,
    pushShadow: r
  };
}
function Zp(i) {
  let e = /* @__PURE__ */ new WeakMap();
  function t(o, s = 0) {
    const r = e.get(o);
    let a;
    return r === void 0 ? (a = new yl(i), e.set(o, [a])) : s >= r.length ? (a = new yl(i), r.push(a)) : a = r[s], a;
  }
  function n() {
    e = /* @__PURE__ */ new WeakMap();
  }
  return {
    get: t,
    dispose: n
  };
}
class ss extends io {
  static get type() {
    return "MeshDepthMaterial";
  }
  constructor(e) {
    super(), this.isMeshDepthMaterial = !0, this.depthPacking = $0, this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.wireframe = !1, this.wireframeLinewidth = 1, this.setValues(e);
  }
  copy(e) {
    return super.copy(e), this.depthPacking = e.depthPacking, this.map = e.map, this.alphaMap = e.alphaMap, this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this;
  }
}
class Kp extends io {
  static get type() {
    return "MeshDistanceMaterial";
  }
  constructor(e) {
    super(), this.isMeshDistanceMaterial = !0, this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.setValues(e);
  }
  copy(e) {
    return super.copy(e), this.map = e.map, this.alphaMap = e.alphaMap, this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this;
  }
}
const Jp = `void main() {
	gl_Position = vec4( position, 1.0 );
}`, Qp = `uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;
function em(i, e, t) {
  let n = new ca();
  const o = new Ye(), s = new Ye(), r = new ft(), a = new ss({ depthPacking: ns }), l = new Kp(), c = {}, h = t.maxTextureSize, d = { [Pn]: Ot, [Ot]: Pn, [ln]: ln }, u = new Yn({
    defines: {
      VSM_SAMPLES: 8
    },
    uniforms: {
      shadow_pass: { value: null },
      resolution: { value: new Ye() },
      radius: { value: 4 }
    },
    vertexShader: Jp,
    fragmentShader: Qp
  }), m = u.clone();
  m.defines.HORIZONTAL_PASS = 1;
  const _ = new nn();
  _.setAttribute(
    "position",
    new pt(
      new Float32Array([-1, -1, 0.5, 3, -1, 0.5, -1, 3, 0.5]),
      3
    )
  );
  const g = new mt(_, u), p = this;
  this.enabled = !1, this.autoUpdate = !0, this.needsUpdate = !1, this.type = rc;
  let f = this.type;
  this.render = function(E, T, C) {
    if (p.enabled === !1 || p.autoUpdate === !1 && p.needsUpdate === !1 || E.length === 0) return;
    const S = i.getRenderTarget(), M = i.getActiveCubeFace(), D = i.getActiveMipmapLevel(), W = i.state;
    W.setBlending(jn), W.buffers.color.setClear(1, 1, 1, 1), W.buffers.depth.setTest(!0), W.setScissorTest(!1);
    const k = f !== En && this.type === En, q = f === En && this.type !== En;
    for (let ne = 0, O = E.length; ne < O; ne++) {
      const $ = E[ne], F = $.shadow;
      if (F === void 0) {
        console.warn("THREE.WebGLShadowMap:", $, "has no shadow.");
        continue;
      }
      if (F.autoUpdate === !1 && F.needsUpdate === !1) continue;
      o.copy(F.mapSize);
      const ie = F.getFrameExtents();
      if (o.multiply(ie), s.copy(F.mapSize), (o.x > h || o.y > h) && (o.x > h && (s.x = Math.floor(h / ie.x), o.x = s.x * ie.x, F.mapSize.x = s.x), o.y > h && (s.y = Math.floor(h / ie.y), o.y = s.y * ie.y, F.mapSize.y = s.y)), F.map === null || k === !0 || q === !0) {
        const ee = this.type !== En ? { minFilter: Kt, magFilter: Kt } : {};
        F.map !== null && F.map.dispose(), F.map = new ui(o.x, o.y, ee), F.map.texture.name = $.name + ".shadowMap", F.camera.updateProjectionMatrix();
      }
      i.setRenderTarget(F.map), i.clear();
      const pe = F.getViewportCount();
      for (let ee = 0; ee < pe; ee++) {
        const ue = F.getViewport(ee);
        r.set(
          s.x * ue.x,
          s.y * ue.y,
          s.x * ue.z,
          s.y * ue.w
        ), W.viewport(r), F.updateMatrices($, ee), n = F.getFrustum(), b(T, C, F.camera, $, this.type);
      }
      F.isPointLightShadow !== !0 && this.type === En && y(F, C), F.needsUpdate = !1;
    }
    f = this.type, p.needsUpdate = !1, i.setRenderTarget(S, M, D);
  };
  function y(E, T) {
    const C = e.update(g);
    u.defines.VSM_SAMPLES !== E.blurSamples && (u.defines.VSM_SAMPLES = E.blurSamples, m.defines.VSM_SAMPLES = E.blurSamples, u.needsUpdate = !0, m.needsUpdate = !0), E.mapPass === null && (E.mapPass = new ui(o.x, o.y)), u.uniforms.shadow_pass.value = E.map.texture, u.uniforms.resolution.value = E.mapSize, u.uniforms.radius.value = E.radius, i.setRenderTarget(E.mapPass), i.clear(), i.renderBufferDirect(T, null, C, u, g, null), m.uniforms.shadow_pass.value = E.mapPass.texture, m.uniforms.resolution.value = E.mapSize, m.uniforms.radius.value = E.radius, i.setRenderTarget(E.map), i.clear(), i.renderBufferDirect(T, null, C, m, g, null);
  }
  function v(E, T, C, S) {
    let M = null;
    const D = C.isPointLight === !0 ? E.customDistanceMaterial : E.customDepthMaterial;
    if (D !== void 0)
      M = D;
    else if (M = C.isPointLight === !0 ? l : a, i.localClippingEnabled && T.clipShadows === !0 && Array.isArray(T.clippingPlanes) && T.clippingPlanes.length !== 0 || T.displacementMap && T.displacementScale !== 0 || T.alphaMap && T.alphaTest > 0 || T.map && T.alphaTest > 0) {
      const W = M.uuid, k = T.uuid;
      let q = c[W];
      q === void 0 && (q = {}, c[W] = q);
      let ne = q[k];
      ne === void 0 && (ne = M.clone(), q[k] = ne, T.addEventListener("dispose", A)), M = ne;
    }
    if (M.visible = T.visible, M.wireframe = T.wireframe, S === En ? M.side = T.shadowSide !== null ? T.shadowSide : T.side : M.side = T.shadowSide !== null ? T.shadowSide : d[T.side], M.alphaMap = T.alphaMap, M.alphaTest = T.alphaTest, M.map = T.map, M.clipShadows = T.clipShadows, M.clippingPlanes = T.clippingPlanes, M.clipIntersection = T.clipIntersection, M.displacementMap = T.displacementMap, M.displacementScale = T.displacementScale, M.displacementBias = T.displacementBias, M.wireframeLinewidth = T.wireframeLinewidth, M.linewidth = T.linewidth, C.isPointLight === !0 && M.isMeshDistanceMaterial === !0) {
      const W = i.properties.get(M);
      W.light = C;
    }
    return M;
  }
  function b(E, T, C, S, M) {
    if (E.visible === !1) return;
    if (E.layers.test(T.layers) && (E.isMesh || E.isLine || E.isPoints) && (E.castShadow || E.receiveShadow && M === En) && (!E.frustumCulled || n.intersectsObject(E))) {
      E.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse, E.matrixWorld);
      const k = e.update(E), q = E.material;
      if (Array.isArray(q)) {
        const ne = k.groups;
        for (let O = 0, $ = ne.length; O < $; O++) {
          const F = ne[O], ie = q[F.materialIndex];
          if (ie && ie.visible) {
            const pe = v(E, ie, S, M);
            E.onBeforeShadow(i, E, T, C, k, pe, F), i.renderBufferDirect(C, null, k, pe, E, F), E.onAfterShadow(i, E, T, C, k, pe, F);
          }
        }
      } else if (q.visible) {
        const ne = v(E, q, S, M);
        E.onBeforeShadow(i, E, T, C, k, ne, null), i.renderBufferDirect(C, null, k, ne, E, null), E.onAfterShadow(i, E, T, C, k, ne, null);
      }
    }
    const W = E.children;
    for (let k = 0, q = W.length; k < q; k++)
      b(W[k], T, C, S, M);
  }
  function A(E) {
    E.target.removeEventListener("dispose", A);
    for (const C in c) {
      const S = c[C], M = E.target.uuid;
      M in S && (S[M].dispose(), delete S[M]);
    }
  }
}
const tm = {
  [hr]: dr,
  [ur]: mr,
  [fr]: gr,
  [Yi]: pr,
  [dr]: hr,
  [mr]: ur,
  [gr]: fr,
  [pr]: Yi
};
function nm(i, e) {
  function t() {
    let I = !1;
    const re = new ft();
    let X = null;
    const te = new ft(0, 0, 0, 0);
    return {
      setMask: function(xe) {
        X !== xe && !I && (i.colorMask(xe, xe, xe, xe), X = xe);
      },
      setLocked: function(xe) {
        I = xe;
      },
      setClear: function(xe, ge, Ue, et, ct) {
        ct === !0 && (xe *= et, ge *= et, Ue *= et), re.set(xe, ge, Ue, et), te.equals(re) === !1 && (i.clearColor(xe, ge, Ue, et), te.copy(re));
      },
      reset: function() {
        I = !1, X = null, te.set(-1, 0, 0, 0);
      }
    };
  }
  function n() {
    let I = !1, re = !1, X = null, te = null, xe = null;
    return {
      setReversed: function(ge) {
        if (re !== ge) {
          const Ue = e.get("EXT_clip_control");
          re ? Ue.clipControlEXT(Ue.LOWER_LEFT_EXT, Ue.ZERO_TO_ONE_EXT) : Ue.clipControlEXT(Ue.LOWER_LEFT_EXT, Ue.NEGATIVE_ONE_TO_ONE_EXT);
          const et = xe;
          xe = null, this.setClear(et);
        }
        re = ge;
      },
      getReversed: function() {
        return re;
      },
      setTest: function(ge) {
        ge ? Z(i.DEPTH_TEST) : de(i.DEPTH_TEST);
      },
      setMask: function(ge) {
        X !== ge && !I && (i.depthMask(ge), X = ge);
      },
      setFunc: function(ge) {
        if (re && (ge = tm[ge]), te !== ge) {
          switch (ge) {
            case hr:
              i.depthFunc(i.NEVER);
              break;
            case dr:
              i.depthFunc(i.ALWAYS);
              break;
            case ur:
              i.depthFunc(i.LESS);
              break;
            case Yi:
              i.depthFunc(i.LEQUAL);
              break;
            case fr:
              i.depthFunc(i.EQUAL);
              break;
            case pr:
              i.depthFunc(i.GEQUAL);
              break;
            case mr:
              i.depthFunc(i.GREATER);
              break;
            case gr:
              i.depthFunc(i.NOTEQUAL);
              break;
            default:
              i.depthFunc(i.LEQUAL);
          }
          te = ge;
        }
      },
      setLocked: function(ge) {
        I = ge;
      },
      setClear: function(ge) {
        xe !== ge && (re && (ge = 1 - ge), i.clearDepth(ge), xe = ge);
      },
      reset: function() {
        I = !1, X = null, te = null, xe = null, re = !1;
      }
    };
  }
  function o() {
    let I = !1, re = null, X = null, te = null, xe = null, ge = null, Ue = null, et = null, ct = null;
    return {
      setTest: function(qe) {
        I || (qe ? Z(i.STENCIL_TEST) : de(i.STENCIL_TEST));
      },
      setMask: function(qe) {
        re !== qe && !I && (i.stencilMask(qe), re = qe);
      },
      setFunc: function(qe, kt, xn) {
        (X !== qe || te !== kt || xe !== xn) && (i.stencilFunc(qe, kt, xn), X = qe, te = kt, xe = xn);
      },
      setOp: function(qe, kt, xn) {
        (ge !== qe || Ue !== kt || et !== xn) && (i.stencilOp(qe, kt, xn), ge = qe, Ue = kt, et = xn);
      },
      setLocked: function(qe) {
        I = qe;
      },
      setClear: function(qe) {
        ct !== qe && (i.clearStencil(qe), ct = qe);
      },
      reset: function() {
        I = !1, re = null, X = null, te = null, xe = null, ge = null, Ue = null, et = null, ct = null;
      }
    };
  }
  const s = new t(), r = new n(), a = new o(), l = /* @__PURE__ */ new WeakMap(), c = /* @__PURE__ */ new WeakMap();
  let h = {}, d = {}, u = /* @__PURE__ */ new WeakMap(), m = [], _ = null, g = !1, p = null, f = null, y = null, v = null, b = null, A = null, E = null, T = new ot(0, 0, 0), C = 0, S = !1, M = null, D = null, W = null, k = null, q = null;
  const ne = i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
  let O = !1, $ = 0;
  const F = i.getParameter(i.VERSION);
  F.indexOf("WebGL") !== -1 ? ($ = parseFloat(/^WebGL (\d)/.exec(F)[1]), O = $ >= 1) : F.indexOf("OpenGL ES") !== -1 && ($ = parseFloat(/^OpenGL ES (\d)/.exec(F)[1]), O = $ >= 2);
  let ie = null, pe = {};
  const ee = i.getParameter(i.SCISSOR_BOX), ue = i.getParameter(i.VIEWPORT), _e = new ft().fromArray(ee), G = new ft().fromArray(ue);
  function N(I, re, X, te) {
    const xe = new Uint8Array(4), ge = i.createTexture();
    i.bindTexture(I, ge), i.texParameteri(I, i.TEXTURE_MIN_FILTER, i.NEAREST), i.texParameteri(I, i.TEXTURE_MAG_FILTER, i.NEAREST);
    for (let Ue = 0; Ue < X; Ue++)
      I === i.TEXTURE_3D || I === i.TEXTURE_2D_ARRAY ? i.texImage3D(re, 0, i.RGBA, 1, 1, te, 0, i.RGBA, i.UNSIGNED_BYTE, xe) : i.texImage2D(re + Ue, 0, i.RGBA, 1, 1, 0, i.RGBA, i.UNSIGNED_BYTE, xe);
    return ge;
  }
  const Y = {};
  Y[i.TEXTURE_2D] = N(i.TEXTURE_2D, i.TEXTURE_2D, 1), Y[i.TEXTURE_CUBE_MAP] = N(i.TEXTURE_CUBE_MAP, i.TEXTURE_CUBE_MAP_POSITIVE_X, 6), Y[i.TEXTURE_2D_ARRAY] = N(i.TEXTURE_2D_ARRAY, i.TEXTURE_2D_ARRAY, 1, 1), Y[i.TEXTURE_3D] = N(i.TEXTURE_3D, i.TEXTURE_3D, 1, 1), s.setClear(0, 0, 0, 1), r.setClear(1), a.setClear(0), Z(i.DEPTH_TEST), r.setFunc(Yi), je(!1), Ne(Ta), Z(i.CULL_FACE), U(jn);
  function Z(I) {
    h[I] !== !0 && (i.enable(I), h[I] = !0);
  }
  function de(I) {
    h[I] !== !1 && (i.disable(I), h[I] = !1);
  }
  function we(I, re) {
    return d[I] !== re ? (i.bindFramebuffer(I, re), d[I] = re, I === i.DRAW_FRAMEBUFFER && (d[i.FRAMEBUFFER] = re), I === i.FRAMEBUFFER && (d[i.DRAW_FRAMEBUFFER] = re), !0) : !1;
  }
  function Me(I, re) {
    let X = m, te = !1;
    if (I) {
      X = u.get(re), X === void 0 && (X = [], u.set(re, X));
      const xe = I.textures;
      if (X.length !== xe.length || X[0] !== i.COLOR_ATTACHMENT0) {
        for (let ge = 0, Ue = xe.length; ge < Ue; ge++)
          X[ge] = i.COLOR_ATTACHMENT0 + ge;
        X.length = xe.length, te = !0;
      }
    } else
      X[0] !== i.BACK && (X[0] = i.BACK, te = !0);
    te && i.drawBuffers(X);
  }
  function Se(I) {
    return _ !== I ? (i.useProgram(I), _ = I, !0) : !1;
  }
  const Te = {
    [si]: i.FUNC_ADD,
    [v0]: i.FUNC_SUBTRACT,
    [y0]: i.FUNC_REVERSE_SUBTRACT
  };
  Te[M0] = i.MIN, Te[S0] = i.MAX;
  const Je = {
    [w0]: i.ZERO,
    [E0]: i.ONE,
    [T0]: i.SRC_COLOR,
    [lr]: i.SRC_ALPHA,
    [D0]: i.SRC_ALPHA_SATURATE,
    [P0]: i.DST_COLOR,
    [R0]: i.DST_ALPHA,
    [A0]: i.ONE_MINUS_SRC_COLOR,
    [cr]: i.ONE_MINUS_SRC_ALPHA,
    [L0]: i.ONE_MINUS_DST_COLOR,
    [C0]: i.ONE_MINUS_DST_ALPHA,
    [I0]: i.CONSTANT_COLOR,
    [U0]: i.ONE_MINUS_CONSTANT_COLOR,
    [N0]: i.CONSTANT_ALPHA,
    [O0]: i.ONE_MINUS_CONSTANT_ALPHA
  };
  function U(I, re, X, te, xe, ge, Ue, et, ct, qe) {
    if (I === jn) {
      g === !0 && (de(i.BLEND), g = !1);
      return;
    }
    if (g === !1 && (Z(i.BLEND), g = !0), I !== b0) {
      if (I !== p || qe !== S) {
        if ((f !== si || b !== si) && (i.blendEquation(i.FUNC_ADD), f = si, b = si), qe)
          switch (I) {
            case Xi:
              i.blendFuncSeparate(i.ONE, i.ONE_MINUS_SRC_ALPHA, i.ONE, i.ONE_MINUS_SRC_ALPHA);
              break;
            case Aa:
              i.blendFunc(i.ONE, i.ONE);
              break;
            case Ra:
              i.blendFuncSeparate(i.ZERO, i.ONE_MINUS_SRC_COLOR, i.ZERO, i.ONE);
              break;
            case Ca:
              i.blendFuncSeparate(i.ZERO, i.SRC_COLOR, i.ZERO, i.SRC_ALPHA);
              break;
            default:
              console.error("THREE.WebGLState: Invalid blending: ", I);
              break;
          }
        else
          switch (I) {
            case Xi:
              i.blendFuncSeparate(i.SRC_ALPHA, i.ONE_MINUS_SRC_ALPHA, i.ONE, i.ONE_MINUS_SRC_ALPHA);
              break;
            case Aa:
              i.blendFunc(i.SRC_ALPHA, i.ONE);
              break;
            case Ra:
              i.blendFuncSeparate(i.ZERO, i.ONE_MINUS_SRC_COLOR, i.ZERO, i.ONE);
              break;
            case Ca:
              i.blendFunc(i.ZERO, i.SRC_COLOR);
              break;
            default:
              console.error("THREE.WebGLState: Invalid blending: ", I);
              break;
          }
        y = null, v = null, A = null, E = null, T.set(0, 0, 0), C = 0, p = I, S = qe;
      }
      return;
    }
    xe = xe || re, ge = ge || X, Ue = Ue || te, (re !== f || xe !== b) && (i.blendEquationSeparate(Te[re], Te[xe]), f = re, b = xe), (X !== y || te !== v || ge !== A || Ue !== E) && (i.blendFuncSeparate(Je[X], Je[te], Je[ge], Je[Ue]), y = X, v = te, A = ge, E = Ue), (et.equals(T) === !1 || ct !== C) && (i.blendColor(et.r, et.g, et.b, ct), T.copy(et), C = ct), p = I, S = !1;
  }
  function gt(I, re) {
    I.side === ln ? de(i.CULL_FACE) : Z(i.CULL_FACE);
    let X = I.side === Ot;
    re && (X = !X), je(X), I.blending === Xi && I.transparent === !1 ? U(jn) : U(I.blending, I.blendEquation, I.blendSrc, I.blendDst, I.blendEquationAlpha, I.blendSrcAlpha, I.blendDstAlpha, I.blendColor, I.blendAlpha, I.premultipliedAlpha), r.setFunc(I.depthFunc), r.setTest(I.depthTest), r.setMask(I.depthWrite), s.setMask(I.colorWrite);
    const te = I.stencilWrite;
    a.setTest(te), te && (a.setMask(I.stencilWriteMask), a.setFunc(I.stencilFunc, I.stencilRef, I.stencilFuncMask), a.setOp(I.stencilFail, I.stencilZFail, I.stencilZPass)), tt(I.polygonOffset, I.polygonOffsetFactor, I.polygonOffsetUnits), I.alphaToCoverage === !0 ? Z(i.SAMPLE_ALPHA_TO_COVERAGE) : de(i.SAMPLE_ALPHA_TO_COVERAGE);
  }
  function je(I) {
    M !== I && (I ? i.frontFace(i.CW) : i.frontFace(i.CCW), M = I);
  }
  function Ne(I) {
    I !== _0 ? (Z(i.CULL_FACE), I !== D && (I === Ta ? i.cullFace(i.BACK) : I === x0 ? i.cullFace(i.FRONT) : i.cullFace(i.FRONT_AND_BACK))) : de(i.CULL_FACE), D = I;
  }
  function le(I) {
    I !== W && (O && i.lineWidth(I), W = I);
  }
  function tt(I, re, X) {
    I ? (Z(i.POLYGON_OFFSET_FILL), (k !== re || q !== X) && (i.polygonOffset(re, X), k = re, q = X)) : de(i.POLYGON_OFFSET_FILL);
  }
  function De(I) {
    I ? Z(i.SCISSOR_TEST) : de(i.SCISSOR_TEST);
  }
  function P(I) {
    I === void 0 && (I = i.TEXTURE0 + ne - 1), ie !== I && (i.activeTexture(I), ie = I);
  }
  function w(I, re, X) {
    X === void 0 && (ie === null ? X = i.TEXTURE0 + ne - 1 : X = ie);
    let te = pe[X];
    te === void 0 && (te = { type: void 0, texture: void 0 }, pe[X] = te), (te.type !== I || te.texture !== re) && (ie !== X && (i.activeTexture(X), ie = X), i.bindTexture(I, re || Y[I]), te.type = I, te.texture = re);
  }
  function j() {
    const I = pe[ie];
    I !== void 0 && I.type !== void 0 && (i.bindTexture(I.type, null), I.type = void 0, I.texture = void 0);
  }
  function ce() {
    try {
      i.compressedTexImage2D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function fe() {
    try {
      i.compressedTexImage3D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function ae() {
    try {
      i.texSubImage2D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function Ie() {
    try {
      i.texSubImage3D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function ye() {
    try {
      i.compressedTexSubImage2D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function Re() {
    try {
      i.compressedTexSubImage3D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function it() {
    try {
      i.texStorage2D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function me() {
    try {
      i.texStorage3D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function Pe() {
    try {
      i.texImage2D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function Xe() {
    try {
      i.texImage3D.apply(i, arguments);
    } catch (I) {
      console.error("THREE.WebGLState:", I);
    }
  }
  function $e(I) {
    _e.equals(I) === !1 && (i.scissor(I.x, I.y, I.z, I.w), _e.copy(I));
  }
  function Ce(I) {
    G.equals(I) === !1 && (i.viewport(I.x, I.y, I.z, I.w), G.copy(I));
  }
  function B(I, re) {
    let X = c.get(re);
    X === void 0 && (X = /* @__PURE__ */ new WeakMap(), c.set(re, X));
    let te = X.get(I);
    te === void 0 && (te = i.getUniformBlockIndex(re, I.name), X.set(I, te));
  }
  function he(I, re) {
    const te = c.get(re).get(I);
    l.get(re) !== te && (i.uniformBlockBinding(re, te, I.__bindingPointIndex), l.set(re, te));
  }
  function We() {
    i.disable(i.BLEND), i.disable(i.CULL_FACE), i.disable(i.DEPTH_TEST), i.disable(i.POLYGON_OFFSET_FILL), i.disable(i.SCISSOR_TEST), i.disable(i.STENCIL_TEST), i.disable(i.SAMPLE_ALPHA_TO_COVERAGE), i.blendEquation(i.FUNC_ADD), i.blendFunc(i.ONE, i.ZERO), i.blendFuncSeparate(i.ONE, i.ZERO, i.ONE, i.ZERO), i.blendColor(0, 0, 0, 0), i.colorMask(!0, !0, !0, !0), i.clearColor(0, 0, 0, 0), i.depthMask(!0), i.depthFunc(i.LESS), r.setReversed(!1), i.clearDepth(1), i.stencilMask(4294967295), i.stencilFunc(i.ALWAYS, 0, 4294967295), i.stencilOp(i.KEEP, i.KEEP, i.KEEP), i.clearStencil(0), i.cullFace(i.BACK), i.frontFace(i.CCW), i.polygonOffset(0, 0), i.activeTexture(i.TEXTURE0), i.bindFramebuffer(i.FRAMEBUFFER, null), i.bindFramebuffer(i.DRAW_FRAMEBUFFER, null), i.bindFramebuffer(i.READ_FRAMEBUFFER, null), i.useProgram(null), i.lineWidth(1), i.scissor(0, 0, i.canvas.width, i.canvas.height), i.viewport(0, 0, i.canvas.width, i.canvas.height), h = {}, ie = null, pe = {}, d = {}, u = /* @__PURE__ */ new WeakMap(), m = [], _ = null, g = !1, p = null, f = null, y = null, v = null, b = null, A = null, E = null, T = new ot(0, 0, 0), C = 0, S = !1, M = null, D = null, W = null, k = null, q = null, _e.set(0, 0, i.canvas.width, i.canvas.height), G.set(0, 0, i.canvas.width, i.canvas.height), s.reset(), r.reset(), a.reset();
  }
  return {
    buffers: {
      color: s,
      depth: r,
      stencil: a
    },
    enable: Z,
    disable: de,
    bindFramebuffer: we,
    drawBuffers: Me,
    useProgram: Se,
    setBlending: U,
    setMaterial: gt,
    setFlipSided: je,
    setCullFace: Ne,
    setLineWidth: le,
    setPolygonOffset: tt,
    setScissorTest: De,
    activeTexture: P,
    bindTexture: w,
    unbindTexture: j,
    compressedTexImage2D: ce,
    compressedTexImage3D: fe,
    texImage2D: Pe,
    texImage3D: Xe,
    updateUBOMapping: B,
    uniformBlockBinding: he,
    texStorage2D: it,
    texStorage3D: me,
    texSubImage2D: ae,
    texSubImage3D: Ie,
    compressedTexSubImage2D: ye,
    compressedTexSubImage3D: Re,
    scissor: $e,
    viewport: Ce,
    reset: We
  };
}
function Ml(i, e, t, n) {
  const o = im(n);
  switch (t) {
    // https://registry.khronos.org/OpenGL-Refpages/es3.0/html/glTexImage2D.xhtml
    case pc:
      return i * e;
    case gc:
      return i * e;
    case _c:
      return i * e * 2;
    case xc:
      return i * e / o.components * o.byteLength;
    case oa:
      return i * e / o.components * o.byteLength;
    case bc:
      return i * e * 2 / o.components * o.byteLength;
    case sa:
      return i * e * 2 / o.components * o.byteLength;
    case mc:
      return i * e * 3 / o.components * o.byteLength;
    case Gt:
      return i * e * 4 / o.components * o.byteLength;
    case ra:
      return i * e * 4 / o.components * o.byteLength;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_s3tc_srgb/
    case Ko:
    case Jo:
      return Math.floor((i + 3) / 4) * Math.floor((e + 3) / 4) * 8;
    case Qo:
    case es:
      return Math.floor((i + 3) / 4) * Math.floor((e + 3) / 4) * 16;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_pvrtc/
    case Mr:
    case wr:
      return Math.max(i, 16) * Math.max(e, 8) / 4;
    case yr:
    case Sr:
      return Math.max(i, 8) * Math.max(e, 8) / 2;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_etc/
    case Er:
    case Tr:
      return Math.floor((i + 3) / 4) * Math.floor((e + 3) / 4) * 8;
    case Ar:
      return Math.floor((i + 3) / 4) * Math.floor((e + 3) / 4) * 16;
    // https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_astc/
    case Rr:
      return Math.floor((i + 3) / 4) * Math.floor((e + 3) / 4) * 16;
    case Cr:
      return Math.floor((i + 4) / 5) * Math.floor((e + 3) / 4) * 16;
    case Pr:
      return Math.floor((i + 4) / 5) * Math.floor((e + 4) / 5) * 16;
    case Lr:
      return Math.floor((i + 5) / 6) * Math.floor((e + 4) / 5) * 16;
    case Dr:
      return Math.floor((i + 5) / 6) * Math.floor((e + 5) / 6) * 16;
    case Ir:
      return Math.floor((i + 7) / 8) * Math.floor((e + 4) / 5) * 16;
    case Ur:
      return Math.floor((i + 7) / 8) * Math.floor((e + 5) / 6) * 16;
    case Nr:
      return Math.floor((i + 7) / 8) * Math.floor((e + 7) / 8) * 16;
    case Or:
      return Math.floor((i + 9) / 10) * Math.floor((e + 4) / 5) * 16;
    case kr:
      return Math.floor((i + 9) / 10) * Math.floor((e + 5) / 6) * 16;
    case Fr:
      return Math.floor((i + 9) / 10) * Math.floor((e + 7) / 8) * 16;
    case zr:
      return Math.floor((i + 9) / 10) * Math.floor((e + 9) / 10) * 16;
    case Hr:
      return Math.floor((i + 11) / 12) * Math.floor((e + 9) / 10) * 16;
    case Vr:
      return Math.floor((i + 11) / 12) * Math.floor((e + 11) / 12) * 16;
    // https://registry.khronos.org/webgl/extensions/EXT_texture_compression_bptc/
    case ts:
    case Gr:
    case Wr:
      return Math.ceil(i / 4) * Math.ceil(e / 4) * 16;
    // https://registry.khronos.org/webgl/extensions/EXT_texture_compression_rgtc/
    case vc:
    case Xr:
      return Math.ceil(i / 4) * Math.ceil(e / 4) * 8;
    case qr:
    case $r:
      return Math.ceil(i / 4) * Math.ceil(e / 4) * 16;
  }
  throw new Error(
    `Unable to determine texture byte length for ${t} format.`
  );
}
function im(i) {
  switch (i) {
    case gn:
    case dc:
      return { byteLength: 1, components: 1 };
    case bo:
    case uc:
    case yo:
      return { byteLength: 2, components: 1 };
    case na:
    case ia:
      return { byteLength: 2, components: 4 };
    case di:
    case ta:
    case hn:
      return { byteLength: 4, components: 1 };
    case fc:
      return { byteLength: 4, components: 3 };
  }
  throw new Error(`Unknown texture type ${i}.`);
}
function om(i, e, t, n, o, s, r) {
  const a = e.has("WEBGL_multisampled_render_to_texture") ? e.get("WEBGL_multisampled_render_to_texture") : null, l = typeof navigator > "u" ? !1 : /OculusBrowser/g.test(navigator.userAgent), c = new Ye(), h = /* @__PURE__ */ new WeakMap();
  let d;
  const u = /* @__PURE__ */ new WeakMap();
  let m = !1;
  try {
    m = typeof OffscreenCanvas < "u" && new OffscreenCanvas(1, 1).getContext("2d") !== null;
  } catch {
  }
  function _(P, w) {
    return m ? (
      // eslint-disable-next-line compat/compat
      new OffscreenCanvas(P, w)
    ) : vo("canvas");
  }
  function g(P, w, j) {
    let ce = 1;
    const fe = De(P);
    if ((fe.width > j || fe.height > j) && (ce = j / Math.max(fe.width, fe.height)), ce < 1)
      if (typeof HTMLImageElement < "u" && P instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && P instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && P instanceof ImageBitmap || typeof VideoFrame < "u" && P instanceof VideoFrame) {
        const ae = Math.floor(ce * fe.width), Ie = Math.floor(ce * fe.height);
        d === void 0 && (d = _(ae, Ie));
        const ye = w ? _(ae, Ie) : d;
        return ye.width = ae, ye.height = Ie, ye.getContext("2d").drawImage(P, 0, 0, ae, Ie), console.warn("THREE.WebGLRenderer: Texture has been resized from (" + fe.width + "x" + fe.height + ") to (" + ae + "x" + Ie + ")."), ye;
      } else
        return "data" in P && console.warn("THREE.WebGLRenderer: Image in DataTexture is too big (" + fe.width + "x" + fe.height + ")."), P;
    return P;
  }
  function p(P) {
    return P.generateMipmaps;
  }
  function f(P) {
    i.generateMipmap(P);
  }
  function y(P) {
    return P.isWebGLCubeRenderTarget ? i.TEXTURE_CUBE_MAP : P.isWebGL3DRenderTarget ? i.TEXTURE_3D : P.isWebGLArrayRenderTarget || P.isCompressedArrayTexture ? i.TEXTURE_2D_ARRAY : i.TEXTURE_2D;
  }
  function v(P, w, j, ce, fe = !1) {
    if (P !== null) {
      if (i[P] !== void 0) return i[P];
      console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '" + P + "'");
    }
    let ae = w;
    if (w === i.RED && (j === i.FLOAT && (ae = i.R32F), j === i.HALF_FLOAT && (ae = i.R16F), j === i.UNSIGNED_BYTE && (ae = i.R8)), w === i.RED_INTEGER && (j === i.UNSIGNED_BYTE && (ae = i.R8UI), j === i.UNSIGNED_SHORT && (ae = i.R16UI), j === i.UNSIGNED_INT && (ae = i.R32UI), j === i.BYTE && (ae = i.R8I), j === i.SHORT && (ae = i.R16I), j === i.INT && (ae = i.R32I)), w === i.RG && (j === i.FLOAT && (ae = i.RG32F), j === i.HALF_FLOAT && (ae = i.RG16F), j === i.UNSIGNED_BYTE && (ae = i.RG8)), w === i.RG_INTEGER && (j === i.UNSIGNED_BYTE && (ae = i.RG8UI), j === i.UNSIGNED_SHORT && (ae = i.RG16UI), j === i.UNSIGNED_INT && (ae = i.RG32UI), j === i.BYTE && (ae = i.RG8I), j === i.SHORT && (ae = i.RG16I), j === i.INT && (ae = i.RG32I)), w === i.RGB_INTEGER && (j === i.UNSIGNED_BYTE && (ae = i.RGB8UI), j === i.UNSIGNED_SHORT && (ae = i.RGB16UI), j === i.UNSIGNED_INT && (ae = i.RGB32UI), j === i.BYTE && (ae = i.RGB8I), j === i.SHORT && (ae = i.RGB16I), j === i.INT && (ae = i.RGB32I)), w === i.RGBA_INTEGER && (j === i.UNSIGNED_BYTE && (ae = i.RGBA8UI), j === i.UNSIGNED_SHORT && (ae = i.RGBA16UI), j === i.UNSIGNED_INT && (ae = i.RGBA32UI), j === i.BYTE && (ae = i.RGBA8I), j === i.SHORT && (ae = i.RGBA16I), j === i.INT && (ae = i.RGBA32I)), w === i.RGB && j === i.UNSIGNED_INT_5_9_9_9_REV && (ae = i.RGB9_E5), w === i.RGBA) {
      const Ie = fe ? ps : st.getTransfer(ce);
      j === i.FLOAT && (ae = i.RGBA32F), j === i.HALF_FLOAT && (ae = i.RGBA16F), j === i.UNSIGNED_BYTE && (ae = Ie === dt ? i.SRGB8_ALPHA8 : i.RGBA8), j === i.UNSIGNED_SHORT_4_4_4_4 && (ae = i.RGBA4), j === i.UNSIGNED_SHORT_5_5_5_1 && (ae = i.RGB5_A1);
    }
    return (ae === i.R16F || ae === i.R32F || ae === i.RG16F || ae === i.RG32F || ae === i.RGBA16F || ae === i.RGBA32F) && e.get("EXT_color_buffer_float"), ae;
  }
  function b(P, w) {
    let j;
    return P ? w === null || w === di || w === Ji ? j = i.DEPTH24_STENCIL8 : w === hn ? j = i.DEPTH32F_STENCIL8 : w === bo && (j = i.DEPTH24_STENCIL8, console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")) : w === null || w === di || w === Ji ? j = i.DEPTH_COMPONENT24 : w === hn ? j = i.DEPTH_COMPONENT32F : w === bo && (j = i.DEPTH_COMPONENT16), j;
  }
  function A(P, w) {
    return p(P) === !0 || P.isFramebufferTexture && P.minFilter !== Kt && P.minFilter !== fn ? Math.log2(Math.max(w.width, w.height)) + 1 : P.mipmaps !== void 0 && P.mipmaps.length > 0 ? P.mipmaps.length : P.isCompressedTexture && Array.isArray(P.image) ? w.mipmaps.length : 1;
  }
  function E(P) {
    const w = P.target;
    w.removeEventListener("dispose", E), C(w), w.isVideoTexture && h.delete(w);
  }
  function T(P) {
    const w = P.target;
    w.removeEventListener("dispose", T), M(w);
  }
  function C(P) {
    const w = n.get(P);
    if (w.__webglInit === void 0) return;
    const j = P.source, ce = u.get(j);
    if (ce) {
      const fe = ce[w.__cacheKey];
      fe.usedTimes--, fe.usedTimes === 0 && S(P), Object.keys(ce).length === 0 && u.delete(j);
    }
    n.remove(P);
  }
  function S(P) {
    const w = n.get(P);
    i.deleteTexture(w.__webglTexture);
    const j = P.source, ce = u.get(j);
    delete ce[w.__cacheKey], r.memory.textures--;
  }
  function M(P) {
    const w = n.get(P);
    if (P.depthTexture && (P.depthTexture.dispose(), n.remove(P.depthTexture)), P.isWebGLCubeRenderTarget)
      for (let ce = 0; ce < 6; ce++) {
        if (Array.isArray(w.__webglFramebuffer[ce]))
          for (let fe = 0; fe < w.__webglFramebuffer[ce].length; fe++) i.deleteFramebuffer(w.__webglFramebuffer[ce][fe]);
        else
          i.deleteFramebuffer(w.__webglFramebuffer[ce]);
        w.__webglDepthbuffer && i.deleteRenderbuffer(w.__webglDepthbuffer[ce]);
      }
    else {
      if (Array.isArray(w.__webglFramebuffer))
        for (let ce = 0; ce < w.__webglFramebuffer.length; ce++) i.deleteFramebuffer(w.__webglFramebuffer[ce]);
      else
        i.deleteFramebuffer(w.__webglFramebuffer);
      if (w.__webglDepthbuffer && i.deleteRenderbuffer(w.__webglDepthbuffer), w.__webglMultisampledFramebuffer && i.deleteFramebuffer(w.__webglMultisampledFramebuffer), w.__webglColorRenderbuffer)
        for (let ce = 0; ce < w.__webglColorRenderbuffer.length; ce++)
          w.__webglColorRenderbuffer[ce] && i.deleteRenderbuffer(w.__webglColorRenderbuffer[ce]);
      w.__webglDepthRenderbuffer && i.deleteRenderbuffer(w.__webglDepthRenderbuffer);
    }
    const j = P.textures;
    for (let ce = 0, fe = j.length; ce < fe; ce++) {
      const ae = n.get(j[ce]);
      ae.__webglTexture && (i.deleteTexture(ae.__webglTexture), r.memory.textures--), n.remove(j[ce]);
    }
    n.remove(P);
  }
  let D = 0;
  function W() {
    D = 0;
  }
  function k() {
    const P = D;
    return P >= o.maxTextures && console.warn("THREE.WebGLTextures: Trying to use " + P + " texture units while this GPU supports only " + o.maxTextures), D += 1, P;
  }
  function q(P) {
    const w = [];
    return w.push(P.wrapS), w.push(P.wrapT), w.push(P.wrapR || 0), w.push(P.magFilter), w.push(P.minFilter), w.push(P.anisotropy), w.push(P.internalFormat), w.push(P.format), w.push(P.type), w.push(P.generateMipmaps), w.push(P.premultiplyAlpha), w.push(P.flipY), w.push(P.unpackAlignment), w.push(P.colorSpace), w.join();
  }
  function ne(P, w) {
    const j = n.get(P);
    if (P.isVideoTexture && le(P), P.isRenderTargetTexture === !1 && P.version > 0 && j.__version !== P.version) {
      const ce = P.image;
      if (ce === null)
        console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");
      else if (ce.complete === !1)
        console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");
      else {
        G(j, P, w);
        return;
      }
    }
    t.bindTexture(i.TEXTURE_2D, j.__webglTexture, i.TEXTURE0 + w);
  }
  function O(P, w) {
    const j = n.get(P);
    if (P.version > 0 && j.__version !== P.version) {
      G(j, P, w);
      return;
    }
    t.bindTexture(i.TEXTURE_2D_ARRAY, j.__webglTexture, i.TEXTURE0 + w);
  }
  function $(P, w) {
    const j = n.get(P);
    if (P.version > 0 && j.__version !== P.version) {
      G(j, P, w);
      return;
    }
    t.bindTexture(i.TEXTURE_3D, j.__webglTexture, i.TEXTURE0 + w);
  }
  function F(P, w) {
    const j = n.get(P);
    if (P.version > 0 && j.__version !== P.version) {
      N(j, P, w);
      return;
    }
    t.bindTexture(i.TEXTURE_CUBE_MAP, j.__webglTexture, i.TEXTURE0 + w);
  }
  const ie = {
    [br]: i.REPEAT,
    [ai]: i.CLAMP_TO_EDGE,
    [vr]: i.MIRRORED_REPEAT
  }, pe = {
    [Kt]: i.NEAREST,
    [q0]: i.NEAREST_MIPMAP_NEAREST,
    [To]: i.NEAREST_MIPMAP_LINEAR,
    [fn]: i.LINEAR,
    [bs]: i.LINEAR_MIPMAP_NEAREST,
    [li]: i.LINEAR_MIPMAP_LINEAR
  }, ee = {
    [B0]: i.NEVER,
    [eh]: i.ALWAYS,
    [Y0]: i.LESS,
    [Mc]: i.LEQUAL,
    [Z0]: i.EQUAL,
    [Q0]: i.GEQUAL,
    [K0]: i.GREATER,
    [J0]: i.NOTEQUAL
  };
  function ue(P, w) {
    if (w.type === hn && e.has("OES_texture_float_linear") === !1 && (w.magFilter === fn || w.magFilter === bs || w.magFilter === To || w.magFilter === li || w.minFilter === fn || w.minFilter === bs || w.minFilter === To || w.minFilter === li) && console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."), i.texParameteri(P, i.TEXTURE_WRAP_S, ie[w.wrapS]), i.texParameteri(P, i.TEXTURE_WRAP_T, ie[w.wrapT]), (P === i.TEXTURE_3D || P === i.TEXTURE_2D_ARRAY) && i.texParameteri(P, i.TEXTURE_WRAP_R, ie[w.wrapR]), i.texParameteri(P, i.TEXTURE_MAG_FILTER, pe[w.magFilter]), i.texParameteri(P, i.TEXTURE_MIN_FILTER, pe[w.minFilter]), w.compareFunction && (i.texParameteri(P, i.TEXTURE_COMPARE_MODE, i.COMPARE_REF_TO_TEXTURE), i.texParameteri(P, i.TEXTURE_COMPARE_FUNC, ee[w.compareFunction])), e.has("EXT_texture_filter_anisotropic") === !0) {
      if (w.magFilter === Kt || w.minFilter !== To && w.minFilter !== li || w.type === hn && e.has("OES_texture_float_linear") === !1) return;
      if (w.anisotropy > 1 || n.get(w).__currentAnisotropy) {
        const j = e.get("EXT_texture_filter_anisotropic");
        i.texParameterf(P, j.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(w.anisotropy, o.getMaxAnisotropy())), n.get(w).__currentAnisotropy = w.anisotropy;
      }
    }
  }
  function _e(P, w) {
    let j = !1;
    P.__webglInit === void 0 && (P.__webglInit = !0, w.addEventListener("dispose", E));
    const ce = w.source;
    let fe = u.get(ce);
    fe === void 0 && (fe = {}, u.set(ce, fe));
    const ae = q(w);
    if (ae !== P.__cacheKey) {
      fe[ae] === void 0 && (fe[ae] = {
        texture: i.createTexture(),
        usedTimes: 0
      }, r.memory.textures++, j = !0), fe[ae].usedTimes++;
      const Ie = fe[P.__cacheKey];
      Ie !== void 0 && (fe[P.__cacheKey].usedTimes--, Ie.usedTimes === 0 && S(w)), P.__cacheKey = ae, P.__webglTexture = fe[ae].texture;
    }
    return j;
  }
  function G(P, w, j) {
    let ce = i.TEXTURE_2D;
    (w.isDataArrayTexture || w.isCompressedArrayTexture) && (ce = i.TEXTURE_2D_ARRAY), w.isData3DTexture && (ce = i.TEXTURE_3D);
    const fe = _e(P, w), ae = w.source;
    t.bindTexture(ce, P.__webglTexture, i.TEXTURE0 + j);
    const Ie = n.get(ae);
    if (ae.version !== Ie.__version || fe === !0) {
      t.activeTexture(i.TEXTURE0 + j);
      const ye = st.getPrimaries(st.workingColorSpace), Re = w.colorSpace === Gn ? null : st.getPrimaries(w.colorSpace), it = w.colorSpace === Gn || ye === Re ? i.NONE : i.BROWSER_DEFAULT_WEBGL;
      i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL, w.flipY), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, w.premultiplyAlpha), i.pixelStorei(i.UNPACK_ALIGNMENT, w.unpackAlignment), i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL, it);
      let me = g(w.image, !1, o.maxTextureSize);
      me = tt(w, me);
      const Pe = s.convert(w.format, w.colorSpace), Xe = s.convert(w.type);
      let $e = v(w.internalFormat, Pe, Xe, w.colorSpace, w.isVideoTexture);
      ue(ce, w);
      let Ce;
      const B = w.mipmaps, he = w.isVideoTexture !== !0, We = Ie.__version === void 0 || fe === !0, I = ae.dataReady, re = A(w, me);
      if (w.isDepthTexture)
        $e = b(w.format === Qi, w.type), We && (he ? t.texStorage2D(i.TEXTURE_2D, 1, $e, me.width, me.height) : t.texImage2D(i.TEXTURE_2D, 0, $e, me.width, me.height, 0, Pe, Xe, null));
      else if (w.isDataTexture)
        if (B.length > 0) {
          he && We && t.texStorage2D(i.TEXTURE_2D, re, $e, B[0].width, B[0].height);
          for (let X = 0, te = B.length; X < te; X++)
            Ce = B[X], he ? I && t.texSubImage2D(i.TEXTURE_2D, X, 0, 0, Ce.width, Ce.height, Pe, Xe, Ce.data) : t.texImage2D(i.TEXTURE_2D, X, $e, Ce.width, Ce.height, 0, Pe, Xe, Ce.data);
          w.generateMipmaps = !1;
        } else
          he ? (We && t.texStorage2D(i.TEXTURE_2D, re, $e, me.width, me.height), I && t.texSubImage2D(i.TEXTURE_2D, 0, 0, 0, me.width, me.height, Pe, Xe, me.data)) : t.texImage2D(i.TEXTURE_2D, 0, $e, me.width, me.height, 0, Pe, Xe, me.data);
      else if (w.isCompressedTexture)
        if (w.isCompressedArrayTexture) {
          he && We && t.texStorage3D(i.TEXTURE_2D_ARRAY, re, $e, B[0].width, B[0].height, me.depth);
          for (let X = 0, te = B.length; X < te; X++)
            if (Ce = B[X], w.format !== Gt)
              if (Pe !== null)
                if (he) {
                  if (I)
                    if (w.layerUpdates.size > 0) {
                      const xe = Ml(Ce.width, Ce.height, w.format, w.type);
                      for (const ge of w.layerUpdates) {
                        const Ue = Ce.data.subarray(
                          ge * xe / Ce.data.BYTES_PER_ELEMENT,
                          (ge + 1) * xe / Ce.data.BYTES_PER_ELEMENT
                        );
                        t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY, X, 0, 0, ge, Ce.width, Ce.height, 1, Pe, Ue);
                      }
                      w.clearLayerUpdates();
                    } else
                      t.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY, X, 0, 0, 0, Ce.width, Ce.height, me.depth, Pe, Ce.data);
                } else
                  t.compressedTexImage3D(i.TEXTURE_2D_ARRAY, X, $e, Ce.width, Ce.height, me.depth, 0, Ce.data, 0, 0);
              else
                console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");
            else
              he ? I && t.texSubImage3D(i.TEXTURE_2D_ARRAY, X, 0, 0, 0, Ce.width, Ce.height, me.depth, Pe, Xe, Ce.data) : t.texImage3D(i.TEXTURE_2D_ARRAY, X, $e, Ce.width, Ce.height, me.depth, 0, Pe, Xe, Ce.data);
        } else {
          he && We && t.texStorage2D(i.TEXTURE_2D, re, $e, B[0].width, B[0].height);
          for (let X = 0, te = B.length; X < te; X++)
            Ce = B[X], w.format !== Gt ? Pe !== null ? he ? I && t.compressedTexSubImage2D(i.TEXTURE_2D, X, 0, 0, Ce.width, Ce.height, Pe, Ce.data) : t.compressedTexImage2D(i.TEXTURE_2D, X, $e, Ce.width, Ce.height, 0, Ce.data) : console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()") : he ? I && t.texSubImage2D(i.TEXTURE_2D, X, 0, 0, Ce.width, Ce.height, Pe, Xe, Ce.data) : t.texImage2D(i.TEXTURE_2D, X, $e, Ce.width, Ce.height, 0, Pe, Xe, Ce.data);
        }
      else if (w.isDataArrayTexture)
        if (he) {
          if (We && t.texStorage3D(i.TEXTURE_2D_ARRAY, re, $e, me.width, me.height, me.depth), I)
            if (w.layerUpdates.size > 0) {
              const X = Ml(me.width, me.height, w.format, w.type);
              for (const te of w.layerUpdates) {
                const xe = me.data.subarray(
                  te * X / me.data.BYTES_PER_ELEMENT,
                  (te + 1) * X / me.data.BYTES_PER_ELEMENT
                );
                t.texSubImage3D(i.TEXTURE_2D_ARRAY, 0, 0, 0, te, me.width, me.height, 1, Pe, Xe, xe);
              }
              w.clearLayerUpdates();
            } else
              t.texSubImage3D(i.TEXTURE_2D_ARRAY, 0, 0, 0, 0, me.width, me.height, me.depth, Pe, Xe, me.data);
        } else
          t.texImage3D(i.TEXTURE_2D_ARRAY, 0, $e, me.width, me.height, me.depth, 0, Pe, Xe, me.data);
      else if (w.isData3DTexture)
        he ? (We && t.texStorage3D(i.TEXTURE_3D, re, $e, me.width, me.height, me.depth), I && t.texSubImage3D(i.TEXTURE_3D, 0, 0, 0, 0, me.width, me.height, me.depth, Pe, Xe, me.data)) : t.texImage3D(i.TEXTURE_3D, 0, $e, me.width, me.height, me.depth, 0, Pe, Xe, me.data);
      else if (w.isFramebufferTexture) {
        if (We)
          if (he)
            t.texStorage2D(i.TEXTURE_2D, re, $e, me.width, me.height);
          else {
            let X = me.width, te = me.height;
            for (let xe = 0; xe < re; xe++)
              t.texImage2D(i.TEXTURE_2D, xe, $e, X, te, 0, Pe, Xe, null), X >>= 1, te >>= 1;
          }
      } else if (B.length > 0) {
        if (he && We) {
          const X = De(B[0]);
          t.texStorage2D(i.TEXTURE_2D, re, $e, X.width, X.height);
        }
        for (let X = 0, te = B.length; X < te; X++)
          Ce = B[X], he ? I && t.texSubImage2D(i.TEXTURE_2D, X, 0, 0, Pe, Xe, Ce) : t.texImage2D(i.TEXTURE_2D, X, $e, Pe, Xe, Ce);
        w.generateMipmaps = !1;
      } else if (he) {
        if (We) {
          const X = De(me);
          t.texStorage2D(i.TEXTURE_2D, re, $e, X.width, X.height);
        }
        I && t.texSubImage2D(i.TEXTURE_2D, 0, 0, 0, Pe, Xe, me);
      } else
        t.texImage2D(i.TEXTURE_2D, 0, $e, Pe, Xe, me);
      p(w) && f(ce), Ie.__version = ae.version, w.onUpdate && w.onUpdate(w);
    }
    P.__version = w.version;
  }
  function N(P, w, j) {
    if (w.image.length !== 6) return;
    const ce = _e(P, w), fe = w.source;
    t.bindTexture(i.TEXTURE_CUBE_MAP, P.__webglTexture, i.TEXTURE0 + j);
    const ae = n.get(fe);
    if (fe.version !== ae.__version || ce === !0) {
      t.activeTexture(i.TEXTURE0 + j);
      const Ie = st.getPrimaries(st.workingColorSpace), ye = w.colorSpace === Gn ? null : st.getPrimaries(w.colorSpace), Re = w.colorSpace === Gn || Ie === ye ? i.NONE : i.BROWSER_DEFAULT_WEBGL;
      i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL, w.flipY), i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL, w.premultiplyAlpha), i.pixelStorei(i.UNPACK_ALIGNMENT, w.unpackAlignment), i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL, Re);
      const it = w.isCompressedTexture || w.image[0].isCompressedTexture, me = w.image[0] && w.image[0].isDataTexture, Pe = [];
      for (let te = 0; te < 6; te++)
        !it && !me ? Pe[te] = g(w.image[te], !0, o.maxCubemapSize) : Pe[te] = me ? w.image[te].image : w.image[te], Pe[te] = tt(w, Pe[te]);
      const Xe = Pe[0], $e = s.convert(w.format, w.colorSpace), Ce = s.convert(w.type), B = v(w.internalFormat, $e, Ce, w.colorSpace), he = w.isVideoTexture !== !0, We = ae.__version === void 0 || ce === !0, I = fe.dataReady;
      let re = A(w, Xe);
      ue(i.TEXTURE_CUBE_MAP, w);
      let X;
      if (it) {
        he && We && t.texStorage2D(i.TEXTURE_CUBE_MAP, re, B, Xe.width, Xe.height);
        for (let te = 0; te < 6; te++) {
          X = Pe[te].mipmaps;
          for (let xe = 0; xe < X.length; xe++) {
            const ge = X[xe];
            w.format !== Gt ? $e !== null ? he ? I && t.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe, 0, 0, ge.width, ge.height, $e, ge.data) : t.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe, B, ge.width, ge.height, 0, ge.data) : console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()") : he ? I && t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe, 0, 0, ge.width, ge.height, $e, Ce, ge.data) : t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe, B, ge.width, ge.height, 0, $e, Ce, ge.data);
          }
        }
      } else {
        if (X = w.mipmaps, he && We) {
          X.length > 0 && re++;
          const te = De(Pe[0]);
          t.texStorage2D(i.TEXTURE_CUBE_MAP, re, B, te.width, te.height);
        }
        for (let te = 0; te < 6; te++)
          if (me) {
            he ? I && t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, 0, 0, 0, Pe[te].width, Pe[te].height, $e, Ce, Pe[te].data) : t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, 0, B, Pe[te].width, Pe[te].height, 0, $e, Ce, Pe[te].data);
            for (let xe = 0; xe < X.length; xe++) {
              const Ue = X[xe].image[te].image;
              he ? I && t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe + 1, 0, 0, Ue.width, Ue.height, $e, Ce, Ue.data) : t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe + 1, B, Ue.width, Ue.height, 0, $e, Ce, Ue.data);
            }
          } else {
            he ? I && t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, 0, 0, 0, $e, Ce, Pe[te]) : t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, 0, B, $e, Ce, Pe[te]);
            for (let xe = 0; xe < X.length; xe++) {
              const ge = X[xe];
              he ? I && t.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe + 1, 0, 0, $e, Ce, ge.image[te]) : t.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X + te, xe + 1, B, $e, Ce, ge.image[te]);
            }
          }
      }
      p(w) && f(i.TEXTURE_CUBE_MAP), ae.__version = fe.version, w.onUpdate && w.onUpdate(w);
    }
    P.__version = w.version;
  }
  function Y(P, w, j, ce, fe, ae) {
    const Ie = s.convert(j.format, j.colorSpace), ye = s.convert(j.type), Re = v(j.internalFormat, Ie, ye, j.colorSpace), it = n.get(w), me = n.get(j);
    if (me.__renderTarget = w, !it.__hasExternalTextures) {
      const Pe = Math.max(1, w.width >> ae), Xe = Math.max(1, w.height >> ae);
      fe === i.TEXTURE_3D || fe === i.TEXTURE_2D_ARRAY ? t.texImage3D(fe, ae, Re, Pe, Xe, w.depth, 0, Ie, ye, null) : t.texImage2D(fe, ae, Re, Pe, Xe, 0, Ie, ye, null);
    }
    t.bindFramebuffer(i.FRAMEBUFFER, P), Ne(w) ? a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, ce, fe, me.__webglTexture, 0, je(w)) : (fe === i.TEXTURE_2D || fe >= i.TEXTURE_CUBE_MAP_POSITIVE_X && fe <= i.TEXTURE_CUBE_MAP_NEGATIVE_Z) && i.framebufferTexture2D(i.FRAMEBUFFER, ce, fe, me.__webglTexture, ae), t.bindFramebuffer(i.FRAMEBUFFER, null);
  }
  function Z(P, w, j) {
    if (i.bindRenderbuffer(i.RENDERBUFFER, P), w.depthBuffer) {
      const ce = w.depthTexture, fe = ce && ce.isDepthTexture ? ce.type : null, ae = b(w.stencilBuffer, fe), Ie = w.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, ye = je(w);
      Ne(w) ? a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER, ye, ae, w.width, w.height) : j ? i.renderbufferStorageMultisample(i.RENDERBUFFER, ye, ae, w.width, w.height) : i.renderbufferStorage(i.RENDERBUFFER, ae, w.width, w.height), i.framebufferRenderbuffer(i.FRAMEBUFFER, Ie, i.RENDERBUFFER, P);
    } else {
      const ce = w.textures;
      for (let fe = 0; fe < ce.length; fe++) {
        const ae = ce[fe], Ie = s.convert(ae.format, ae.colorSpace), ye = s.convert(ae.type), Re = v(ae.internalFormat, Ie, ye, ae.colorSpace), it = je(w);
        j && Ne(w) === !1 ? i.renderbufferStorageMultisample(i.RENDERBUFFER, it, Re, w.width, w.height) : Ne(w) ? a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER, it, Re, w.width, w.height) : i.renderbufferStorage(i.RENDERBUFFER, Re, w.width, w.height);
      }
    }
    i.bindRenderbuffer(i.RENDERBUFFER, null);
  }
  function de(P, w) {
    if (w && w.isWebGLCubeRenderTarget) throw new Error("Depth Texture with cube render targets is not supported");
    if (t.bindFramebuffer(i.FRAMEBUFFER, P), !(w.depthTexture && w.depthTexture.isDepthTexture))
      throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");
    const ce = n.get(w.depthTexture);
    ce.__renderTarget = w, (!ce.__webglTexture || w.depthTexture.image.width !== w.width || w.depthTexture.image.height !== w.height) && (w.depthTexture.image.width = w.width, w.depthTexture.image.height = w.height, w.depthTexture.needsUpdate = !0), ne(w.depthTexture, 0);
    const fe = ce.__webglTexture, ae = je(w);
    if (w.depthTexture.format === qi)
      Ne(w) ? a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, i.DEPTH_ATTACHMENT, i.TEXTURE_2D, fe, 0, ae) : i.framebufferTexture2D(i.FRAMEBUFFER, i.DEPTH_ATTACHMENT, i.TEXTURE_2D, fe, 0);
    else if (w.depthTexture.format === Qi)
      Ne(w) ? a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER, i.DEPTH_STENCIL_ATTACHMENT, i.TEXTURE_2D, fe, 0, ae) : i.framebufferTexture2D(i.FRAMEBUFFER, i.DEPTH_STENCIL_ATTACHMENT, i.TEXTURE_2D, fe, 0);
    else
      throw new Error("Unknown depthTexture format");
  }
  function we(P) {
    const w = n.get(P), j = P.isWebGLCubeRenderTarget === !0;
    if (w.__boundDepthTexture !== P.depthTexture) {
      const ce = P.depthTexture;
      if (w.__depthDisposeCallback && w.__depthDisposeCallback(), ce) {
        const fe = () => {
          delete w.__boundDepthTexture, delete w.__depthDisposeCallback, ce.removeEventListener("dispose", fe);
        };
        ce.addEventListener("dispose", fe), w.__depthDisposeCallback = fe;
      }
      w.__boundDepthTexture = ce;
    }
    if (P.depthTexture && !w.__autoAllocateDepthBuffer) {
      if (j) throw new Error("target.depthTexture not supported in Cube render targets");
      de(w.__webglFramebuffer, P);
    } else if (j) {
      w.__webglDepthbuffer = [];
      for (let ce = 0; ce < 6; ce++)
        if (t.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer[ce]), w.__webglDepthbuffer[ce] === void 0)
          w.__webglDepthbuffer[ce] = i.createRenderbuffer(), Z(w.__webglDepthbuffer[ce], P, !1);
        else {
          const fe = P.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, ae = w.__webglDepthbuffer[ce];
          i.bindRenderbuffer(i.RENDERBUFFER, ae), i.framebufferRenderbuffer(i.FRAMEBUFFER, fe, i.RENDERBUFFER, ae);
        }
    } else if (t.bindFramebuffer(i.FRAMEBUFFER, w.__webglFramebuffer), w.__webglDepthbuffer === void 0)
      w.__webglDepthbuffer = i.createRenderbuffer(), Z(w.__webglDepthbuffer, P, !1);
    else {
      const ce = P.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, fe = w.__webglDepthbuffer;
      i.bindRenderbuffer(i.RENDERBUFFER, fe), i.framebufferRenderbuffer(i.FRAMEBUFFER, ce, i.RENDERBUFFER, fe);
    }
    t.bindFramebuffer(i.FRAMEBUFFER, null);
  }
  function Me(P, w, j) {
    const ce = n.get(P);
    w !== void 0 && Y(ce.__webglFramebuffer, P, P.texture, i.COLOR_ATTACHMENT0, i.TEXTURE_2D, 0), j !== void 0 && we(P);
  }
  function Se(P) {
    const w = P.texture, j = n.get(P), ce = n.get(w);
    P.addEventListener("dispose", T);
    const fe = P.textures, ae = P.isWebGLCubeRenderTarget === !0, Ie = fe.length > 1;
    if (Ie || (ce.__webglTexture === void 0 && (ce.__webglTexture = i.createTexture()), ce.__version = w.version, r.memory.textures++), ae) {
      j.__webglFramebuffer = [];
      for (let ye = 0; ye < 6; ye++)
        if (w.mipmaps && w.mipmaps.length > 0) {
          j.__webglFramebuffer[ye] = [];
          for (let Re = 0; Re < w.mipmaps.length; Re++)
            j.__webglFramebuffer[ye][Re] = i.createFramebuffer();
        } else
          j.__webglFramebuffer[ye] = i.createFramebuffer();
    } else {
      if (w.mipmaps && w.mipmaps.length > 0) {
        j.__webglFramebuffer = [];
        for (let ye = 0; ye < w.mipmaps.length; ye++)
          j.__webglFramebuffer[ye] = i.createFramebuffer();
      } else
        j.__webglFramebuffer = i.createFramebuffer();
      if (Ie)
        for (let ye = 0, Re = fe.length; ye < Re; ye++) {
          const it = n.get(fe[ye]);
          it.__webglTexture === void 0 && (it.__webglTexture = i.createTexture(), r.memory.textures++);
        }
      if (P.samples > 0 && Ne(P) === !1) {
        j.__webglMultisampledFramebuffer = i.createFramebuffer(), j.__webglColorRenderbuffer = [], t.bindFramebuffer(i.FRAMEBUFFER, j.__webglMultisampledFramebuffer);
        for (let ye = 0; ye < fe.length; ye++) {
          const Re = fe[ye];
          j.__webglColorRenderbuffer[ye] = i.createRenderbuffer(), i.bindRenderbuffer(i.RENDERBUFFER, j.__webglColorRenderbuffer[ye]);
          const it = s.convert(Re.format, Re.colorSpace), me = s.convert(Re.type), Pe = v(Re.internalFormat, it, me, Re.colorSpace, P.isXRRenderTarget === !0), Xe = je(P);
          i.renderbufferStorageMultisample(i.RENDERBUFFER, Xe, Pe, P.width, P.height), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + ye, i.RENDERBUFFER, j.__webglColorRenderbuffer[ye]);
        }
        i.bindRenderbuffer(i.RENDERBUFFER, null), P.depthBuffer && (j.__webglDepthRenderbuffer = i.createRenderbuffer(), Z(j.__webglDepthRenderbuffer, P, !0)), t.bindFramebuffer(i.FRAMEBUFFER, null);
      }
    }
    if (ae) {
      t.bindTexture(i.TEXTURE_CUBE_MAP, ce.__webglTexture), ue(i.TEXTURE_CUBE_MAP, w);
      for (let ye = 0; ye < 6; ye++)
        if (w.mipmaps && w.mipmaps.length > 0)
          for (let Re = 0; Re < w.mipmaps.length; Re++)
            Y(j.__webglFramebuffer[ye][Re], P, w, i.COLOR_ATTACHMENT0, i.TEXTURE_CUBE_MAP_POSITIVE_X + ye, Re);
        else
          Y(j.__webglFramebuffer[ye], P, w, i.COLOR_ATTACHMENT0, i.TEXTURE_CUBE_MAP_POSITIVE_X + ye, 0);
      p(w) && f(i.TEXTURE_CUBE_MAP), t.unbindTexture();
    } else if (Ie) {
      for (let ye = 0, Re = fe.length; ye < Re; ye++) {
        const it = fe[ye], me = n.get(it);
        t.bindTexture(i.TEXTURE_2D, me.__webglTexture), ue(i.TEXTURE_2D, it), Y(j.__webglFramebuffer, P, it, i.COLOR_ATTACHMENT0 + ye, i.TEXTURE_2D, 0), p(it) && f(i.TEXTURE_2D);
      }
      t.unbindTexture();
    } else {
      let ye = i.TEXTURE_2D;
      if ((P.isWebGL3DRenderTarget || P.isWebGLArrayRenderTarget) && (ye = P.isWebGL3DRenderTarget ? i.TEXTURE_3D : i.TEXTURE_2D_ARRAY), t.bindTexture(ye, ce.__webglTexture), ue(ye, w), w.mipmaps && w.mipmaps.length > 0)
        for (let Re = 0; Re < w.mipmaps.length; Re++)
          Y(j.__webglFramebuffer[Re], P, w, i.COLOR_ATTACHMENT0, ye, Re);
      else
        Y(j.__webglFramebuffer, P, w, i.COLOR_ATTACHMENT0, ye, 0);
      p(w) && f(ye), t.unbindTexture();
    }
    P.depthBuffer && we(P);
  }
  function Te(P) {
    const w = P.textures;
    for (let j = 0, ce = w.length; j < ce; j++) {
      const fe = w[j];
      if (p(fe)) {
        const ae = y(P), Ie = n.get(fe).__webglTexture;
        t.bindTexture(ae, Ie), f(ae), t.unbindTexture();
      }
    }
  }
  const Je = [], U = [];
  function gt(P) {
    if (P.samples > 0) {
      if (Ne(P) === !1) {
        const w = P.textures, j = P.width, ce = P.height;
        let fe = i.COLOR_BUFFER_BIT;
        const ae = P.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT, Ie = n.get(P), ye = w.length > 1;
        if (ye)
          for (let Re = 0; Re < w.length; Re++)
            t.bindFramebuffer(i.FRAMEBUFFER, Ie.__webglMultisampledFramebuffer), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Re, i.RENDERBUFFER, null), t.bindFramebuffer(i.FRAMEBUFFER, Ie.__webglFramebuffer), i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Re, i.TEXTURE_2D, null, 0);
        t.bindFramebuffer(i.READ_FRAMEBUFFER, Ie.__webglMultisampledFramebuffer), t.bindFramebuffer(i.DRAW_FRAMEBUFFER, Ie.__webglFramebuffer);
        for (let Re = 0; Re < w.length; Re++) {
          if (P.resolveDepthBuffer && (P.depthBuffer && (fe |= i.DEPTH_BUFFER_BIT), P.stencilBuffer && P.resolveStencilBuffer && (fe |= i.STENCIL_BUFFER_BIT)), ye) {
            i.framebufferRenderbuffer(i.READ_FRAMEBUFFER, i.COLOR_ATTACHMENT0, i.RENDERBUFFER, Ie.__webglColorRenderbuffer[Re]);
            const it = n.get(w[Re]).__webglTexture;
            i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0, i.TEXTURE_2D, it, 0);
          }
          i.blitFramebuffer(0, 0, j, ce, 0, 0, j, ce, fe, i.NEAREST), l === !0 && (Je.length = 0, U.length = 0, Je.push(i.COLOR_ATTACHMENT0 + Re), P.depthBuffer && P.resolveDepthBuffer === !1 && (Je.push(ae), U.push(ae), i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER, U)), i.invalidateFramebuffer(i.READ_FRAMEBUFFER, Je));
        }
        if (t.bindFramebuffer(i.READ_FRAMEBUFFER, null), t.bindFramebuffer(i.DRAW_FRAMEBUFFER, null), ye)
          for (let Re = 0; Re < w.length; Re++) {
            t.bindFramebuffer(i.FRAMEBUFFER, Ie.__webglMultisampledFramebuffer), i.framebufferRenderbuffer(i.FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Re, i.RENDERBUFFER, Ie.__webglColorRenderbuffer[Re]);
            const it = n.get(w[Re]).__webglTexture;
            t.bindFramebuffer(i.FRAMEBUFFER, Ie.__webglFramebuffer), i.framebufferTexture2D(i.DRAW_FRAMEBUFFER, i.COLOR_ATTACHMENT0 + Re, i.TEXTURE_2D, it, 0);
          }
        t.bindFramebuffer(i.DRAW_FRAMEBUFFER, Ie.__webglMultisampledFramebuffer);
      } else if (P.depthBuffer && P.resolveDepthBuffer === !1 && l) {
        const w = P.stencilBuffer ? i.DEPTH_STENCIL_ATTACHMENT : i.DEPTH_ATTACHMENT;
        i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER, [w]);
      }
    }
  }
  function je(P) {
    return Math.min(o.maxSamples, P.samples);
  }
  function Ne(P) {
    const w = n.get(P);
    return P.samples > 0 && e.has("WEBGL_multisampled_render_to_texture") === !0 && w.__useRenderToTexture !== !1;
  }
  function le(P) {
    const w = r.render.frame;
    h.get(P) !== w && (h.set(P, w), P.update());
  }
  function tt(P, w) {
    const j = P.colorSpace, ce = P.format, fe = P.type;
    return P.isCompressedTexture === !0 || P.isVideoTexture === !0 || j !== to && j !== Gn && (st.getTransfer(j) === dt ? (ce !== Gt || fe !== gn) && console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.") : console.error("THREE.WebGLTextures: Unsupported texture color space:", j)), w;
  }
  function De(P) {
    return typeof HTMLImageElement < "u" && P instanceof HTMLImageElement ? (c.width = P.naturalWidth || P.width, c.height = P.naturalHeight || P.height) : typeof VideoFrame < "u" && P instanceof VideoFrame ? (c.width = P.displayWidth, c.height = P.displayHeight) : (c.width = P.width, c.height = P.height), c;
  }
  this.allocateTextureUnit = k, this.resetTextureUnits = W, this.setTexture2D = ne, this.setTexture2DArray = O, this.setTexture3D = $, this.setTextureCube = F, this.rebindTextures = Me, this.setupRenderTarget = Se, this.updateRenderTargetMipmap = Te, this.updateMultisampleRenderTarget = gt, this.setupDepthRenderbuffer = we, this.setupFrameBufferTexture = Y, this.useMultisampledRTT = Ne;
}
function sm(i, e) {
  function t(n, o = Gn) {
    let s;
    const r = st.getTransfer(o);
    if (n === gn) return i.UNSIGNED_BYTE;
    if (n === na) return i.UNSIGNED_SHORT_4_4_4_4;
    if (n === ia) return i.UNSIGNED_SHORT_5_5_5_1;
    if (n === fc) return i.UNSIGNED_INT_5_9_9_9_REV;
    if (n === dc) return i.BYTE;
    if (n === uc) return i.SHORT;
    if (n === bo) return i.UNSIGNED_SHORT;
    if (n === ta) return i.INT;
    if (n === di) return i.UNSIGNED_INT;
    if (n === hn) return i.FLOAT;
    if (n === yo) return i.HALF_FLOAT;
    if (n === pc) return i.ALPHA;
    if (n === mc) return i.RGB;
    if (n === Gt) return i.RGBA;
    if (n === gc) return i.LUMINANCE;
    if (n === _c) return i.LUMINANCE_ALPHA;
    if (n === qi) return i.DEPTH_COMPONENT;
    if (n === Qi) return i.DEPTH_STENCIL;
    if (n === xc) return i.RED;
    if (n === oa) return i.RED_INTEGER;
    if (n === bc) return i.RG;
    if (n === sa) return i.RG_INTEGER;
    if (n === ra) return i.RGBA_INTEGER;
    if (n === Ko || n === Jo || n === Qo || n === es)
      if (r === dt)
        if (s = e.get("WEBGL_compressed_texture_s3tc_srgb"), s !== null) {
          if (n === Ko) return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;
          if (n === Jo) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;
          if (n === Qo) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;
          if (n === es) return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
        } else
          return null;
      else if (s = e.get("WEBGL_compressed_texture_s3tc"), s !== null) {
        if (n === Ko) return s.COMPRESSED_RGB_S3TC_DXT1_EXT;
        if (n === Jo) return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;
        if (n === Qo) return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;
        if (n === es) return s.COMPRESSED_RGBA_S3TC_DXT5_EXT;
      } else
        return null;
    if (n === yr || n === Mr || n === Sr || n === wr)
      if (s = e.get("WEBGL_compressed_texture_pvrtc"), s !== null) {
        if (n === yr) return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;
        if (n === Mr) return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;
        if (n === Sr) return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;
        if (n === wr) return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG;
      } else
        return null;
    if (n === Er || n === Tr || n === Ar)
      if (s = e.get("WEBGL_compressed_texture_etc"), s !== null) {
        if (n === Er || n === Tr) return r === dt ? s.COMPRESSED_SRGB8_ETC2 : s.COMPRESSED_RGB8_ETC2;
        if (n === Ar) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC : s.COMPRESSED_RGBA8_ETC2_EAC;
      } else
        return null;
    if (n === Rr || n === Cr || n === Pr || n === Lr || n === Dr || n === Ir || n === Ur || n === Nr || n === Or || n === kr || n === Fr || n === zr || n === Hr || n === Vr)
      if (s = e.get("WEBGL_compressed_texture_astc"), s !== null) {
        if (n === Rr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : s.COMPRESSED_RGBA_ASTC_4x4_KHR;
        if (n === Cr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR : s.COMPRESSED_RGBA_ASTC_5x4_KHR;
        if (n === Pr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR : s.COMPRESSED_RGBA_ASTC_5x5_KHR;
        if (n === Lr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR : s.COMPRESSED_RGBA_ASTC_6x5_KHR;
        if (n === Dr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR : s.COMPRESSED_RGBA_ASTC_6x6_KHR;
        if (n === Ir) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR : s.COMPRESSED_RGBA_ASTC_8x5_KHR;
        if (n === Ur) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR : s.COMPRESSED_RGBA_ASTC_8x6_KHR;
        if (n === Nr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR : s.COMPRESSED_RGBA_ASTC_8x8_KHR;
        if (n === Or) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR : s.COMPRESSED_RGBA_ASTC_10x5_KHR;
        if (n === kr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR : s.COMPRESSED_RGBA_ASTC_10x6_KHR;
        if (n === Fr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR : s.COMPRESSED_RGBA_ASTC_10x8_KHR;
        if (n === zr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR : s.COMPRESSED_RGBA_ASTC_10x10_KHR;
        if (n === Hr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR : s.COMPRESSED_RGBA_ASTC_12x10_KHR;
        if (n === Vr) return r === dt ? s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR : s.COMPRESSED_RGBA_ASTC_12x12_KHR;
      } else
        return null;
    if (n === ts || n === Gr || n === Wr)
      if (s = e.get("EXT_texture_compression_bptc"), s !== null) {
        if (n === ts) return r === dt ? s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : s.COMPRESSED_RGBA_BPTC_UNORM_EXT;
        if (n === Gr) return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;
        if (n === Wr) return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT;
      } else
        return null;
    if (n === vc || n === Xr || n === qr || n === $r)
      if (s = e.get("EXT_texture_compression_rgtc"), s !== null) {
        if (n === ts) return s.COMPRESSED_RED_RGTC1_EXT;
        if (n === Xr) return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;
        if (n === qr) return s.COMPRESSED_RED_GREEN_RGTC2_EXT;
        if (n === $r) return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT;
      } else
        return null;
    return n === Ji ? i.UNSIGNED_INT_24_8 : i[n] !== void 0 ? i[n] : null;
  }
  return { convert: t };
}
class rm extends Yt {
  constructor(e = []) {
    super(), this.isArrayCamera = !0, this.cameras = e;
  }
}
class zi extends Pt {
  constructor() {
    super(), this.isGroup = !0, this.type = "Group";
  }
}
const am = { type: "move" };
class js {
  constructor() {
    this._targetRay = null, this._grip = null, this._hand = null;
  }
  getHandSpace() {
    return this._hand === null && (this._hand = new zi(), this._hand.matrixAutoUpdate = !1, this._hand.visible = !1, this._hand.joints = {}, this._hand.inputState = { pinching: !1 }), this._hand;
  }
  getTargetRaySpace() {
    return this._targetRay === null && (this._targetRay = new zi(), this._targetRay.matrixAutoUpdate = !1, this._targetRay.visible = !1, this._targetRay.hasLinearVelocity = !1, this._targetRay.linearVelocity = new V(), this._targetRay.hasAngularVelocity = !1, this._targetRay.angularVelocity = new V()), this._targetRay;
  }
  getGripSpace() {
    return this._grip === null && (this._grip = new zi(), this._grip.matrixAutoUpdate = !1, this._grip.visible = !1, this._grip.hasLinearVelocity = !1, this._grip.linearVelocity = new V(), this._grip.hasAngularVelocity = !1, this._grip.angularVelocity = new V()), this._grip;
  }
  dispatchEvent(e) {
    return this._targetRay !== null && this._targetRay.dispatchEvent(e), this._grip !== null && this._grip.dispatchEvent(e), this._hand !== null && this._hand.dispatchEvent(e), this;
  }
  connect(e) {
    if (e && e.hand) {
      const t = this._hand;
      if (t)
        for (const n of e.hand.values())
          this._getHandJoint(t, n);
    }
    return this.dispatchEvent({ type: "connected", data: e }), this;
  }
  disconnect(e) {
    return this.dispatchEvent({ type: "disconnected", data: e }), this._targetRay !== null && (this._targetRay.visible = !1), this._grip !== null && (this._grip.visible = !1), this._hand !== null && (this._hand.visible = !1), this;
  }
  update(e, t, n) {
    let o = null, s = null, r = null;
    const a = this._targetRay, l = this._grip, c = this._hand;
    if (e && t.session.visibilityState !== "visible-blurred") {
      if (c && e.hand) {
        r = !0;
        for (const g of e.hand.values()) {
          const p = t.getJointPose(g, n), f = this._getHandJoint(c, g);
          p !== null && (f.matrix.fromArray(p.transform.matrix), f.matrix.decompose(f.position, f.rotation, f.scale), f.matrixWorldNeedsUpdate = !0, f.jointRadius = p.radius), f.visible = p !== null;
        }
        const h = c.joints["index-finger-tip"], d = c.joints["thumb-tip"], u = h.position.distanceTo(d.position), m = 0.02, _ = 5e-3;
        c.inputState.pinching && u > m + _ ? (c.inputState.pinching = !1, this.dispatchEvent({
          type: "pinchend",
          handedness: e.handedness,
          target: this
        })) : !c.inputState.pinching && u <= m - _ && (c.inputState.pinching = !0, this.dispatchEvent({
          type: "pinchstart",
          handedness: e.handedness,
          target: this
        }));
      } else
        l !== null && e.gripSpace && (s = t.getPose(e.gripSpace, n), s !== null && (l.matrix.fromArray(s.transform.matrix), l.matrix.decompose(l.position, l.rotation, l.scale), l.matrixWorldNeedsUpdate = !0, s.linearVelocity ? (l.hasLinearVelocity = !0, l.linearVelocity.copy(s.linearVelocity)) : l.hasLinearVelocity = !1, s.angularVelocity ? (l.hasAngularVelocity = !0, l.angularVelocity.copy(s.angularVelocity)) : l.hasAngularVelocity = !1));
      a !== null && (o = t.getPose(e.targetRaySpace, n), o === null && s !== null && (o = s), o !== null && (a.matrix.fromArray(o.transform.matrix), a.matrix.decompose(a.position, a.rotation, a.scale), a.matrixWorldNeedsUpdate = !0, o.linearVelocity ? (a.hasLinearVelocity = !0, a.linearVelocity.copy(o.linearVelocity)) : a.hasLinearVelocity = !1, o.angularVelocity ? (a.hasAngularVelocity = !0, a.angularVelocity.copy(o.angularVelocity)) : a.hasAngularVelocity = !1, this.dispatchEvent(am)));
    }
    return a !== null && (a.visible = o !== null), l !== null && (l.visible = s !== null), c !== null && (c.visible = r !== null), this;
  }
  // private method
  _getHandJoint(e, t) {
    if (e.joints[t.jointName] === void 0) {
      const n = new zi();
      n.matrixAutoUpdate = !1, n.visible = !1, e.joints[t.jointName] = n, e.add(n);
    }
    return e.joints[t.jointName];
  }
}
const lm = `
void main() {

	gl_Position = vec4( position, 1.0 );

}`, cm = `
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;
class hm {
  constructor() {
    this.texture = null, this.mesh = null, this.depthNear = 0, this.depthFar = 0;
  }
  init(e, t, n) {
    if (this.texture === null) {
      const o = new Ct(), s = e.properties.get(o);
      s.__webglTexture = t.texture, (t.depthNear != n.depthNear || t.depthFar != n.depthFar) && (this.depthNear = t.depthNear, this.depthFar = t.depthFar), this.texture = o;
    }
  }
  getMesh(e) {
    if (this.texture !== null && this.mesh === null) {
      const t = e.cameras[0].viewport, n = new Yn({
        vertexShader: lm,
        fragmentShader: cm,
        uniforms: {
          depthColor: { value: this.texture },
          depthWidth: { value: t.z },
          depthHeight: { value: t.w }
        }
      });
      this.mesh = new mt(new ms(20, 20), n);
    }
    return this.mesh;
  }
  reset() {
    this.texture = null, this.mesh = null;
  }
  getDepthTexture() {
    return this.texture;
  }
}
class dm extends gi {
  constructor(e, t) {
    super();
    const n = this;
    let o = null, s = 1, r = null, a = "local-floor", l = 1, c = null, h = null, d = null, u = null, m = null, _ = null;
    const g = new hm(), p = t.getContextAttributes();
    let f = null, y = null;
    const v = [], b = [], A = new Ye();
    let E = null;
    const T = new Yt();
    T.viewport = new ft();
    const C = new Yt();
    C.viewport = new ft();
    const S = [T, C], M = new rm();
    let D = null, W = null;
    this.cameraAutoUpdate = !0, this.enabled = !1, this.isPresenting = !1, this.getController = function(G) {
      let N = v[G];
      return N === void 0 && (N = new js(), v[G] = N), N.getTargetRaySpace();
    }, this.getControllerGrip = function(G) {
      let N = v[G];
      return N === void 0 && (N = new js(), v[G] = N), N.getGripSpace();
    }, this.getHand = function(G) {
      let N = v[G];
      return N === void 0 && (N = new js(), v[G] = N), N.getHandSpace();
    };
    function k(G) {
      const N = b.indexOf(G.inputSource);
      if (N === -1)
        return;
      const Y = v[N];
      Y !== void 0 && (Y.update(G.inputSource, G.frame, c || r), Y.dispatchEvent({ type: G.type, data: G.inputSource }));
    }
    function q() {
      o.removeEventListener("select", k), o.removeEventListener("selectstart", k), o.removeEventListener("selectend", k), o.removeEventListener("squeeze", k), o.removeEventListener("squeezestart", k), o.removeEventListener("squeezeend", k), o.removeEventListener("end", q), o.removeEventListener("inputsourceschange", ne);
      for (let G = 0; G < v.length; G++) {
        const N = b[G];
        N !== null && (b[G] = null, v[G].disconnect(N));
      }
      D = null, W = null, g.reset(), e.setRenderTarget(f), m = null, u = null, d = null, o = null, y = null, _e.stop(), n.isPresenting = !1, e.setPixelRatio(E), e.setSize(A.width, A.height, !1), n.dispatchEvent({ type: "sessionend" });
    }
    this.setFramebufferScaleFactor = function(G) {
      s = G, n.isPresenting === !0 && console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.");
    }, this.setReferenceSpaceType = function(G) {
      a = G, n.isPresenting === !0 && console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.");
    }, this.getReferenceSpace = function() {
      return c || r;
    }, this.setReferenceSpace = function(G) {
      c = G;
    }, this.getBaseLayer = function() {
      return u !== null ? u : m;
    }, this.getBinding = function() {
      return d;
    }, this.getFrame = function() {
      return _;
    }, this.getSession = function() {
      return o;
    }, this.setSession = async function(G) {
      if (o = G, o !== null) {
        if (f = e.getRenderTarget(), o.addEventListener("select", k), o.addEventListener("selectstart", k), o.addEventListener("selectend", k), o.addEventListener("squeeze", k), o.addEventListener("squeezestart", k), o.addEventListener("squeezeend", k), o.addEventListener("end", q), o.addEventListener("inputsourceschange", ne), p.xrCompatible !== !0 && await t.makeXRCompatible(), E = e.getPixelRatio(), e.getSize(A), o.renderState.layers === void 0) {
          const N = {
            antialias: p.antialias,
            alpha: !0,
            depth: p.depth,
            stencil: p.stencil,
            framebufferScaleFactor: s
          };
          m = new XRWebGLLayer(o, t, N), o.updateRenderState({ baseLayer: m }), e.setPixelRatio(1), e.setSize(m.framebufferWidth, m.framebufferHeight, !1), y = new ui(
            m.framebufferWidth,
            m.framebufferHeight,
            {
              format: Gt,
              type: gn,
              colorSpace: e.outputColorSpace,
              stencilBuffer: p.stencil
            }
          );
        } else {
          let N = null, Y = null, Z = null;
          p.depth && (Z = p.stencil ? t.DEPTH24_STENCIL8 : t.DEPTH_COMPONENT24, N = p.stencil ? Qi : qi, Y = p.stencil ? Ji : di);
          const de = {
            colorFormat: t.RGBA8,
            depthFormat: Z,
            scaleFactor: s
          };
          d = new XRWebGLBinding(o, t), u = d.createProjectionLayer(de), o.updateRenderState({ layers: [u] }), e.setPixelRatio(1), e.setSize(u.textureWidth, u.textureHeight, !1), y = new ui(
            u.textureWidth,
            u.textureHeight,
            {
              format: Gt,
              type: gn,
              depthTexture: new Oc(u.textureWidth, u.textureHeight, Y, void 0, void 0, void 0, void 0, void 0, void 0, N),
              stencilBuffer: p.stencil,
              colorSpace: e.outputColorSpace,
              samples: p.antialias ? 4 : 0,
              resolveDepthBuffer: u.ignoreDepthValues === !1
            }
          );
        }
        y.isXRRenderTarget = !0, this.setFoveation(l), c = null, r = await o.requestReferenceSpace(a), _e.setContext(o), _e.start(), n.isPresenting = !0, n.dispatchEvent({ type: "sessionstart" });
      }
    }, this.getEnvironmentBlendMode = function() {
      if (o !== null)
        return o.environmentBlendMode;
    }, this.getDepthTexture = function() {
      return g.getDepthTexture();
    };
    function ne(G) {
      for (let N = 0; N < G.removed.length; N++) {
        const Y = G.removed[N], Z = b.indexOf(Y);
        Z >= 0 && (b[Z] = null, v[Z].disconnect(Y));
      }
      for (let N = 0; N < G.added.length; N++) {
        const Y = G.added[N];
        let Z = b.indexOf(Y);
        if (Z === -1) {
          for (let we = 0; we < v.length; we++)
            if (we >= b.length) {
              b.push(Y), Z = we;
              break;
            } else if (b[we] === null) {
              b[we] = Y, Z = we;
              break;
            }
          if (Z === -1) break;
        }
        const de = v[Z];
        de && de.connect(Y);
      }
    }
    const O = new V(), $ = new V();
    function F(G, N, Y) {
      O.setFromMatrixPosition(N.matrixWorld), $.setFromMatrixPosition(Y.matrixWorld);
      const Z = O.distanceTo($), de = N.projectionMatrix.elements, we = Y.projectionMatrix.elements, Me = de[14] / (de[10] - 1), Se = de[14] / (de[10] + 1), Te = (de[9] + 1) / de[5], Je = (de[9] - 1) / de[5], U = (de[8] - 1) / de[0], gt = (we[8] + 1) / we[0], je = Me * U, Ne = Me * gt, le = Z / (-U + gt), tt = le * -U;
      if (N.matrixWorld.decompose(G.position, G.quaternion, G.scale), G.translateX(tt), G.translateZ(le), G.matrixWorld.compose(G.position, G.quaternion, G.scale), G.matrixWorldInverse.copy(G.matrixWorld).invert(), de[10] === -1)
        G.projectionMatrix.copy(N.projectionMatrix), G.projectionMatrixInverse.copy(N.projectionMatrixInverse);
      else {
        const De = Me + le, P = Se + le, w = je - tt, j = Ne + (Z - tt), ce = Te * Se / P * De, fe = Je * Se / P * De;
        G.projectionMatrix.makePerspective(w, j, ce, fe, De, P), G.projectionMatrixInverse.copy(G.projectionMatrix).invert();
      }
    }
    function ie(G, N) {
      N === null ? G.matrixWorld.copy(G.matrix) : G.matrixWorld.multiplyMatrices(N.matrixWorld, G.matrix), G.matrixWorldInverse.copy(G.matrixWorld).invert();
    }
    this.updateCamera = function(G) {
      if (o === null) return;
      let N = G.near, Y = G.far;
      g.texture !== null && (g.depthNear > 0 && (N = g.depthNear), g.depthFar > 0 && (Y = g.depthFar)), M.near = C.near = T.near = N, M.far = C.far = T.far = Y, (D !== M.near || W !== M.far) && (o.updateRenderState({
        depthNear: M.near,
        depthFar: M.far
      }), D = M.near, W = M.far), T.layers.mask = G.layers.mask | 2, C.layers.mask = G.layers.mask | 4, M.layers.mask = T.layers.mask | C.layers.mask;
      const Z = G.parent, de = M.cameras;
      ie(M, Z);
      for (let we = 0; we < de.length; we++)
        ie(de[we], Z);
      de.length === 2 ? F(M, T, C) : M.projectionMatrix.copy(T.projectionMatrix), pe(G, M, Z);
    };
    function pe(G, N, Y) {
      Y === null ? G.matrix.copy(N.matrixWorld) : (G.matrix.copy(Y.matrixWorld), G.matrix.invert(), G.matrix.multiply(N.matrixWorld)), G.matrix.decompose(G.position, G.quaternion, G.scale), G.updateMatrixWorld(!0), G.projectionMatrix.copy(N.projectionMatrix), G.projectionMatrixInverse.copy(N.projectionMatrixInverse), G.isPerspectiveCamera && (G.fov = jr * 2 * Math.atan(1 / G.projectionMatrix.elements[5]), G.zoom = 1);
    }
    this.getCamera = function() {
      return M;
    }, this.getFoveation = function() {
      if (!(u === null && m === null))
        return l;
    }, this.setFoveation = function(G) {
      l = G, u !== null && (u.fixedFoveation = G), m !== null && m.fixedFoveation !== void 0 && (m.fixedFoveation = G);
    }, this.hasDepthSensing = function() {
      return g.texture !== null;
    }, this.getDepthSensingMesh = function() {
      return g.getMesh(M);
    };
    let ee = null;
    function ue(G, N) {
      if (h = N.getViewerPose(c || r), _ = N, h !== null) {
        const Y = h.views;
        m !== null && (e.setRenderTargetFramebuffer(y, m.framebuffer), e.setRenderTarget(y));
        let Z = !1;
        Y.length !== M.cameras.length && (M.cameras.length = 0, Z = !0);
        for (let we = 0; we < Y.length; we++) {
          const Me = Y[we];
          let Se = null;
          if (m !== null)
            Se = m.getViewport(Me);
          else {
            const Je = d.getViewSubImage(u, Me);
            Se = Je.viewport, we === 0 && (e.setRenderTargetTextures(
              y,
              Je.colorTexture,
              u.ignoreDepthValues ? void 0 : Je.depthStencilTexture
            ), e.setRenderTarget(y));
          }
          let Te = S[we];
          Te === void 0 && (Te = new Yt(), Te.layers.enable(we), Te.viewport = new ft(), S[we] = Te), Te.matrix.fromArray(Me.transform.matrix), Te.matrix.decompose(Te.position, Te.quaternion, Te.scale), Te.projectionMatrix.fromArray(Me.projectionMatrix), Te.projectionMatrixInverse.copy(Te.projectionMatrix).invert(), Te.viewport.set(Se.x, Se.y, Se.width, Se.height), we === 0 && (M.matrix.copy(Te.matrix), M.matrix.decompose(M.position, M.quaternion, M.scale)), Z === !0 && M.cameras.push(Te);
        }
        const de = o.enabledFeatures;
        if (de && de.includes("depth-sensing")) {
          const we = d.getDepthInformation(Y[0]);
          we && we.isValid && we.texture && g.init(e, we, o.renderState);
        }
      }
      for (let Y = 0; Y < v.length; Y++) {
        const Z = b[Y], de = v[Y];
        Z !== null && de !== void 0 && de.update(Z, N, c || r);
      }
      ee && ee(G, N), N.detectedPlanes && n.dispatchEvent({ type: "planesdetected", data: N }), _ = null;
    }
    const _e = new Uc();
    _e.setAnimationLoop(ue), this.setAnimationLoop = function(G) {
      ee = G;
    }, this.dispose = function() {
    };
  }
}
const ni = /* @__PURE__ */ new _n(), um = /* @__PURE__ */ new Mt();
function fm(i, e) {
  function t(p, f) {
    p.matrixAutoUpdate === !0 && p.updateMatrix(), f.value.copy(p.matrix);
  }
  function n(p, f) {
    f.color.getRGB(p.fogColor.value, Lc(i)), f.isFog ? (p.fogNear.value = f.near, p.fogFar.value = f.far) : f.isFogExp2 && (p.fogDensity.value = f.density);
  }
  function o(p, f, y, v, b) {
    f.isMeshBasicMaterial || f.isMeshLambertMaterial ? s(p, f) : f.isMeshToonMaterial ? (s(p, f), d(p, f)) : f.isMeshPhongMaterial ? (s(p, f), h(p, f)) : f.isMeshStandardMaterial ? (s(p, f), u(p, f), f.isMeshPhysicalMaterial && m(p, f, b)) : f.isMeshMatcapMaterial ? (s(p, f), _(p, f)) : f.isMeshDepthMaterial ? s(p, f) : f.isMeshDistanceMaterial ? (s(p, f), g(p, f)) : f.isMeshNormalMaterial ? s(p, f) : f.isLineBasicMaterial ? (r(p, f), f.isLineDashedMaterial && a(p, f)) : f.isPointsMaterial ? l(p, f, y, v) : f.isSpriteMaterial ? c(p, f) : f.isShadowMaterial ? (p.color.value.copy(f.color), p.opacity.value = f.opacity) : f.isShaderMaterial && (f.uniformsNeedUpdate = !1);
  }
  function s(p, f) {
    p.opacity.value = f.opacity, f.color && p.diffuse.value.copy(f.color), f.emissive && p.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity), f.map && (p.map.value = f.map, t(f.map, p.mapTransform)), f.alphaMap && (p.alphaMap.value = f.alphaMap, t(f.alphaMap, p.alphaMapTransform)), f.bumpMap && (p.bumpMap.value = f.bumpMap, t(f.bumpMap, p.bumpMapTransform), p.bumpScale.value = f.bumpScale, f.side === Ot && (p.bumpScale.value *= -1)), f.normalMap && (p.normalMap.value = f.normalMap, t(f.normalMap, p.normalMapTransform), p.normalScale.value.copy(f.normalScale), f.side === Ot && p.normalScale.value.negate()), f.displacementMap && (p.displacementMap.value = f.displacementMap, t(f.displacementMap, p.displacementMapTransform), p.displacementScale.value = f.displacementScale, p.displacementBias.value = f.displacementBias), f.emissiveMap && (p.emissiveMap.value = f.emissiveMap, t(f.emissiveMap, p.emissiveMapTransform)), f.specularMap && (p.specularMap.value = f.specularMap, t(f.specularMap, p.specularMapTransform)), f.alphaTest > 0 && (p.alphaTest.value = f.alphaTest);
    const y = e.get(f), v = y.envMap, b = y.envMapRotation;
    v && (p.envMap.value = v, ni.copy(b), ni.x *= -1, ni.y *= -1, ni.z *= -1, v.isCubeTexture && v.isRenderTargetTexture === !1 && (ni.y *= -1, ni.z *= -1), p.envMapRotation.value.setFromMatrix4(um.makeRotationFromEuler(ni)), p.flipEnvMap.value = v.isCubeTexture && v.isRenderTargetTexture === !1 ? -1 : 1, p.reflectivity.value = f.reflectivity, p.ior.value = f.ior, p.refractionRatio.value = f.refractionRatio), f.lightMap && (p.lightMap.value = f.lightMap, p.lightMapIntensity.value = f.lightMapIntensity, t(f.lightMap, p.lightMapTransform)), f.aoMap && (p.aoMap.value = f.aoMap, p.aoMapIntensity.value = f.aoMapIntensity, t(f.aoMap, p.aoMapTransform));
  }
  function r(p, f) {
    p.diffuse.value.copy(f.color), p.opacity.value = f.opacity, f.map && (p.map.value = f.map, t(f.map, p.mapTransform));
  }
  function a(p, f) {
    p.dashSize.value = f.dashSize, p.totalSize.value = f.dashSize + f.gapSize, p.scale.value = f.scale;
  }
  function l(p, f, y, v) {
    p.diffuse.value.copy(f.color), p.opacity.value = f.opacity, p.size.value = f.size * y, p.scale.value = v * 0.5, f.map && (p.map.value = f.map, t(f.map, p.uvTransform)), f.alphaMap && (p.alphaMap.value = f.alphaMap, t(f.alphaMap, p.alphaMapTransform)), f.alphaTest > 0 && (p.alphaTest.value = f.alphaTest);
  }
  function c(p, f) {
    p.diffuse.value.copy(f.color), p.opacity.value = f.opacity, p.rotation.value = f.rotation, f.map && (p.map.value = f.map, t(f.map, p.mapTransform)), f.alphaMap && (p.alphaMap.value = f.alphaMap, t(f.alphaMap, p.alphaMapTransform)), f.alphaTest > 0 && (p.alphaTest.value = f.alphaTest);
  }
  function h(p, f) {
    p.specular.value.copy(f.specular), p.shininess.value = Math.max(f.shininess, 1e-4);
  }
  function d(p, f) {
    f.gradientMap && (p.gradientMap.value = f.gradientMap);
  }
  function u(p, f) {
    p.metalness.value = f.metalness, f.metalnessMap && (p.metalnessMap.value = f.metalnessMap, t(f.metalnessMap, p.metalnessMapTransform)), p.roughness.value = f.roughness, f.roughnessMap && (p.roughnessMap.value = f.roughnessMap, t(f.roughnessMap, p.roughnessMapTransform)), f.envMap && (p.envMapIntensity.value = f.envMapIntensity);
  }
  function m(p, f, y) {
    p.ior.value = f.ior, f.sheen > 0 && (p.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen), p.sheenRoughness.value = f.sheenRoughness, f.sheenColorMap && (p.sheenColorMap.value = f.sheenColorMap, t(f.sheenColorMap, p.sheenColorMapTransform)), f.sheenRoughnessMap && (p.sheenRoughnessMap.value = f.sheenRoughnessMap, t(f.sheenRoughnessMap, p.sheenRoughnessMapTransform))), f.clearcoat > 0 && (p.clearcoat.value = f.clearcoat, p.clearcoatRoughness.value = f.clearcoatRoughness, f.clearcoatMap && (p.clearcoatMap.value = f.clearcoatMap, t(f.clearcoatMap, p.clearcoatMapTransform)), f.clearcoatRoughnessMap && (p.clearcoatRoughnessMap.value = f.clearcoatRoughnessMap, t(f.clearcoatRoughnessMap, p.clearcoatRoughnessMapTransform)), f.clearcoatNormalMap && (p.clearcoatNormalMap.value = f.clearcoatNormalMap, t(f.clearcoatNormalMap, p.clearcoatNormalMapTransform), p.clearcoatNormalScale.value.copy(f.clearcoatNormalScale), f.side === Ot && p.clearcoatNormalScale.value.negate())), f.dispersion > 0 && (p.dispersion.value = f.dispersion), f.iridescence > 0 && (p.iridescence.value = f.iridescence, p.iridescenceIOR.value = f.iridescenceIOR, p.iridescenceThicknessMinimum.value = f.iridescenceThicknessRange[0], p.iridescenceThicknessMaximum.value = f.iridescenceThicknessRange[1], f.iridescenceMap && (p.iridescenceMap.value = f.iridescenceMap, t(f.iridescenceMap, p.iridescenceMapTransform)), f.iridescenceThicknessMap && (p.iridescenceThicknessMap.value = f.iridescenceThicknessMap, t(f.iridescenceThicknessMap, p.iridescenceThicknessMapTransform))), f.transmission > 0 && (p.transmission.value = f.transmission, p.transmissionSamplerMap.value = y.texture, p.transmissionSamplerSize.value.set(y.width, y.height), f.transmissionMap && (p.transmissionMap.value = f.transmissionMap, t(f.transmissionMap, p.transmissionMapTransform)), p.thickness.value = f.thickness, f.thicknessMap && (p.thicknessMap.value = f.thicknessMap, t(f.thicknessMap, p.thicknessMapTransform)), p.attenuationDistance.value = f.attenuationDistance, p.attenuationColor.value.copy(f.attenuationColor)), f.anisotropy > 0 && (p.anisotropyVector.value.set(f.anisotropy * Math.cos(f.anisotropyRotation), f.anisotropy * Math.sin(f.anisotropyRotation)), f.anisotropyMap && (p.anisotropyMap.value = f.anisotropyMap, t(f.anisotropyMap, p.anisotropyMapTransform))), p.specularIntensity.value = f.specularIntensity, p.specularColor.value.copy(f.specularColor), f.specularColorMap && (p.specularColorMap.value = f.specularColorMap, t(f.specularColorMap, p.specularColorMapTransform)), f.specularIntensityMap && (p.specularIntensityMap.value = f.specularIntensityMap, t(f.specularIntensityMap, p.specularIntensityMapTransform));
  }
  function _(p, f) {
    f.matcap && (p.matcap.value = f.matcap);
  }
  function g(p, f) {
    const y = e.get(f).light;
    p.referencePosition.value.setFromMatrixPosition(y.matrixWorld), p.nearDistance.value = y.shadow.camera.near, p.farDistance.value = y.shadow.camera.far;
  }
  return {
    refreshFogUniforms: n,
    refreshMaterialUniforms: o
  };
}
function pm(i, e, t, n) {
  let o = {}, s = {}, r = [];
  const a = i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);
  function l(y, v) {
    const b = v.program;
    n.uniformBlockBinding(y, b);
  }
  function c(y, v) {
    let b = o[y.id];
    b === void 0 && (_(y), b = h(y), o[y.id] = b, y.addEventListener("dispose", p));
    const A = v.program;
    n.updateUBOMapping(y, A);
    const E = e.render.frame;
    s[y.id] !== E && (u(y), s[y.id] = E);
  }
  function h(y) {
    const v = d();
    y.__bindingPointIndex = v;
    const b = i.createBuffer(), A = y.__size, E = y.usage;
    return i.bindBuffer(i.UNIFORM_BUFFER, b), i.bufferData(i.UNIFORM_BUFFER, A, E), i.bindBuffer(i.UNIFORM_BUFFER, null), i.bindBufferBase(i.UNIFORM_BUFFER, v, b), b;
  }
  function d() {
    for (let y = 0; y < a; y++)
      if (r.indexOf(y) === -1)
        return r.push(y), y;
    return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."), 0;
  }
  function u(y) {
    const v = o[y.id], b = y.uniforms, A = y.__cache;
    i.bindBuffer(i.UNIFORM_BUFFER, v);
    for (let E = 0, T = b.length; E < T; E++) {
      const C = Array.isArray(b[E]) ? b[E] : [b[E]];
      for (let S = 0, M = C.length; S < M; S++) {
        const D = C[S];
        if (m(D, E, S, A) === !0) {
          const W = D.__offset, k = Array.isArray(D.value) ? D.value : [D.value];
          let q = 0;
          for (let ne = 0; ne < k.length; ne++) {
            const O = k[ne], $ = g(O);
            typeof O == "number" || typeof O == "boolean" ? (D.__data[0] = O, i.bufferSubData(i.UNIFORM_BUFFER, W + q, D.__data)) : O.isMatrix3 ? (D.__data[0] = O.elements[0], D.__data[1] = O.elements[1], D.__data[2] = O.elements[2], D.__data[3] = 0, D.__data[4] = O.elements[3], D.__data[5] = O.elements[4], D.__data[6] = O.elements[5], D.__data[7] = 0, D.__data[8] = O.elements[6], D.__data[9] = O.elements[7], D.__data[10] = O.elements[8], D.__data[11] = 0) : (O.toArray(D.__data, q), q += $.storage / Float32Array.BYTES_PER_ELEMENT);
          }
          i.bufferSubData(i.UNIFORM_BUFFER, W, D.__data);
        }
      }
    }
    i.bindBuffer(i.UNIFORM_BUFFER, null);
  }
  function m(y, v, b, A) {
    const E = y.value, T = v + "_" + b;
    if (A[T] === void 0)
      return typeof E == "number" || typeof E == "boolean" ? A[T] = E : A[T] = E.clone(), !0;
    {
      const C = A[T];
      if (typeof E == "number" || typeof E == "boolean") {
        if (C !== E)
          return A[T] = E, !0;
      } else if (C.equals(E) === !1)
        return C.copy(E), !0;
    }
    return !1;
  }
  function _(y) {
    const v = y.uniforms;
    let b = 0;
    const A = 16;
    for (let T = 0, C = v.length; T < C; T++) {
      const S = Array.isArray(v[T]) ? v[T] : [v[T]];
      for (let M = 0, D = S.length; M < D; M++) {
        const W = S[M], k = Array.isArray(W.value) ? W.value : [W.value];
        for (let q = 0, ne = k.length; q < ne; q++) {
          const O = k[q], $ = g(O), F = b % A, ie = F % $.boundary, pe = F + ie;
          b += ie, pe !== 0 && A - pe < $.storage && (b += A - pe), W.__data = new Float32Array($.storage / Float32Array.BYTES_PER_ELEMENT), W.__offset = b, b += $.storage;
        }
      }
    }
    const E = b % A;
    return E > 0 && (b += A - E), y.__size = b, y.__cache = {}, this;
  }
  function g(y) {
    const v = {
      boundary: 0,
      // bytes
      storage: 0
      // bytes
    };
    return typeof y == "number" || typeof y == "boolean" ? (v.boundary = 4, v.storage = 4) : y.isVector2 ? (v.boundary = 8, v.storage = 8) : y.isVector3 || y.isColor ? (v.boundary = 16, v.storage = 12) : y.isVector4 ? (v.boundary = 16, v.storage = 16) : y.isMatrix3 ? (v.boundary = 48, v.storage = 48) : y.isMatrix4 ? (v.boundary = 64, v.storage = 64) : y.isTexture ? console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group.") : console.warn("THREE.WebGLRenderer: Unsupported uniform value type.", y), v;
  }
  function p(y) {
    const v = y.target;
    v.removeEventListener("dispose", p);
    const b = r.indexOf(v.__bindingPointIndex);
    r.splice(b, 1), i.deleteBuffer(o[v.id]), delete o[v.id], delete s[v.id];
  }
  function f() {
    for (const y in o)
      i.deleteBuffer(o[y]);
    r = [], o = {}, s = {};
  }
  return {
    bind: l,
    update: c,
    dispose: f
  };
}
class mm {
  constructor(e = {}) {
    const {
      canvas: t = ih(),
      context: n = null,
      depth: o = !0,
      stencil: s = !1,
      alpha: r = !1,
      antialias: a = !1,
      premultipliedAlpha: l = !0,
      preserveDrawingBuffer: c = !1,
      powerPreference: h = "default",
      failIfMajorPerformanceCaveat: d = !1,
      reverseDepthBuffer: u = !1
    } = e;
    this.isWebGLRenderer = !0;
    let m;
    if (n !== null) {
      if (typeof WebGLRenderingContext < "u" && n instanceof WebGLRenderingContext)
        throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");
      m = n.getContextAttributes().alpha;
    } else
      m = r;
    const _ = new Uint32Array(4), g = new Int32Array(4);
    let p = null, f = null;
    const y = [], v = [];
    this.domElement = t, this.debug = {
      /**
       * Enables error checking and reporting when shader programs are being compiled
       * @type {boolean}
       */
      checkShaderErrors: !0,
      /**
       * Callback for custom error reporting.
       * @type {?Function}
       */
      onShaderError: null
    }, this.autoClear = !0, this.autoClearColor = !0, this.autoClearDepth = !0, this.autoClearStencil = !0, this.sortObjects = !0, this.clippingPlanes = [], this.localClippingEnabled = !1, this._outputColorSpace = Ut, this.toneMapping = Bn, this.toneMappingExposure = 1;
    const b = this;
    let A = !1, E = 0, T = 0, C = null, S = -1, M = null;
    const D = new ft(), W = new ft();
    let k = null;
    const q = new ot(0);
    let ne = 0, O = t.width, $ = t.height, F = 1, ie = null, pe = null;
    const ee = new ft(0, 0, O, $), ue = new ft(0, 0, O, $);
    let _e = !1;
    const G = new ca();
    let N = !1, Y = !1;
    const Z = new Mt(), de = new Mt(), we = new V(), Me = new ft(), Se = { background: null, fog: null, environment: null, overrideMaterial: null, isScene: !0 };
    let Te = !1;
    function Je() {
      return C === null ? F : 1;
    }
    let U = n;
    function gt(R, z) {
      return t.getContext(R, z);
    }
    try {
      const R = {
        alpha: !0,
        depth: o,
        stencil: s,
        antialias: a,
        premultipliedAlpha: l,
        preserveDrawingBuffer: c,
        powerPreference: h,
        failIfMajorPerformanceCaveat: d
      };
      if ("setAttribute" in t && t.setAttribute("data-engine", "three.js r170"), t.addEventListener("webglcontextlost", te, !1), t.addEventListener("webglcontextrestored", xe, !1), t.addEventListener("webglcontextcreationerror", ge, !1), U === null) {
        const z = "webgl2";
        if (U = gt(z, R), U === null)
          throw gt(z) ? new Error("Error creating WebGL context with your selected attributes.") : new Error("Error creating WebGL context.");
      }
    } catch (R) {
      throw console.error("THREE.WebGLRenderer: " + R.message), R;
    }
    let je, Ne, le, tt, De, P, w, j, ce, fe, ae, Ie, ye, Re, it, me, Pe, Xe, $e, Ce, B, he, We, I;
    function re() {
      je = new yf(U), je.init(), he = new sm(U, je), Ne = new mf(U, je, e, he), le = new nm(U, je), Ne.reverseDepthBuffer && u && le.buffers.depth.setReversed(!0), tt = new wf(U), De = new Gp(), P = new om(U, je, le, De, Ne, he, tt), w = new _f(b), j = new vf(b), ce = new Ph(U), We = new ff(U, ce), fe = new Mf(U, ce, tt, We), ae = new Tf(U, fe, ce, tt), $e = new Ef(U, Ne, P), me = new gf(De), Ie = new Vp(b, w, j, je, Ne, We, me), ye = new fm(b, De), Re = new Xp(), it = new Zp(je), Xe = new uf(b, w, j, le, ae, m, l), Pe = new em(b, ae, Ne), I = new pm(U, tt, Ne, le), Ce = new pf(U, je, tt), B = new Sf(U, je, tt), tt.programs = Ie.programs, b.capabilities = Ne, b.extensions = je, b.properties = De, b.renderLists = Re, b.shadowMap = Pe, b.state = le, b.info = tt;
    }
    re();
    const X = new dm(b, U);
    this.xr = X, this.getContext = function() {
      return U;
    }, this.getContextAttributes = function() {
      return U.getContextAttributes();
    }, this.forceContextLoss = function() {
      const R = je.get("WEBGL_lose_context");
      R && R.loseContext();
    }, this.forceContextRestore = function() {
      const R = je.get("WEBGL_lose_context");
      R && R.restoreContext();
    }, this.getPixelRatio = function() {
      return F;
    }, this.setPixelRatio = function(R) {
      R !== void 0 && (F = R, this.setSize(O, $, !1));
    }, this.getSize = function(R) {
      return R.set(O, $);
    }, this.setSize = function(R, z, K = !0) {
      if (X.isPresenting) {
        console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");
        return;
      }
      O = R, $ = z, t.width = Math.floor(R * F), t.height = Math.floor(z * F), K === !0 && (t.style.width = R + "px", t.style.height = z + "px"), this.setViewport(0, 0, R, z);
    }, this.getDrawingBufferSize = function(R) {
      return R.set(O * F, $ * F).floor();
    }, this.setDrawingBufferSize = function(R, z, K) {
      O = R, $ = z, F = K, t.width = Math.floor(R * K), t.height = Math.floor(z * K), this.setViewport(0, 0, R, z);
    }, this.getCurrentViewport = function(R) {
      return R.copy(D);
    }, this.getViewport = function(R) {
      return R.copy(ee);
    }, this.setViewport = function(R, z, K, J) {
      R.isVector4 ? ee.set(R.x, R.y, R.z, R.w) : ee.set(R, z, K, J), le.viewport(D.copy(ee).multiplyScalar(F).round());
    }, this.getScissor = function(R) {
      return R.copy(ue);
    }, this.setScissor = function(R, z, K, J) {
      R.isVector4 ? ue.set(R.x, R.y, R.z, R.w) : ue.set(R, z, K, J), le.scissor(W.copy(ue).multiplyScalar(F).round());
    }, this.getScissorTest = function() {
      return _e;
    }, this.setScissorTest = function(R) {
      le.setScissorTest(_e = R);
    }, this.setOpaqueSort = function(R) {
      ie = R;
    }, this.setTransparentSort = function(R) {
      pe = R;
    }, this.getClearColor = function(R) {
      return R.copy(Xe.getClearColor());
    }, this.setClearColor = function() {
      Xe.setClearColor.apply(Xe, arguments);
    }, this.getClearAlpha = function() {
      return Xe.getClearAlpha();
    }, this.setClearAlpha = function() {
      Xe.setClearAlpha.apply(Xe, arguments);
    }, this.clear = function(R = !0, z = !0, K = !0) {
      let J = 0;
      if (R) {
        let H = !1;
        if (C !== null) {
          const be = C.texture.format;
          H = be === ra || be === sa || be === oa;
        }
        if (H) {
          const be = C.texture.type, Ae = be === gn || be === di || be === bo || be === Ji || be === na || be === ia, Oe = Xe.getClearColor(), ke = Xe.getClearAlpha(), Be = Oe.r, Ze = Oe.g, Fe = Oe.b;
          Ae ? (_[0] = Be, _[1] = Ze, _[2] = Fe, _[3] = ke, U.clearBufferuiv(U.COLOR, 0, _)) : (g[0] = Be, g[1] = Ze, g[2] = Fe, g[3] = ke, U.clearBufferiv(U.COLOR, 0, g));
        } else
          J |= U.COLOR_BUFFER_BIT;
      }
      z && (J |= U.DEPTH_BUFFER_BIT), K && (J |= U.STENCIL_BUFFER_BIT, this.state.buffers.stencil.setMask(4294967295)), U.clear(J);
    }, this.clearColor = function() {
      this.clear(!0, !1, !1);
    }, this.clearDepth = function() {
      this.clear(!1, !0, !1);
    }, this.clearStencil = function() {
      this.clear(!1, !1, !0);
    }, this.dispose = function() {
      t.removeEventListener("webglcontextlost", te, !1), t.removeEventListener("webglcontextrestored", xe, !1), t.removeEventListener("webglcontextcreationerror", ge, !1), Re.dispose(), it.dispose(), De.dispose(), w.dispose(), j.dispose(), ae.dispose(), We.dispose(), I.dispose(), Ie.dispose(), X.dispose(), X.removeEventListener("sessionstart", xa), X.removeEventListener("sessionend", ba), Zn.stop();
    };
    function te(R) {
      R.preventDefault(), console.log("THREE.WebGLRenderer: Context Lost."), A = !0;
    }
    function xe() {
      console.log("THREE.WebGLRenderer: Context Restored."), A = !1;
      const R = tt.autoReset, z = Pe.enabled, K = Pe.autoUpdate, J = Pe.needsUpdate, H = Pe.type;
      re(), tt.autoReset = R, Pe.enabled = z, Pe.autoUpdate = K, Pe.needsUpdate = J, Pe.type = H;
    }
    function ge(R) {
      console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ", R.statusMessage);
    }
    function Ue(R) {
      const z = R.target;
      z.removeEventListener("dispose", Ue), et(z);
    }
    function et(R) {
      ct(R), De.remove(R);
    }
    function ct(R) {
      const z = De.get(R).programs;
      z !== void 0 && (z.forEach(function(K) {
        Ie.releaseProgram(K);
      }), R.isShaderMaterial && Ie.releaseShaderCache(R));
    }
    this.renderBufferDirect = function(R, z, K, J, H, be) {
      z === null && (z = Se);
      const Ae = H.isMesh && H.matrixWorld.determinant() < 0, Oe = p0(R, z, K, J, H);
      le.setMaterial(J, Ae);
      let ke = K.index, Be = 1;
      if (J.wireframe === !0) {
        if (ke = fe.getWireframeAttribute(K), ke === void 0) return;
        Be = 2;
      }
      const Ze = K.drawRange, Fe = K.attributes.position;
      let rt = Ze.start * Be, _t = (Ze.start + Ze.count) * Be;
      be !== null && (rt = Math.max(rt, be.start * Be), _t = Math.min(_t, (be.start + be.count) * Be)), ke !== null ? (rt = Math.max(rt, 0), _t = Math.min(_t, ke.count)) : Fe != null && (rt = Math.max(rt, 0), _t = Math.min(_t, Fe.count));
      const xt = _t - rt;
      if (xt < 0 || xt === 1 / 0) return;
      We.setup(H, J, Oe, K, ke);
      let Ft, at = Ce;
      if (ke !== null && (Ft = ce.get(ke), at = B, at.setIndex(Ft)), H.isMesh)
        J.wireframe === !0 ? (le.setLineWidth(J.wireframeLinewidth * Je()), at.setMode(U.LINES)) : at.setMode(U.TRIANGLES);
      else if (H.isLine) {
        let He = J.linewidth;
        He === void 0 && (He = 1), le.setLineWidth(He * Je()), H.isLineSegments ? at.setMode(U.LINES) : H.isLineLoop ? at.setMode(U.LINE_LOOP) : at.setMode(U.LINE_STRIP);
      } else H.isPoints ? at.setMode(U.POINTS) : H.isSprite && at.setMode(U.TRIANGLES);
      if (H.isBatchedMesh)
        if (H._multiDrawInstances !== null)
          at.renderMultiDrawInstances(H._multiDrawStarts, H._multiDrawCounts, H._multiDrawCount, H._multiDrawInstances);
        else if (je.get("WEBGL_multi_draw"))
          at.renderMultiDraw(H._multiDrawStarts, H._multiDrawCounts, H._multiDrawCount);
        else {
          const He = H._multiDrawStarts, bn = H._multiDrawCounts, lt = H._multiDrawCount, on = ke ? ce.get(ke).bytesPerElement : 1, _i = De.get(J).currentProgram.getUniforms();
          for (let Wt = 0; Wt < lt; Wt++)
            _i.setValue(U, "_gl_DrawID", Wt), at.render(He[Wt] / on, bn[Wt]);
        }
      else if (H.isInstancedMesh)
        at.renderInstances(rt, xt, H.count);
      else if (K.isInstancedBufferGeometry) {
        const He = K._maxInstanceCount !== void 0 ? K._maxInstanceCount : 1 / 0, bn = Math.min(K.instanceCount, He);
        at.renderInstances(rt, xt, bn);
      } else
        at.render(rt, xt);
    };
    function qe(R, z, K) {
      R.transparent === !0 && R.side === ln && R.forceSinglePass === !1 ? (R.side = Ot, R.needsUpdate = !0, Eo(R, z, K), R.side = Pn, R.needsUpdate = !0, Eo(R, z, K), R.side = ln) : Eo(R, z, K);
    }
    this.compile = function(R, z, K = null) {
      K === null && (K = R), f = it.get(K), f.init(z), v.push(f), K.traverseVisible(function(H) {
        H.isLight && H.layers.test(z.layers) && (f.pushLight(H), H.castShadow && f.pushShadow(H));
      }), R !== K && R.traverseVisible(function(H) {
        H.isLight && H.layers.test(z.layers) && (f.pushLight(H), H.castShadow && f.pushShadow(H));
      }), f.setupLights();
      const J = /* @__PURE__ */ new Set();
      return R.traverse(function(H) {
        if (!(H.isMesh || H.isPoints || H.isLine || H.isSprite))
          return;
        const be = H.material;
        if (be)
          if (Array.isArray(be))
            for (let Ae = 0; Ae < be.length; Ae++) {
              const Oe = be[Ae];
              qe(Oe, K, H), J.add(Oe);
            }
          else
            qe(be, K, H), J.add(be);
      }), v.pop(), f = null, J;
    }, this.compileAsync = function(R, z, K = null) {
      const J = this.compile(R, z, K);
      return new Promise((H) => {
        function be() {
          if (J.forEach(function(Ae) {
            De.get(Ae).currentProgram.isReady() && J.delete(Ae);
          }), J.size === 0) {
            H(R);
            return;
          }
          setTimeout(be, 10);
        }
        je.get("KHR_parallel_shader_compile") !== null ? be() : setTimeout(be, 10);
      });
    };
    let kt = null;
    function xn(R) {
      kt && kt(R);
    }
    function xa() {
      Zn.stop();
    }
    function ba() {
      Zn.start();
    }
    const Zn = new Uc();
    Zn.setAnimationLoop(xn), typeof self < "u" && Zn.setContext(self), this.setAnimationLoop = function(R) {
      kt = R, X.setAnimationLoop(R), R === null ? Zn.stop() : Zn.start();
    }, X.addEventListener("sessionstart", xa), X.addEventListener("sessionend", ba), this.render = function(R, z) {
      if (z !== void 0 && z.isCamera !== !0) {
        console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");
        return;
      }
      if (A === !0) return;
      if (R.matrixWorldAutoUpdate === !0 && R.updateMatrixWorld(), z.parent === null && z.matrixWorldAutoUpdate === !0 && z.updateMatrixWorld(), X.enabled === !0 && X.isPresenting === !0 && (X.cameraAutoUpdate === !0 && X.updateCamera(z), z = X.getCamera()), R.isScene === !0 && R.onBeforeRender(b, R, z, C), f = it.get(R, v.length), f.init(z), v.push(f), de.multiplyMatrices(z.projectionMatrix, z.matrixWorldInverse), G.setFromProjectionMatrix(de), Y = this.localClippingEnabled, N = me.init(this.clippingPlanes, Y), p = Re.get(R, y.length), p.init(), y.push(p), X.enabled === !0 && X.isPresenting === !0) {
        const be = b.xr.getDepthSensingMesh();
        be !== null && xs(be, z, -1 / 0, b.sortObjects);
      }
      xs(R, z, 0, b.sortObjects), p.finish(), b.sortObjects === !0 && p.sort(ie, pe), Te = X.enabled === !1 || X.isPresenting === !1 || X.hasDepthSensing() === !1, Te && Xe.addToRenderList(p, R), this.info.render.frame++, N === !0 && me.beginShadows();
      const K = f.state.shadowsArray;
      Pe.render(K, R, z), N === !0 && me.endShadows(), this.info.autoReset === !0 && this.info.reset();
      const J = p.opaque, H = p.transmissive;
      if (f.setupLights(), z.isArrayCamera) {
        const be = z.cameras;
        if (H.length > 0)
          for (let Ae = 0, Oe = be.length; Ae < Oe; Ae++) {
            const ke = be[Ae];
            ya(J, H, R, ke);
          }
        Te && Xe.render(R);
        for (let Ae = 0, Oe = be.length; Ae < Oe; Ae++) {
          const ke = be[Ae];
          va(p, R, ke, ke.viewport);
        }
      } else
        H.length > 0 && ya(J, H, R, z), Te && Xe.render(R), va(p, R, z);
      C !== null && (P.updateMultisampleRenderTarget(C), P.updateRenderTargetMipmap(C)), R.isScene === !0 && R.onAfterRender(b, R, z), We.resetDefaultState(), S = -1, M = null, v.pop(), v.length > 0 ? (f = v[v.length - 1], N === !0 && me.setGlobalState(b.clippingPlanes, f.state.camera)) : f = null, y.pop(), y.length > 0 ? p = y[y.length - 1] : p = null;
    };
    function xs(R, z, K, J) {
      if (R.visible === !1) return;
      if (R.layers.test(z.layers)) {
        if (R.isGroup)
          K = R.renderOrder;
        else if (R.isLOD)
          R.autoUpdate === !0 && R.update(z);
        else if (R.isLight)
          f.pushLight(R), R.castShadow && f.pushShadow(R);
        else if (R.isSprite) {
          if (!R.frustumCulled || G.intersectsSprite(R)) {
            J && Me.setFromMatrixPosition(R.matrixWorld).applyMatrix4(de);
            const Ae = ae.update(R), Oe = R.material;
            Oe.visible && p.push(R, Ae, Oe, K, Me.z, null);
          }
        } else if ((R.isMesh || R.isLine || R.isPoints) && (!R.frustumCulled || G.intersectsObject(R))) {
          const Ae = ae.update(R), Oe = R.material;
          if (J && (R.boundingSphere !== void 0 ? (R.boundingSphere === null && R.computeBoundingSphere(), Me.copy(R.boundingSphere.center)) : (Ae.boundingSphere === null && Ae.computeBoundingSphere(), Me.copy(Ae.boundingSphere.center)), Me.applyMatrix4(R.matrixWorld).applyMatrix4(de)), Array.isArray(Oe)) {
            const ke = Ae.groups;
            for (let Be = 0, Ze = ke.length; Be < Ze; Be++) {
              const Fe = ke[Be], rt = Oe[Fe.materialIndex];
              rt && rt.visible && p.push(R, Ae, rt, K, Me.z, Fe);
            }
          } else Oe.visible && p.push(R, Ae, Oe, K, Me.z, null);
        }
      }
      const be = R.children;
      for (let Ae = 0, Oe = be.length; Ae < Oe; Ae++)
        xs(be[Ae], z, K, J);
    }
    function va(R, z, K, J) {
      const H = R.opaque, be = R.transmissive, Ae = R.transparent;
      f.setupLightsView(K), N === !0 && me.setGlobalState(b.clippingPlanes, K), J && le.viewport(D.copy(J)), H.length > 0 && wo(H, z, K), be.length > 0 && wo(be, z, K), Ae.length > 0 && wo(Ae, z, K), le.buffers.depth.setTest(!0), le.buffers.depth.setMask(!0), le.buffers.color.setMask(!0), le.setPolygonOffset(!1);
    }
    function ya(R, z, K, J) {
      if ((K.isScene === !0 ? K.overrideMaterial : null) !== null)
        return;
      f.state.transmissionRenderTarget[J.id] === void 0 && (f.state.transmissionRenderTarget[J.id] = new ui(1, 1, {
        generateMipmaps: !0,
        type: je.has("EXT_color_buffer_half_float") || je.has("EXT_color_buffer_float") ? yo : gn,
        minFilter: li,
        samples: 4,
        stencilBuffer: s,
        resolveDepthBuffer: !1,
        resolveStencilBuffer: !1,
        colorSpace: st.workingColorSpace
      }));
      const be = f.state.transmissionRenderTarget[J.id], Ae = J.viewport || D;
      be.setSize(Ae.z, Ae.w);
      const Oe = b.getRenderTarget();
      b.setRenderTarget(be), b.getClearColor(q), ne = b.getClearAlpha(), ne < 1 && b.setClearColor(16777215, 0.5), b.clear(), Te && Xe.render(K);
      const ke = b.toneMapping;
      b.toneMapping = Bn;
      const Be = J.viewport;
      if (J.viewport !== void 0 && (J.viewport = void 0), f.setupLightsView(J), N === !0 && me.setGlobalState(b.clippingPlanes, J), wo(R, K, J), P.updateMultisampleRenderTarget(be), P.updateRenderTargetMipmap(be), je.has("WEBGL_multisampled_render_to_texture") === !1) {
        let Ze = !1;
        for (let Fe = 0, rt = z.length; Fe < rt; Fe++) {
          const _t = z[Fe], xt = _t.object, Ft = _t.geometry, at = _t.material, He = _t.group;
          if (at.side === ln && xt.layers.test(J.layers)) {
            const bn = at.side;
            at.side = Ot, at.needsUpdate = !0, Ma(xt, K, J, Ft, at, He), at.side = bn, at.needsUpdate = !0, Ze = !0;
          }
        }
        Ze === !0 && (P.updateMultisampleRenderTarget(be), P.updateRenderTargetMipmap(be));
      }
      b.setRenderTarget(Oe), b.setClearColor(q, ne), Be !== void 0 && (J.viewport = Be), b.toneMapping = ke;
    }
    function wo(R, z, K) {
      const J = z.isScene === !0 ? z.overrideMaterial : null;
      for (let H = 0, be = R.length; H < be; H++) {
        const Ae = R[H], Oe = Ae.object, ke = Ae.geometry, Be = J === null ? Ae.material : J, Ze = Ae.group;
        Oe.layers.test(K.layers) && Ma(Oe, z, K, ke, Be, Ze);
      }
    }
    function Ma(R, z, K, J, H, be) {
      R.onBeforeRender(b, z, K, J, H, be), R.modelViewMatrix.multiplyMatrices(K.matrixWorldInverse, R.matrixWorld), R.normalMatrix.getNormalMatrix(R.modelViewMatrix), H.onBeforeRender(b, z, K, J, R, be), H.transparent === !0 && H.side === ln && H.forceSinglePass === !1 ? (H.side = Ot, H.needsUpdate = !0, b.renderBufferDirect(K, z, J, H, R, be), H.side = Pn, H.needsUpdate = !0, b.renderBufferDirect(K, z, J, H, R, be), H.side = ln) : b.renderBufferDirect(K, z, J, H, R, be), R.onAfterRender(b, z, K, J, H, be);
    }
    function Eo(R, z, K) {
      z.isScene !== !0 && (z = Se);
      const J = De.get(R), H = f.state.lights, be = f.state.shadowsArray, Ae = H.state.version, Oe = Ie.getParameters(R, H.state, be, z, K), ke = Ie.getProgramCacheKey(Oe);
      let Be = J.programs;
      J.environment = R.isMeshStandardMaterial ? z.environment : null, J.fog = z.fog, J.envMap = (R.isMeshStandardMaterial ? j : w).get(R.envMap || J.environment), J.envMapRotation = J.environment !== null && R.envMap === null ? z.environmentRotation : R.envMapRotation, Be === void 0 && (R.addEventListener("dispose", Ue), Be = /* @__PURE__ */ new Map(), J.programs = Be);
      let Ze = Be.get(ke);
      if (Ze !== void 0) {
        if (J.currentProgram === Ze && J.lightsStateVersion === Ae)
          return wa(R, Oe), Ze;
      } else
        Oe.uniforms = Ie.getUniforms(R), R.onBeforeCompile(Oe, b), Ze = Ie.acquireProgram(Oe, ke), Be.set(ke, Ze), J.uniforms = Oe.uniforms;
      const Fe = J.uniforms;
      return (!R.isShaderMaterial && !R.isRawShaderMaterial || R.clipping === !0) && (Fe.clippingPlanes = me.uniform), wa(R, Oe), J.needsLights = g0(R), J.lightsStateVersion = Ae, J.needsLights && (Fe.ambientLightColor.value = H.state.ambient, Fe.lightProbe.value = H.state.probe, Fe.directionalLights.value = H.state.directional, Fe.directionalLightShadows.value = H.state.directionalShadow, Fe.spotLights.value = H.state.spot, Fe.spotLightShadows.value = H.state.spotShadow, Fe.rectAreaLights.value = H.state.rectArea, Fe.ltc_1.value = H.state.rectAreaLTC1, Fe.ltc_2.value = H.state.rectAreaLTC2, Fe.pointLights.value = H.state.point, Fe.pointLightShadows.value = H.state.pointShadow, Fe.hemisphereLights.value = H.state.hemi, Fe.directionalShadowMap.value = H.state.directionalShadowMap, Fe.directionalShadowMatrix.value = H.state.directionalShadowMatrix, Fe.spotShadowMap.value = H.state.spotShadowMap, Fe.spotLightMatrix.value = H.state.spotLightMatrix, Fe.spotLightMap.value = H.state.spotLightMap, Fe.pointShadowMap.value = H.state.pointShadowMap, Fe.pointShadowMatrix.value = H.state.pointShadowMatrix), J.currentProgram = Ze, J.uniformsList = null, Ze;
    }
    function Sa(R) {
      if (R.uniformsList === null) {
        const z = R.currentProgram.getUniforms();
        R.uniformsList = os.seqWithValue(z.seq, R.uniforms);
      }
      return R.uniformsList;
    }
    function wa(R, z) {
      const K = De.get(R);
      K.outputColorSpace = z.outputColorSpace, K.batching = z.batching, K.batchingColor = z.batchingColor, K.instancing = z.instancing, K.instancingColor = z.instancingColor, K.instancingMorph = z.instancingMorph, K.skinning = z.skinning, K.morphTargets = z.morphTargets, K.morphNormals = z.morphNormals, K.morphColors = z.morphColors, K.morphTargetsCount = z.morphTargetsCount, K.numClippingPlanes = z.numClippingPlanes, K.numIntersection = z.numClipIntersection, K.vertexAlphas = z.vertexAlphas, K.vertexTangents = z.vertexTangents, K.toneMapping = z.toneMapping;
    }
    function p0(R, z, K, J, H) {
      z.isScene !== !0 && (z = Se), P.resetTextureUnits();
      const be = z.fog, Ae = J.isMeshStandardMaterial ? z.environment : null, Oe = C === null ? b.outputColorSpace : C.isXRRenderTarget === !0 ? C.texture.colorSpace : to, ke = (J.isMeshStandardMaterial ? j : w).get(J.envMap || Ae), Be = J.vertexColors === !0 && !!K.attributes.color && K.attributes.color.itemSize === 4, Ze = !!K.attributes.tangent && (!!J.normalMap || J.anisotropy > 0), Fe = !!K.morphAttributes.position, rt = !!K.morphAttributes.normal, _t = !!K.morphAttributes.color;
      let xt = Bn;
      J.toneMapped && (C === null || C.isXRRenderTarget === !0) && (xt = b.toneMapping);
      const Ft = K.morphAttributes.position || K.morphAttributes.normal || K.morphAttributes.color, at = Ft !== void 0 ? Ft.length : 0, He = De.get(J), bn = f.state.lights;
      if (N === !0 && (Y === !0 || R !== M)) {
        const Qt = R === M && J.id === S;
        me.setState(J, R, Qt);
      }
      let lt = !1;
      J.version === He.__version ? (He.needsLights && He.lightsStateVersion !== bn.state.version || He.outputColorSpace !== Oe || H.isBatchedMesh && He.batching === !1 || !H.isBatchedMesh && He.batching === !0 || H.isBatchedMesh && He.batchingColor === !0 && H.colorTexture === null || H.isBatchedMesh && He.batchingColor === !1 && H.colorTexture !== null || H.isInstancedMesh && He.instancing === !1 || !H.isInstancedMesh && He.instancing === !0 || H.isSkinnedMesh && He.skinning === !1 || !H.isSkinnedMesh && He.skinning === !0 || H.isInstancedMesh && He.instancingColor === !0 && H.instanceColor === null || H.isInstancedMesh && He.instancingColor === !1 && H.instanceColor !== null || H.isInstancedMesh && He.instancingMorph === !0 && H.morphTexture === null || H.isInstancedMesh && He.instancingMorph === !1 && H.morphTexture !== null || He.envMap !== ke || J.fog === !0 && He.fog !== be || He.numClippingPlanes !== void 0 && (He.numClippingPlanes !== me.numPlanes || He.numIntersection !== me.numIntersection) || He.vertexAlphas !== Be || He.vertexTangents !== Ze || He.morphTargets !== Fe || He.morphNormals !== rt || He.morphColors !== _t || He.toneMapping !== xt || He.morphTargetsCount !== at) && (lt = !0) : (lt = !0, He.__version = J.version);
      let on = He.currentProgram;
      lt === !0 && (on = Eo(J, z, H));
      let _i = !1, Wt = !1, ro = !1;
      const bt = on.getUniforms(), dn = He.uniforms;
      if (le.useProgram(on.program) && (_i = !0, Wt = !0, ro = !0), J.id !== S && (S = J.id, Wt = !0), _i || M !== R) {
        le.buffers.depth.getReversed() ? (Z.copy(R.projectionMatrix), sh(Z), rh(Z), bt.setValue(U, "projectionMatrix", Z)) : bt.setValue(U, "projectionMatrix", R.projectionMatrix), bt.setValue(U, "viewMatrix", R.matrixWorldInverse);
        const Ln = bt.map.cameraPosition;
        Ln !== void 0 && Ln.setValue(U, we.setFromMatrixPosition(R.matrixWorld)), Ne.logarithmicDepthBuffer && bt.setValue(
          U,
          "logDepthBufFC",
          2 / (Math.log(R.far + 1) / Math.LN2)
        ), (J.isMeshPhongMaterial || J.isMeshToonMaterial || J.isMeshLambertMaterial || J.isMeshBasicMaterial || J.isMeshStandardMaterial || J.isShaderMaterial) && bt.setValue(U, "isOrthographic", R.isOrthographicCamera === !0), M !== R && (M = R, Wt = !0, ro = !0);
      }
      if (H.isSkinnedMesh) {
        bt.setOptional(U, H, "bindMatrix"), bt.setOptional(U, H, "bindMatrixInverse");
        const Qt = H.skeleton;
        Qt && (Qt.boneTexture === null && Qt.computeBoneTexture(), bt.setValue(U, "boneTexture", Qt.boneTexture, P));
      }
      H.isBatchedMesh && (bt.setOptional(U, H, "batchingTexture"), bt.setValue(U, "batchingTexture", H._matricesTexture, P), bt.setOptional(U, H, "batchingIdTexture"), bt.setValue(U, "batchingIdTexture", H._indirectTexture, P), bt.setOptional(U, H, "batchingColorTexture"), H._colorsTexture !== null && bt.setValue(U, "batchingColorTexture", H._colorsTexture, P));
      const ao = K.morphAttributes;
      if ((ao.position !== void 0 || ao.normal !== void 0 || ao.color !== void 0) && $e.update(H, K, on), (Wt || He.receiveShadow !== H.receiveShadow) && (He.receiveShadow = H.receiveShadow, bt.setValue(U, "receiveShadow", H.receiveShadow)), J.isMeshGouraudMaterial && J.envMap !== null && (dn.envMap.value = ke, dn.flipEnvMap.value = ke.isCubeTexture && ke.isRenderTargetTexture === !1 ? -1 : 1), J.isMeshStandardMaterial && J.envMap === null && z.environment !== null && (dn.envMapIntensity.value = z.environmentIntensity), Wt && (bt.setValue(U, "toneMappingExposure", b.toneMappingExposure), He.needsLights && m0(dn, ro), be && J.fog === !0 && ye.refreshFogUniforms(dn, be), ye.refreshMaterialUniforms(dn, J, F, $, f.state.transmissionRenderTarget[R.id]), os.upload(U, Sa(He), dn, P)), J.isShaderMaterial && J.uniformsNeedUpdate === !0 && (os.upload(U, Sa(He), dn, P), J.uniformsNeedUpdate = !1), J.isSpriteMaterial && bt.setValue(U, "center", H.center), bt.setValue(U, "modelViewMatrix", H.modelViewMatrix), bt.setValue(U, "normalMatrix", H.normalMatrix), bt.setValue(U, "modelMatrix", H.matrixWorld), J.isShaderMaterial || J.isRawShaderMaterial) {
        const Qt = J.uniformsGroups;
        for (let Ln = 0, Dn = Qt.length; Ln < Dn; Ln++) {
          const Ea = Qt[Ln];
          I.update(Ea, on), I.bind(Ea, on);
        }
      }
      return on;
    }
    function m0(R, z) {
      R.ambientLightColor.needsUpdate = z, R.lightProbe.needsUpdate = z, R.directionalLights.needsUpdate = z, R.directionalLightShadows.needsUpdate = z, R.pointLights.needsUpdate = z, R.pointLightShadows.needsUpdate = z, R.spotLights.needsUpdate = z, R.spotLightShadows.needsUpdate = z, R.rectAreaLights.needsUpdate = z, R.hemisphereLights.needsUpdate = z;
    }
    function g0(R) {
      return R.isMeshLambertMaterial || R.isMeshToonMaterial || R.isMeshPhongMaterial || R.isMeshStandardMaterial || R.isShadowMaterial || R.isShaderMaterial && R.lights === !0;
    }
    this.getActiveCubeFace = function() {
      return E;
    }, this.getActiveMipmapLevel = function() {
      return T;
    }, this.getRenderTarget = function() {
      return C;
    }, this.setRenderTargetTextures = function(R, z, K) {
      De.get(R.texture).__webglTexture = z, De.get(R.depthTexture).__webglTexture = K;
      const J = De.get(R);
      J.__hasExternalTextures = !0, J.__autoAllocateDepthBuffer = K === void 0, J.__autoAllocateDepthBuffer || je.has("WEBGL_multisampled_render_to_texture") === !0 && (console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"), J.__useRenderToTexture = !1);
    }, this.setRenderTargetFramebuffer = function(R, z) {
      const K = De.get(R);
      K.__webglFramebuffer = z, K.__useDefaultFramebuffer = z === void 0;
    }, this.setRenderTarget = function(R, z = 0, K = 0) {
      C = R, E = z, T = K;
      let J = !0, H = null, be = !1, Ae = !1;
      if (R) {
        const ke = De.get(R);
        if (ke.__useDefaultFramebuffer !== void 0)
          le.bindFramebuffer(U.FRAMEBUFFER, null), J = !1;
        else if (ke.__webglFramebuffer === void 0)
          P.setupRenderTarget(R);
        else if (ke.__hasExternalTextures)
          P.rebindTextures(R, De.get(R.texture).__webglTexture, De.get(R.depthTexture).__webglTexture);
        else if (R.depthBuffer) {
          const Fe = R.depthTexture;
          if (ke.__boundDepthTexture !== Fe) {
            if (Fe !== null && De.has(Fe) && (R.width !== Fe.image.width || R.height !== Fe.image.height))
              throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");
            P.setupDepthRenderbuffer(R);
          }
        }
        const Be = R.texture;
        (Be.isData3DTexture || Be.isDataArrayTexture || Be.isCompressedArrayTexture) && (Ae = !0);
        const Ze = De.get(R).__webglFramebuffer;
        R.isWebGLCubeRenderTarget ? (Array.isArray(Ze[z]) ? H = Ze[z][K] : H = Ze[z], be = !0) : R.samples > 0 && P.useMultisampledRTT(R) === !1 ? H = De.get(R).__webglMultisampledFramebuffer : Array.isArray(Ze) ? H = Ze[K] : H = Ze, D.copy(R.viewport), W.copy(R.scissor), k = R.scissorTest;
      } else
        D.copy(ee).multiplyScalar(F).floor(), W.copy(ue).multiplyScalar(F).floor(), k = _e;
      if (le.bindFramebuffer(U.FRAMEBUFFER, H) && J && le.drawBuffers(R, H), le.viewport(D), le.scissor(W), le.setScissorTest(k), be) {
        const ke = De.get(R.texture);
        U.framebufferTexture2D(U.FRAMEBUFFER, U.COLOR_ATTACHMENT0, U.TEXTURE_CUBE_MAP_POSITIVE_X + z, ke.__webglTexture, K);
      } else if (Ae) {
        const ke = De.get(R.texture), Be = z || 0;
        U.framebufferTextureLayer(U.FRAMEBUFFER, U.COLOR_ATTACHMENT0, ke.__webglTexture, K || 0, Be);
      }
      S = -1;
    }, this.readRenderTargetPixels = function(R, z, K, J, H, be, Ae) {
      if (!(R && R.isWebGLRenderTarget)) {
        console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
        return;
      }
      let Oe = De.get(R).__webglFramebuffer;
      if (R.isWebGLCubeRenderTarget && Ae !== void 0 && (Oe = Oe[Ae]), Oe) {
        le.bindFramebuffer(U.FRAMEBUFFER, Oe);
        try {
          const ke = R.texture, Be = ke.format, Ze = ke.type;
          if (!Ne.textureFormatReadable(Be)) {
            console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");
            return;
          }
          if (!Ne.textureTypeReadable(Ze)) {
            console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");
            return;
          }
          z >= 0 && z <= R.width - J && K >= 0 && K <= R.height - H && U.readPixels(z, K, J, H, he.convert(Be), he.convert(Ze), be);
        } finally {
          const ke = C !== null ? De.get(C).__webglFramebuffer : null;
          le.bindFramebuffer(U.FRAMEBUFFER, ke);
        }
      }
    }, this.readRenderTargetPixelsAsync = async function(R, z, K, J, H, be, Ae) {
      if (!(R && R.isWebGLRenderTarget))
        throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
      let Oe = De.get(R).__webglFramebuffer;
      if (R.isWebGLCubeRenderTarget && Ae !== void 0 && (Oe = Oe[Ae]), Oe) {
        const ke = R.texture, Be = ke.format, Ze = ke.type;
        if (!Ne.textureFormatReadable(Be))
          throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");
        if (!Ne.textureTypeReadable(Ze))
          throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");
        if (z >= 0 && z <= R.width - J && K >= 0 && K <= R.height - H) {
          le.bindFramebuffer(U.FRAMEBUFFER, Oe);
          const Fe = U.createBuffer();
          U.bindBuffer(U.PIXEL_PACK_BUFFER, Fe), U.bufferData(U.PIXEL_PACK_BUFFER, be.byteLength, U.STREAM_READ), U.readPixels(z, K, J, H, he.convert(Be), he.convert(Ze), 0);
          const rt = C !== null ? De.get(C).__webglFramebuffer : null;
          le.bindFramebuffer(U.FRAMEBUFFER, rt);
          const _t = U.fenceSync(U.SYNC_GPU_COMMANDS_COMPLETE, 0);
          return U.flush(), await oh(U, _t, 4), U.bindBuffer(U.PIXEL_PACK_BUFFER, Fe), U.getBufferSubData(U.PIXEL_PACK_BUFFER, 0, be), U.deleteBuffer(Fe), U.deleteSync(_t), be;
        } else
          throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.");
      }
    }, this.copyFramebufferToTexture = function(R, z = null, K = 0) {
      R.isTexture !== !0 && (go("WebGLRenderer: copyFramebufferToTexture function signature has changed."), z = arguments[0] || null, R = arguments[1]);
      const J = Math.pow(2, -K), H = Math.floor(R.image.width * J), be = Math.floor(R.image.height * J), Ae = z !== null ? z.x : 0, Oe = z !== null ? z.y : 0;
      P.setTexture2D(R, 0), U.copyTexSubImage2D(U.TEXTURE_2D, K, 0, 0, Ae, Oe, H, be), le.unbindTexture();
    }, this.copyTextureToTexture = function(R, z, K = null, J = null, H = 0) {
      R.isTexture !== !0 && (go("WebGLRenderer: copyTextureToTexture function signature has changed."), J = arguments[0] || null, R = arguments[1], z = arguments[2], H = arguments[3] || 0, K = null);
      let be, Ae, Oe, ke, Be, Ze, Fe, rt, _t;
      const xt = R.isCompressedTexture ? R.mipmaps[H] : R.image;
      K !== null ? (be = K.max.x - K.min.x, Ae = K.max.y - K.min.y, Oe = K.isBox3 ? K.max.z - K.min.z : 1, ke = K.min.x, Be = K.min.y, Ze = K.isBox3 ? K.min.z : 0) : (be = xt.width, Ae = xt.height, Oe = xt.depth || 1, ke = 0, Be = 0, Ze = 0), J !== null ? (Fe = J.x, rt = J.y, _t = J.z) : (Fe = 0, rt = 0, _t = 0);
      const Ft = he.convert(z.format), at = he.convert(z.type);
      let He;
      z.isData3DTexture ? (P.setTexture3D(z, 0), He = U.TEXTURE_3D) : z.isDataArrayTexture || z.isCompressedArrayTexture ? (P.setTexture2DArray(z, 0), He = U.TEXTURE_2D_ARRAY) : (P.setTexture2D(z, 0), He = U.TEXTURE_2D), U.pixelStorei(U.UNPACK_FLIP_Y_WEBGL, z.flipY), U.pixelStorei(U.UNPACK_PREMULTIPLY_ALPHA_WEBGL, z.premultiplyAlpha), U.pixelStorei(U.UNPACK_ALIGNMENT, z.unpackAlignment);
      const bn = U.getParameter(U.UNPACK_ROW_LENGTH), lt = U.getParameter(U.UNPACK_IMAGE_HEIGHT), on = U.getParameter(U.UNPACK_SKIP_PIXELS), _i = U.getParameter(U.UNPACK_SKIP_ROWS), Wt = U.getParameter(U.UNPACK_SKIP_IMAGES);
      U.pixelStorei(U.UNPACK_ROW_LENGTH, xt.width), U.pixelStorei(U.UNPACK_IMAGE_HEIGHT, xt.height), U.pixelStorei(U.UNPACK_SKIP_PIXELS, ke), U.pixelStorei(U.UNPACK_SKIP_ROWS, Be), U.pixelStorei(U.UNPACK_SKIP_IMAGES, Ze);
      const ro = R.isDataArrayTexture || R.isData3DTexture, bt = z.isDataArrayTexture || z.isData3DTexture;
      if (R.isRenderTargetTexture || R.isDepthTexture) {
        const dn = De.get(R), ao = De.get(z), Qt = De.get(dn.__renderTarget), Ln = De.get(ao.__renderTarget);
        le.bindFramebuffer(U.READ_FRAMEBUFFER, Qt.__webglFramebuffer), le.bindFramebuffer(U.DRAW_FRAMEBUFFER, Ln.__webglFramebuffer);
        for (let Dn = 0; Dn < Oe; Dn++)
          ro && U.framebufferTextureLayer(U.READ_FRAMEBUFFER, U.COLOR_ATTACHMENT0, De.get(R).__webglTexture, H, Ze + Dn), R.isDepthTexture ? (bt && U.framebufferTextureLayer(U.DRAW_FRAMEBUFFER, U.COLOR_ATTACHMENT0, De.get(z).__webglTexture, H, _t + Dn), U.blitFramebuffer(ke, Be, be, Ae, Fe, rt, be, Ae, U.DEPTH_BUFFER_BIT, U.NEAREST)) : bt ? U.copyTexSubImage3D(He, H, Fe, rt, _t + Dn, ke, Be, be, Ae) : U.copyTexSubImage2D(He, H, Fe, rt, _t + Dn, ke, Be, be, Ae);
        le.bindFramebuffer(U.READ_FRAMEBUFFER, null), le.bindFramebuffer(U.DRAW_FRAMEBUFFER, null);
      } else
        bt ? R.isDataTexture || R.isData3DTexture ? U.texSubImage3D(He, H, Fe, rt, _t, be, Ae, Oe, Ft, at, xt.data) : z.isCompressedArrayTexture ? U.compressedTexSubImage3D(He, H, Fe, rt, _t, be, Ae, Oe, Ft, xt.data) : U.texSubImage3D(He, H, Fe, rt, _t, be, Ae, Oe, Ft, at, xt) : R.isDataTexture ? U.texSubImage2D(U.TEXTURE_2D, H, Fe, rt, be, Ae, Ft, at, xt.data) : R.isCompressedTexture ? U.compressedTexSubImage2D(U.TEXTURE_2D, H, Fe, rt, xt.width, xt.height, Ft, xt.data) : U.texSubImage2D(U.TEXTURE_2D, H, Fe, rt, be, Ae, Ft, at, xt);
      U.pixelStorei(U.UNPACK_ROW_LENGTH, bn), U.pixelStorei(U.UNPACK_IMAGE_HEIGHT, lt), U.pixelStorei(U.UNPACK_SKIP_PIXELS, on), U.pixelStorei(U.UNPACK_SKIP_ROWS, _i), U.pixelStorei(U.UNPACK_SKIP_IMAGES, Wt), H === 0 && z.generateMipmaps && U.generateMipmap(He), le.unbindTexture();
    }, this.copyTextureToTexture3D = function(R, z, K = null, J = null, H = 0) {
      return R.isTexture !== !0 && (go("WebGLRenderer: copyTextureToTexture3D function signature has changed."), K = arguments[0] || null, J = arguments[1] || null, R = arguments[2], z = arguments[3], H = arguments[4] || 0), go('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'), this.copyTextureToTexture(R, z, K, J, H);
    }, this.initRenderTarget = function(R) {
      De.get(R).__webglFramebuffer === void 0 && P.setupRenderTarget(R);
    }, this.initTexture = function(R) {
      R.isCubeTexture ? P.setTextureCube(R, 0) : R.isData3DTexture ? P.setTexture3D(R, 0) : R.isDataArrayTexture || R.isCompressedArrayTexture ? P.setTexture2DArray(R, 0) : P.setTexture2D(R, 0), le.unbindTexture();
    }, this.resetState = function() {
      E = 0, T = 0, C = null, le.reset(), We.reset();
    }, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
  }
  get coordinateSystem() {
    return Rn;
  }
  get outputColorSpace() {
    return this._outputColorSpace;
  }
  set outputColorSpace(e) {
    this._outputColorSpace = e;
    const t = this.getContext();
    t.drawingBufferColorspace = st._getDrawingBufferColorSpace(e), t.unpackColorSpace = st._getUnpackColorSpace();
  }
}
class Vc extends Pt {
  constructor() {
    super(), this.isScene = !0, this.type = "Scene", this.background = null, this.environment = null, this.fog = null, this.backgroundBlurriness = 0, this.backgroundIntensity = 1, this.backgroundRotation = new _n(), this.environmentIntensity = 1, this.environmentRotation = new _n(), this.overrideMaterial = null, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
  }
  copy(e, t) {
    return super.copy(e, t), e.background !== null && (this.background = e.background.clone()), e.environment !== null && (this.environment = e.environment.clone()), e.fog !== null && (this.fog = e.fog.clone()), this.backgroundBlurriness = e.backgroundBlurriness, this.backgroundIntensity = e.backgroundIntensity, this.backgroundRotation.copy(e.backgroundRotation), this.environmentIntensity = e.environmentIntensity, this.environmentRotation.copy(e.environmentRotation), e.overrideMaterial !== null && (this.overrideMaterial = e.overrideMaterial.clone()), this.matrixAutoUpdate = e.matrixAutoUpdate, this;
  }
  toJSON(e) {
    const t = super.toJSON(e);
    return this.fog !== null && (t.object.fog = this.fog.toJSON()), this.backgroundBlurriness > 0 && (t.object.backgroundBlurriness = this.backgroundBlurriness), this.backgroundIntensity !== 1 && (t.object.backgroundIntensity = this.backgroundIntensity), t.object.backgroundRotation = this.backgroundRotation.toArray(), this.environmentIntensity !== 1 && (t.object.environmentIntensity = this.environmentIntensity), t.object.environmentRotation = this.environmentRotation.toArray(), t;
  }
}
class Bs extends Ct {
  constructor(e = null, t = 1, n = 1, o, s, r, a, l, c = Kt, h = Kt, d, u) {
    super(null, r, a, l, c, h, o, s, d, u), this.isDataTexture = !0, this.image = { data: e, width: t, height: n }, this.generateMipmaps = !1, this.flipY = !1, this.unpackAlignment = 1;
  }
}
class gm extends Ct {
  constructor(e, t, n, o, s, r, a, l, c) {
    super(e, t, n, o, s, r, a, l, c), this.isCanvasTexture = !0, this.needsUpdate = !0;
  }
}
class ls extends nn {
  constructor(e = 1, t = 32, n = 0, o = Math.PI * 2) {
    super(), this.type = "CircleGeometry", this.parameters = {
      radius: e,
      segments: t,
      thetaStart: n,
      thetaLength: o
    }, t = Math.max(3, t);
    const s = [], r = [], a = [], l = [], c = new V(), h = new Ye();
    r.push(0, 0, 0), a.push(0, 0, 1), l.push(0.5, 0.5);
    for (let d = 0, u = 3; d <= t; d++, u += 3) {
      const m = n + d / t * o;
      c.x = e * Math.cos(m), c.y = e * Math.sin(m), r.push(c.x, c.y, c.z), a.push(0, 0, 1), h.x = (r[u] / e + 1) / 2, h.y = (r[u + 1] / e + 1) / 2, l.push(h.x, h.y);
    }
    for (let d = 1; d <= t; d++)
      s.push(d, d + 1, 0);
    this.setIndex(s), this.setAttribute("position", new mn(r, 3)), this.setAttribute("normal", new mn(a, 3)), this.setAttribute("uv", new mn(l, 2));
  }
  copy(e) {
    return super.copy(e), this.parameters = Object.assign({}, e.parameters), this;
  }
  static fromJSON(e) {
    return new ls(e.radius, e.segments, e.thetaStart, e.thetaLength);
  }
}
class _m extends io {
  static get type() {
    return "ShadowMaterial";
  }
  constructor(e) {
    super(), this.isShadowMaterial = !0, this.color = new ot(0), this.transparent = !0, this.fog = !0, this.setValues(e);
  }
  copy(e) {
    return super.copy(e), this.color.copy(e.color), this.fog = e.fog, this;
  }
}
class Hi extends io {
  static get type() {
    return "MeshStandardMaterial";
  }
  constructor(e) {
    super(), this.isMeshStandardMaterial = !0, this.defines = { STANDARD: "" }, this.color = new ot(16777215), this.roughness = 1, this.metalness = 0, this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.emissive = new ot(0), this.emissiveIntensity = 1, this.emissiveMap = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = yc, this.normalScale = new Ye(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.roughnessMap = null, this.metalnessMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new _n(), this.envMapIntensity = 1, this.wireframe = !1, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.flatShading = !1, this.fog = !0, this.setValues(e);
  }
  copy(e) {
    return super.copy(e), this.defines = { STANDARD: "" }, this.color.copy(e.color), this.roughness = e.roughness, this.metalness = e.metalness, this.map = e.map, this.lightMap = e.lightMap, this.lightMapIntensity = e.lightMapIntensity, this.aoMap = e.aoMap, this.aoMapIntensity = e.aoMapIntensity, this.emissive.copy(e.emissive), this.emissiveMap = e.emissiveMap, this.emissiveIntensity = e.emissiveIntensity, this.bumpMap = e.bumpMap, this.bumpScale = e.bumpScale, this.normalMap = e.normalMap, this.normalMapType = e.normalMapType, this.normalScale.copy(e.normalScale), this.displacementMap = e.displacementMap, this.displacementScale = e.displacementScale, this.displacementBias = e.displacementBias, this.roughnessMap = e.roughnessMap, this.metalnessMap = e.metalnessMap, this.alphaMap = e.alphaMap, this.envMap = e.envMap, this.envMapRotation.copy(e.envMapRotation), this.envMapIntensity = e.envMapIntensity, this.wireframe = e.wireframe, this.wireframeLinewidth = e.wireframeLinewidth, this.wireframeLinecap = e.wireframeLinecap, this.wireframeLinejoin = e.wireframeLinejoin, this.flatShading = e.flatShading, this.fog = e.fog, this;
  }
}
const Sl = {
  enabled: !1,
  files: {},
  add: function(i, e) {
    this.enabled !== !1 && (this.files[i] = e);
  },
  get: function(i) {
    if (this.enabled !== !1)
      return this.files[i];
  },
  remove: function(i) {
    delete this.files[i];
  },
  clear: function() {
    this.files = {};
  }
};
class xm {
  constructor(e, t, n) {
    const o = this;
    let s = !1, r = 0, a = 0, l;
    const c = [];
    this.onStart = void 0, this.onLoad = e, this.onProgress = t, this.onError = n, this.itemStart = function(h) {
      a++, s === !1 && o.onStart !== void 0 && o.onStart(h, r, a), s = !0;
    }, this.itemEnd = function(h) {
      r++, o.onProgress !== void 0 && o.onProgress(h, r, a), r === a && (s = !1, o.onLoad !== void 0 && o.onLoad());
    }, this.itemError = function(h) {
      o.onError !== void 0 && o.onError(h);
    }, this.resolveURL = function(h) {
      return l ? l(h) : h;
    }, this.setURLModifier = function(h) {
      return l = h, this;
    }, this.addHandler = function(h, d) {
      return c.push(h, d), this;
    }, this.removeHandler = function(h) {
      const d = c.indexOf(h);
      return d !== -1 && c.splice(d, 2), this;
    }, this.getHandler = function(h) {
      for (let d = 0, u = c.length; d < u; d += 2) {
        const m = c[d], _ = c[d + 1];
        if (m.global && (m.lastIndex = 0), m.test(h))
          return _;
      }
      return null;
    };
  }
}
const bm = /* @__PURE__ */ new xm();
class da {
  constructor(e) {
    this.manager = e !== void 0 ? e : bm, this.crossOrigin = "anonymous", this.withCredentials = !1, this.path = "", this.resourcePath = "", this.requestHeader = {};
  }
  load() {
  }
  loadAsync(e, t) {
    const n = this;
    return new Promise(function(o, s) {
      n.load(e, o, t, s);
    });
  }
  parse() {
  }
  setCrossOrigin(e) {
    return this.crossOrigin = e, this;
  }
  setWithCredentials(e) {
    return this.withCredentials = e, this;
  }
  setPath(e) {
    return this.path = e, this;
  }
  setResourcePath(e) {
    return this.resourcePath = e, this;
  }
  setRequestHeader(e) {
    return this.requestHeader = e, this;
  }
}
da.DEFAULT_MATERIAL_NAME = "__DEFAULT";
class vm extends da {
  constructor(e) {
    super(e);
  }
  load(e, t, n, o) {
    this.path !== void 0 && (e = this.path + e), e = this.manager.resolveURL(e);
    const s = this, r = Sl.get(e);
    if (r !== void 0)
      return s.manager.itemStart(e), setTimeout(function() {
        t && t(r), s.manager.itemEnd(e);
      }, 0), r;
    const a = vo("img");
    function l() {
      h(), Sl.add(e, this), t && t(this), s.manager.itemEnd(e);
    }
    function c(d) {
      h(), o && o(d), s.manager.itemError(e), s.manager.itemEnd(e);
    }
    function h() {
      a.removeEventListener("load", l, !1), a.removeEventListener("error", c, !1);
    }
    return a.addEventListener("load", l, !1), a.addEventListener("error", c, !1), e.slice(0, 5) !== "data:" && this.crossOrigin !== void 0 && (a.crossOrigin = this.crossOrigin), s.manager.itemStart(e), a.src = e, a;
  }
}
class ym extends da {
  constructor(e) {
    super(e);
  }
  load(e, t, n, o) {
    const s = new Ct(), r = new vm(this.manager);
    return r.setCrossOrigin(this.crossOrigin), r.setPath(this.path), r.load(e, function(a) {
      s.image = a, s.needsUpdate = !0, t !== void 0 && t(s);
    }, n, o), s;
  }
}
class ua extends Pt {
  constructor(e, t = 1) {
    super(), this.isLight = !0, this.type = "Light", this.color = new ot(e), this.intensity = t;
  }
  dispose() {
  }
  copy(e, t) {
    return super.copy(e, t), this.color.copy(e.color), this.intensity = e.intensity, this;
  }
  toJSON(e) {
    const t = super.toJSON(e);
    return t.object.color = this.color.getHex(), t.object.intensity = this.intensity, this.groundColor !== void 0 && (t.object.groundColor = this.groundColor.getHex()), this.distance !== void 0 && (t.object.distance = this.distance), this.angle !== void 0 && (t.object.angle = this.angle), this.decay !== void 0 && (t.object.decay = this.decay), this.penumbra !== void 0 && (t.object.penumbra = this.penumbra), this.shadow !== void 0 && (t.object.shadow = this.shadow.toJSON()), this.target !== void 0 && (t.object.target = this.target.uuid), t;
  }
}
class Mm extends ua {
  constructor(e, t, n) {
    super(e, n), this.isHemisphereLight = !0, this.type = "HemisphereLight", this.position.copy(Pt.DEFAULT_UP), this.updateMatrix(), this.groundColor = new ot(t);
  }
  copy(e, t) {
    return super.copy(e, t), this.groundColor.copy(e.groundColor), this;
  }
}
const Ys = /* @__PURE__ */ new Mt(), wl = /* @__PURE__ */ new V(), El = /* @__PURE__ */ new V();
class Gc {
  constructor(e) {
    this.camera = e, this.intensity = 1, this.bias = 0, this.normalBias = 0, this.radius = 1, this.blurSamples = 8, this.mapSize = new Ye(512, 512), this.map = null, this.mapPass = null, this.matrix = new Mt(), this.autoUpdate = !0, this.needsUpdate = !1, this._frustum = new ca(), this._frameExtents = new Ye(1, 1), this._viewportCount = 1, this._viewports = [
      new ft(0, 0, 1, 1)
    ];
  }
  getViewportCount() {
    return this._viewportCount;
  }
  getFrustum() {
    return this._frustum;
  }
  updateMatrices(e) {
    const t = this.camera, n = this.matrix;
    wl.setFromMatrixPosition(e.matrixWorld), t.position.copy(wl), El.setFromMatrixPosition(e.target.matrixWorld), t.lookAt(El), t.updateMatrixWorld(), Ys.multiplyMatrices(t.projectionMatrix, t.matrixWorldInverse), this._frustum.setFromProjectionMatrix(Ys), n.set(
      0.5,
      0,
      0,
      0.5,
      0,
      0.5,
      0,
      0.5,
      0,
      0,
      0.5,
      0.5,
      0,
      0,
      0,
      1
    ), n.multiply(Ys);
  }
  getViewport(e) {
    return this._viewports[e];
  }
  getFrameExtents() {
    return this._frameExtents;
  }
  dispose() {
    this.map && this.map.dispose(), this.mapPass && this.mapPass.dispose();
  }
  copy(e) {
    return this.camera = e.camera.clone(), this.intensity = e.intensity, this.bias = e.bias, this.radius = e.radius, this.mapSize.copy(e.mapSize), this;
  }
  clone() {
    return new this.constructor().copy(this);
  }
  toJSON() {
    const e = {};
    return this.intensity !== 1 && (e.intensity = this.intensity), this.bias !== 0 && (e.bias = this.bias), this.normalBias !== 0 && (e.normalBias = this.normalBias), this.radius !== 1 && (e.radius = this.radius), (this.mapSize.x !== 512 || this.mapSize.y !== 512) && (e.mapSize = this.mapSize.toArray()), e.camera = this.camera.toJSON(!1).object, delete e.camera.matrix, e;
  }
}
const Tl = /* @__PURE__ */ new Mt(), po = /* @__PURE__ */ new V(), Zs = /* @__PURE__ */ new V();
class Sm extends Gc {
  constructor() {
    super(new Yt(90, 1, 0.5, 500)), this.isPointLightShadow = !0, this._frameExtents = new Ye(4, 2), this._viewportCount = 6, this._viewports = [
      // These viewports map a cube-map onto a 2D texture with the
      // following orientation:
      //
      //  xzXZ
      //   y Y
      //
      // X - Positive x direction
      // x - Negative x direction
      // Y - Positive y direction
      // y - Negative y direction
      // Z - Positive z direction
      // z - Negative z direction
      // positive X
      new ft(2, 1, 1, 1),
      // negative X
      new ft(0, 1, 1, 1),
      // positive Z
      new ft(3, 1, 1, 1),
      // negative Z
      new ft(1, 1, 1, 1),
      // positive Y
      new ft(3, 0, 1, 1),
      // negative Y
      new ft(1, 0, 1, 1)
    ], this._cubeDirections = [
      new V(1, 0, 0),
      new V(-1, 0, 0),
      new V(0, 0, 1),
      new V(0, 0, -1),
      new V(0, 1, 0),
      new V(0, -1, 0)
    ], this._cubeUps = [
      new V(0, 1, 0),
      new V(0, 1, 0),
      new V(0, 1, 0),
      new V(0, 1, 0),
      new V(0, 0, 1),
      new V(0, 0, -1)
    ];
  }
  updateMatrices(e, t = 0) {
    const n = this.camera, o = this.matrix, s = e.distance || n.far;
    s !== n.far && (n.far = s, n.updateProjectionMatrix()), po.setFromMatrixPosition(e.matrixWorld), n.position.copy(po), Zs.copy(n.position), Zs.add(this._cubeDirections[t]), n.up.copy(this._cubeUps[t]), n.lookAt(Zs), n.updateMatrixWorld(), o.makeTranslation(-po.x, -po.y, -po.z), Tl.multiplyMatrices(n.projectionMatrix, n.matrixWorldInverse), this._frustum.setFromProjectionMatrix(Tl);
  }
}
class wm extends ua {
  constructor(e, t, n = 0, o = 2) {
    super(e, t), this.isPointLight = !0, this.type = "PointLight", this.distance = n, this.decay = o, this.shadow = new Sm();
  }
  get power() {
    return this.intensity * 4 * Math.PI;
  }
  set power(e) {
    this.intensity = e / (4 * Math.PI);
  }
  dispose() {
    this.shadow.dispose();
  }
  copy(e, t) {
    return super.copy(e, t), this.distance = e.distance, this.decay = e.decay, this.shadow = e.shadow.clone(), this;
  }
}
class Em extends Gc {
  constructor() {
    super(new Nc(-5, 5, 5, -5, 0.5, 500)), this.isDirectionalLightShadow = !0;
  }
}
class Ks extends ua {
  constructor(e, t) {
    super(e, t), this.isDirectionalLight = !0, this.type = "DirectionalLight", this.position.copy(Pt.DEFAULT_UP), this.updateMatrix(), this.target = new Pt(), this.shadow = new Em();
  }
  dispose() {
    this.shadow.dispose();
  }
  copy(e) {
    return super.copy(e), this.target = e.target.clone(), this.shadow = e.shadow.clone(), this;
  }
}
class Al {
  constructor(e = 1, t = 0, n = 0) {
    return this.radius = e, this.phi = t, this.theta = n, this;
  }
  set(e, t, n) {
    return this.radius = e, this.phi = t, this.theta = n, this;
  }
  copy(e) {
    return this.radius = e.radius, this.phi = e.phi, this.theta = e.theta, this;
  }
  // restrict phi to be between EPS and PI-EPS
  makeSafe() {
    return this.phi = Math.max(1e-6, Math.min(Math.PI - 1e-6, this.phi)), this;
  }
  setFromVector3(e) {
    return this.setFromCartesianCoords(e.x, e.y, e.z);
  }
  setFromCartesianCoords(e, t, n) {
    return this.radius = Math.sqrt(e * e + t * t + n * n), this.radius === 0 ? (this.theta = 0, this.phi = 0) : (this.theta = Math.atan2(e, n), this.phi = Math.acos(Nt(t / this.radius, -1, 1))), this;
  }
  clone() {
    return new this.constructor().copy(this);
  }
}
class Tm extends gi {
  constructor(e, t = null) {
    super(), this.object = e, this.domElement = t, this.enabled = !0, this.state = -1, this.keys = {}, this.mouseButtons = { LEFT: null, MIDDLE: null, RIGHT: null }, this.touches = { ONE: null, TWO: null };
  }
  connect() {
  }
  disconnect() {
  }
  dispose() {
  }
  update() {
  }
}
typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: {
  revision: "170"
} }));
typeof window < "u" && (window.__THREE__ ? console.warn("WARNING: Multiple instances of Three.js being imported.") : window.__THREE__ = "170");
const Rl = { type: "change" }, fa = { type: "start" }, Wc = { type: "end" }, jo = new Tc(), Cl = new Hn(), Am = Math.cos(70 * nh.DEG2RAD), wt = new V(), Ht = 2 * Math.PI, ut = {
  NONE: -1,
  ROTATE: 0,
  DOLLY: 1,
  PAN: 2,
  TOUCH_ROTATE: 3,
  TOUCH_PAN: 4,
  TOUCH_DOLLY_PAN: 5,
  TOUCH_DOLLY_ROTATE: 6
}, Js = 1e-6;
class Rm extends Tm {
  constructor(e, t = null) {
    super(e, t), this.state = ut.NONE, this.enabled = !0, this.target = new V(), this.cursor = new V(), this.minDistance = 0, this.maxDistance = 1 / 0, this.minZoom = 0, this.maxZoom = 1 / 0, this.minTargetRadius = 0, this.maxTargetRadius = 1 / 0, this.minPolarAngle = 0, this.maxPolarAngle = Math.PI, this.minAzimuthAngle = -1 / 0, this.maxAzimuthAngle = 1 / 0, this.enableDamping = !1, this.dampingFactor = 0.05, this.enableZoom = !0, this.zoomSpeed = 1, this.enableRotate = !0, this.rotateSpeed = 1, this.enablePan = !0, this.panSpeed = 1, this.screenSpacePanning = !0, this.keyPanSpeed = 7, this.zoomToCursor = !1, this.autoRotate = !1, this.autoRotateSpeed = 2, this.keys = { LEFT: "ArrowLeft", UP: "ArrowUp", RIGHT: "ArrowRight", BOTTOM: "ArrowDown" }, this.mouseButtons = { LEFT: Wi.ROTATE, MIDDLE: Wi.DOLLY, RIGHT: Wi.PAN }, this.touches = { ONE: ki.ROTATE, TWO: ki.DOLLY_PAN }, this.target0 = this.target.clone(), this.position0 = this.object.position.clone(), this.zoom0 = this.object.zoom, this._domElementKeyEvents = null, this._lastPosition = new V(), this._lastQuaternion = new fi(), this._lastTargetPosition = new V(), this._quat = new fi().setFromUnitVectors(e.up, new V(0, 1, 0)), this._quatInverse = this._quat.clone().invert(), this._spherical = new Al(), this._sphericalDelta = new Al(), this._scale = 1, this._panOffset = new V(), this._rotateStart = new Ye(), this._rotateEnd = new Ye(), this._rotateDelta = new Ye(), this._panStart = new Ye(), this._panEnd = new Ye(), this._panDelta = new Ye(), this._dollyStart = new Ye(), this._dollyEnd = new Ye(), this._dollyDelta = new Ye(), this._dollyDirection = new V(), this._mouse = new Ye(), this._performCursorZoom = !1, this._pointers = [], this._pointerPositions = {}, this._controlActive = !1, this._onPointerMove = Pm.bind(this), this._onPointerDown = Cm.bind(this), this._onPointerUp = Lm.bind(this), this._onContextMenu = Fm.bind(this), this._onMouseWheel = Um.bind(this), this._onKeyDown = Nm.bind(this), this._onTouchStart = Om.bind(this), this._onTouchMove = km.bind(this), this._onMouseDown = Dm.bind(this), this._onMouseMove = Im.bind(this), this._interceptControlDown = zm.bind(this), this._interceptControlUp = Hm.bind(this), this.domElement !== null && this.connect(), this.update();
  }
  connect() {
    this.domElement.addEventListener("pointerdown", this._onPointerDown), this.domElement.addEventListener("pointercancel", this._onPointerUp), this.domElement.addEventListener("contextmenu", this._onContextMenu), this.domElement.addEventListener("wheel", this._onMouseWheel, { passive: !1 }), this.domElement.getRootNode().addEventListener("keydown", this._interceptControlDown, { passive: !0, capture: !0 }), this.domElement.style.touchAction = "none";
  }
  disconnect() {
    this.domElement.removeEventListener("pointerdown", this._onPointerDown), this.domElement.removeEventListener("pointermove", this._onPointerMove), this.domElement.removeEventListener("pointerup", this._onPointerUp), this.domElement.removeEventListener("pointercancel", this._onPointerUp), this.domElement.removeEventListener("wheel", this._onMouseWheel), this.domElement.removeEventListener("contextmenu", this._onContextMenu), this.stopListenToKeyEvents(), this.domElement.getRootNode().removeEventListener("keydown", this._interceptControlDown, { capture: !0 }), this.domElement.style.touchAction = "auto";
  }
  dispose() {
    this.disconnect();
  }
  getPolarAngle() {
    return this._spherical.phi;
  }
  getAzimuthalAngle() {
    return this._spherical.theta;
  }
  getDistance() {
    return this.object.position.distanceTo(this.target);
  }
  listenToKeyEvents(e) {
    e.addEventListener("keydown", this._onKeyDown), this._domElementKeyEvents = e;
  }
  stopListenToKeyEvents() {
    this._domElementKeyEvents !== null && (this._domElementKeyEvents.removeEventListener("keydown", this._onKeyDown), this._domElementKeyEvents = null);
  }
  saveState() {
    this.target0.copy(this.target), this.position0.copy(this.object.position), this.zoom0 = this.object.zoom;
  }
  reset() {
    this.target.copy(this.target0), this.object.position.copy(this.position0), this.object.zoom = this.zoom0, this.object.updateProjectionMatrix(), this.dispatchEvent(Rl), this.update(), this.state = ut.NONE;
  }
  update(e = null) {
    const t = this.object.position;
    wt.copy(t).sub(this.target), wt.applyQuaternion(this._quat), this._spherical.setFromVector3(wt), this.autoRotate && this.state === ut.NONE && this._rotateLeft(this._getAutoRotationAngle(e)), this.enableDamping ? (this._spherical.theta += this._sphericalDelta.theta * this.dampingFactor, this._spherical.phi += this._sphericalDelta.phi * this.dampingFactor) : (this._spherical.theta += this._sphericalDelta.theta, this._spherical.phi += this._sphericalDelta.phi);
    let n = this.minAzimuthAngle, o = this.maxAzimuthAngle;
    isFinite(n) && isFinite(o) && (n < -Math.PI ? n += Ht : n > Math.PI && (n -= Ht), o < -Math.PI ? o += Ht : o > Math.PI && (o -= Ht), n <= o ? this._spherical.theta = Math.max(n, Math.min(o, this._spherical.theta)) : this._spherical.theta = this._spherical.theta > (n + o) / 2 ? Math.max(n, this._spherical.theta) : Math.min(o, this._spherical.theta)), this._spherical.phi = Math.max(this.minPolarAngle, Math.min(this.maxPolarAngle, this._spherical.phi)), this._spherical.makeSafe(), this.enableDamping === !0 ? this.target.addScaledVector(this._panOffset, this.dampingFactor) : this.target.add(this._panOffset), this.target.sub(this.cursor), this.target.clampLength(this.minTargetRadius, this.maxTargetRadius), this.target.add(this.cursor);
    let s = !1;
    if (this.zoomToCursor && this._performCursorZoom || this.object.isOrthographicCamera)
      this._spherical.radius = this._clampDistance(this._spherical.radius);
    else {
      const r = this._spherical.radius;
      this._spherical.radius = this._clampDistance(this._spherical.radius * this._scale), s = r != this._spherical.radius;
    }
    if (wt.setFromSpherical(this._spherical), wt.applyQuaternion(this._quatInverse), t.copy(this.target).add(wt), this.object.lookAt(this.target), this.enableDamping === !0 ? (this._sphericalDelta.theta *= 1 - this.dampingFactor, this._sphericalDelta.phi *= 1 - this.dampingFactor, this._panOffset.multiplyScalar(1 - this.dampingFactor)) : (this._sphericalDelta.set(0, 0, 0), this._panOffset.set(0, 0, 0)), this.zoomToCursor && this._performCursorZoom) {
      let r = null;
      if (this.object.isPerspectiveCamera) {
        const a = wt.length();
        r = this._clampDistance(a * this._scale);
        const l = a - r;
        this.object.position.addScaledVector(this._dollyDirection, l), this.object.updateMatrixWorld(), s = !!l;
      } else if (this.object.isOrthographicCamera) {
        const a = new V(this._mouse.x, this._mouse.y, 0);
        a.unproject(this.object);
        const l = this.object.zoom;
        this.object.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.object.zoom / this._scale)), this.object.updateProjectionMatrix(), s = l !== this.object.zoom;
        const c = new V(this._mouse.x, this._mouse.y, 0);
        c.unproject(this.object), this.object.position.sub(c).add(a), this.object.updateMatrixWorld(), r = wt.length();
      } else
        console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."), this.zoomToCursor = !1;
      r !== null && (this.screenSpacePanning ? this.target.set(0, 0, -1).transformDirection(this.object.matrix).multiplyScalar(r).add(this.object.position) : (jo.origin.copy(this.object.position), jo.direction.set(0, 0, -1).transformDirection(this.object.matrix), Math.abs(this.object.up.dot(jo.direction)) < Am ? this.object.lookAt(this.target) : (Cl.setFromNormalAndCoplanarPoint(this.object.up, this.target), jo.intersectPlane(Cl, this.target))));
    } else if (this.object.isOrthographicCamera) {
      const r = this.object.zoom;
      this.object.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.object.zoom / this._scale)), r !== this.object.zoom && (this.object.updateProjectionMatrix(), s = !0);
    }
    return this._scale = 1, this._performCursorZoom = !1, s || this._lastPosition.distanceToSquared(this.object.position) > Js || 8 * (1 - this._lastQuaternion.dot(this.object.quaternion)) > Js || this._lastTargetPosition.distanceToSquared(this.target) > Js ? (this.dispatchEvent(Rl), this._lastPosition.copy(this.object.position), this._lastQuaternion.copy(this.object.quaternion), this._lastTargetPosition.copy(this.target), !0) : !1;
  }
  _getAutoRotationAngle(e) {
    return e !== null ? Ht / 60 * this.autoRotateSpeed * e : Ht / 60 / 60 * this.autoRotateSpeed;
  }
  _getZoomScale(e) {
    const t = Math.abs(e * 0.01);
    return Math.pow(0.95, this.zoomSpeed * t);
  }
  _rotateLeft(e) {
    this._sphericalDelta.theta -= e;
  }
  _rotateUp(e) {
    this._sphericalDelta.phi -= e;
  }
  _panLeft(e, t) {
    wt.setFromMatrixColumn(t, 0), wt.multiplyScalar(-e), this._panOffset.add(wt);
  }
  _panUp(e, t) {
    this.screenSpacePanning === !0 ? wt.setFromMatrixColumn(t, 1) : (wt.setFromMatrixColumn(t, 0), wt.crossVectors(this.object.up, wt)), wt.multiplyScalar(e), this._panOffset.add(wt);
  }
  // deltaX and deltaY are in pixels; right and down are positive
  _pan(e, t) {
    const n = this.domElement;
    if (this.object.isPerspectiveCamera) {
      const o = this.object.position;
      wt.copy(o).sub(this.target);
      let s = wt.length();
      s *= Math.tan(this.object.fov / 2 * Math.PI / 180), this._panLeft(2 * e * s / n.clientHeight, this.object.matrix), this._panUp(2 * t * s / n.clientHeight, this.object.matrix);
    } else this.object.isOrthographicCamera ? (this._panLeft(e * (this.object.right - this.object.left) / this.object.zoom / n.clientWidth, this.object.matrix), this._panUp(t * (this.object.top - this.object.bottom) / this.object.zoom / n.clientHeight, this.object.matrix)) : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."), this.enablePan = !1);
  }
  _dollyOut(e) {
    this.object.isPerspectiveCamera || this.object.isOrthographicCamera ? this._scale /= e : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."), this.enableZoom = !1);
  }
  _dollyIn(e) {
    this.object.isPerspectiveCamera || this.object.isOrthographicCamera ? this._scale *= e : (console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."), this.enableZoom = !1);
  }
  _updateZoomParameters(e, t) {
    if (!this.zoomToCursor)
      return;
    this._performCursorZoom = !0;
    const n = this.domElement.getBoundingClientRect(), o = e - n.left, s = t - n.top, r = n.width, a = n.height;
    this._mouse.x = o / r * 2 - 1, this._mouse.y = -(s / a) * 2 + 1, this._dollyDirection.set(this._mouse.x, this._mouse.y, 1).unproject(this.object).sub(this.object.position).normalize();
  }
  _clampDistance(e) {
    return Math.max(this.minDistance, Math.min(this.maxDistance, e));
  }
  //
  // event callbacks - update the object state
  //
  _handleMouseDownRotate(e) {
    this._rotateStart.set(e.clientX, e.clientY);
  }
  _handleMouseDownDolly(e) {
    this._updateZoomParameters(e.clientX, e.clientX), this._dollyStart.set(e.clientX, e.clientY);
  }
  _handleMouseDownPan(e) {
    this._panStart.set(e.clientX, e.clientY);
  }
  _handleMouseMoveRotate(e) {
    this._rotateEnd.set(e.clientX, e.clientY), this._rotateDelta.subVectors(this._rotateEnd, this._rotateStart).multiplyScalar(this.rotateSpeed);
    const t = this.domElement;
    this._rotateLeft(Ht * this._rotateDelta.x / t.clientHeight), this._rotateUp(Ht * this._rotateDelta.y / t.clientHeight), this._rotateStart.copy(this._rotateEnd), this.update();
  }
  _handleMouseMoveDolly(e) {
    this._dollyEnd.set(e.clientX, e.clientY), this._dollyDelta.subVectors(this._dollyEnd, this._dollyStart), this._dollyDelta.y > 0 ? this._dollyOut(this._getZoomScale(this._dollyDelta.y)) : this._dollyDelta.y < 0 && this._dollyIn(this._getZoomScale(this._dollyDelta.y)), this._dollyStart.copy(this._dollyEnd), this.update();
  }
  _handleMouseMovePan(e) {
    this._panEnd.set(e.clientX, e.clientY), this._panDelta.subVectors(this._panEnd, this._panStart).multiplyScalar(this.panSpeed), this._pan(this._panDelta.x, this._panDelta.y), this._panStart.copy(this._panEnd), this.update();
  }
  _handleMouseWheel(e) {
    this._updateZoomParameters(e.clientX, e.clientY), e.deltaY < 0 ? this._dollyIn(this._getZoomScale(e.deltaY)) : e.deltaY > 0 && this._dollyOut(this._getZoomScale(e.deltaY)), this.update();
  }
  _handleKeyDown(e) {
    let t = !1;
    switch (e.code) {
      case this.keys.UP:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateUp(Ht * this.rotateSpeed / this.domElement.clientHeight) : this._pan(0, this.keyPanSpeed), t = !0;
        break;
      case this.keys.BOTTOM:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateUp(-Ht * this.rotateSpeed / this.domElement.clientHeight) : this._pan(0, -this.keyPanSpeed), t = !0;
        break;
      case this.keys.LEFT:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateLeft(Ht * this.rotateSpeed / this.domElement.clientHeight) : this._pan(this.keyPanSpeed, 0), t = !0;
        break;
      case this.keys.RIGHT:
        e.ctrlKey || e.metaKey || e.shiftKey ? this._rotateLeft(-Ht * this.rotateSpeed / this.domElement.clientHeight) : this._pan(-this.keyPanSpeed, 0), t = !0;
        break;
    }
    t && (e.preventDefault(), this.update());
  }
  _handleTouchStartRotate(e) {
    if (this._pointers.length === 1)
      this._rotateStart.set(e.pageX, e.pageY);
    else {
      const t = this._getSecondPointerPosition(e), n = 0.5 * (e.pageX + t.x), o = 0.5 * (e.pageY + t.y);
      this._rotateStart.set(n, o);
    }
  }
  _handleTouchStartPan(e) {
    if (this._pointers.length === 1)
      this._panStart.set(e.pageX, e.pageY);
    else {
      const t = this._getSecondPointerPosition(e), n = 0.5 * (e.pageX + t.x), o = 0.5 * (e.pageY + t.y);
      this._panStart.set(n, o);
    }
  }
  _handleTouchStartDolly(e) {
    const t = this._getSecondPointerPosition(e), n = e.pageX - t.x, o = e.pageY - t.y, s = Math.sqrt(n * n + o * o);
    this._dollyStart.set(0, s);
  }
  _handleTouchStartDollyPan(e) {
    this.enableZoom && this._handleTouchStartDolly(e), this.enablePan && this._handleTouchStartPan(e);
  }
  _handleTouchStartDollyRotate(e) {
    this.enableZoom && this._handleTouchStartDolly(e), this.enableRotate && this._handleTouchStartRotate(e);
  }
  _handleTouchMoveRotate(e) {
    if (this._pointers.length == 1)
      this._rotateEnd.set(e.pageX, e.pageY);
    else {
      const n = this._getSecondPointerPosition(e), o = 0.5 * (e.pageX + n.x), s = 0.5 * (e.pageY + n.y);
      this._rotateEnd.set(o, s);
    }
    this._rotateDelta.subVectors(this._rotateEnd, this._rotateStart).multiplyScalar(this.rotateSpeed);
    const t = this.domElement;
    this._rotateLeft(Ht * this._rotateDelta.x / t.clientHeight), this._rotateUp(Ht * this._rotateDelta.y / t.clientHeight), this._rotateStart.copy(this._rotateEnd);
  }
  _handleTouchMovePan(e) {
    if (this._pointers.length === 1)
      this._panEnd.set(e.pageX, e.pageY);
    else {
      const t = this._getSecondPointerPosition(e), n = 0.5 * (e.pageX + t.x), o = 0.5 * (e.pageY + t.y);
      this._panEnd.set(n, o);
    }
    this._panDelta.subVectors(this._panEnd, this._panStart).multiplyScalar(this.panSpeed), this._pan(this._panDelta.x, this._panDelta.y), this._panStart.copy(this._panEnd);
  }
  _handleTouchMoveDolly(e) {
    const t = this._getSecondPointerPosition(e), n = e.pageX - t.x, o = e.pageY - t.y, s = Math.sqrt(n * n + o * o);
    this._dollyEnd.set(0, s), this._dollyDelta.set(0, Math.pow(this._dollyEnd.y / this._dollyStart.y, this.zoomSpeed)), this._dollyOut(this._dollyDelta.y), this._dollyStart.copy(this._dollyEnd);
    const r = (e.pageX + t.x) * 0.5, a = (e.pageY + t.y) * 0.5;
    this._updateZoomParameters(r, a);
  }
  _handleTouchMoveDollyPan(e) {
    this.enableZoom && this._handleTouchMoveDolly(e), this.enablePan && this._handleTouchMovePan(e);
  }
  _handleTouchMoveDollyRotate(e) {
    this.enableZoom && this._handleTouchMoveDolly(e), this.enableRotate && this._handleTouchMoveRotate(e);
  }
  // pointers
  _addPointer(e) {
    this._pointers.push(e.pointerId);
  }
  _removePointer(e) {
    delete this._pointerPositions[e.pointerId];
    for (let t = 0; t < this._pointers.length; t++)
      if (this._pointers[t] == e.pointerId) {
        this._pointers.splice(t, 1);
        return;
      }
  }
  _isTrackingPointer(e) {
    for (let t = 0; t < this._pointers.length; t++)
      if (this._pointers[t] == e.pointerId) return !0;
    return !1;
  }
  _trackPointer(e) {
    let t = this._pointerPositions[e.pointerId];
    t === void 0 && (t = new Ye(), this._pointerPositions[e.pointerId] = t), t.set(e.pageX, e.pageY);
  }
  _getSecondPointerPosition(e) {
    const t = e.pointerId === this._pointers[0] ? this._pointers[1] : this._pointers[0];
    return this._pointerPositions[t];
  }
  //
  _customWheelEvent(e) {
    const t = e.deltaMode, n = {
      clientX: e.clientX,
      clientY: e.clientY,
      deltaY: e.deltaY
    };
    switch (t) {
      case 1:
        n.deltaY *= 16;
        break;
      case 2:
        n.deltaY *= 100;
        break;
    }
    return e.ctrlKey && !this._controlActive && (n.deltaY *= 10), n;
  }
}
function Cm(i) {
  this.enabled !== !1 && (this._pointers.length === 0 && (this.domElement.setPointerCapture(i.pointerId), this.domElement.addEventListener("pointermove", this._onPointerMove), this.domElement.addEventListener("pointerup", this._onPointerUp)), !this._isTrackingPointer(i) && (this._addPointer(i), i.pointerType === "touch" ? this._onTouchStart(i) : this._onMouseDown(i)));
}
function Pm(i) {
  this.enabled !== !1 && (i.pointerType === "touch" ? this._onTouchMove(i) : this._onMouseMove(i));
}
function Lm(i) {
  switch (this._removePointer(i), this._pointers.length) {
    case 0:
      this.domElement.releasePointerCapture(i.pointerId), this.domElement.removeEventListener("pointermove", this._onPointerMove), this.domElement.removeEventListener("pointerup", this._onPointerUp), this.dispatchEvent(Wc), this.state = ut.NONE;
      break;
    case 1:
      const e = this._pointers[0], t = this._pointerPositions[e];
      this._onTouchStart({ pointerId: e, pageX: t.x, pageY: t.y });
      break;
  }
}
function Dm(i) {
  let e;
  switch (i.button) {
    case 0:
      e = this.mouseButtons.LEFT;
      break;
    case 1:
      e = this.mouseButtons.MIDDLE;
      break;
    case 2:
      e = this.mouseButtons.RIGHT;
      break;
    default:
      e = -1;
  }
  switch (e) {
    case Wi.DOLLY:
      if (this.enableZoom === !1) return;
      this._handleMouseDownDolly(i), this.state = ut.DOLLY;
      break;
    case Wi.ROTATE:
      if (i.ctrlKey || i.metaKey || i.shiftKey) {
        if (this.enablePan === !1) return;
        this._handleMouseDownPan(i), this.state = ut.PAN;
      } else {
        if (this.enableRotate === !1) return;
        this._handleMouseDownRotate(i), this.state = ut.ROTATE;
      }
      break;
    case Wi.PAN:
      if (i.ctrlKey || i.metaKey || i.shiftKey) {
        if (this.enableRotate === !1) return;
        this._handleMouseDownRotate(i), this.state = ut.ROTATE;
      } else {
        if (this.enablePan === !1) return;
        this._handleMouseDownPan(i), this.state = ut.PAN;
      }
      break;
    default:
      this.state = ut.NONE;
  }
  this.state !== ut.NONE && this.dispatchEvent(fa);
}
function Im(i) {
  switch (this.state) {
    case ut.ROTATE:
      if (this.enableRotate === !1) return;
      this._handleMouseMoveRotate(i);
      break;
    case ut.DOLLY:
      if (this.enableZoom === !1) return;
      this._handleMouseMoveDolly(i);
      break;
    case ut.PAN:
      if (this.enablePan === !1) return;
      this._handleMouseMovePan(i);
      break;
  }
}
function Um(i) {
  this.enabled === !1 || this.enableZoom === !1 || this.state !== ut.NONE || (i.preventDefault(), this.dispatchEvent(fa), this._handleMouseWheel(this._customWheelEvent(i)), this.dispatchEvent(Wc));
}
function Nm(i) {
  this.enabled === !1 || this.enablePan === !1 || this._handleKeyDown(i);
}
function Om(i) {
  switch (this._trackPointer(i), this._pointers.length) {
    case 1:
      switch (this.touches.ONE) {
        case ki.ROTATE:
          if (this.enableRotate === !1) return;
          this._handleTouchStartRotate(i), this.state = ut.TOUCH_ROTATE;
          break;
        case ki.PAN:
          if (this.enablePan === !1) return;
          this._handleTouchStartPan(i), this.state = ut.TOUCH_PAN;
          break;
        default:
          this.state = ut.NONE;
      }
      break;
    case 2:
      switch (this.touches.TWO) {
        case ki.DOLLY_PAN:
          if (this.enableZoom === !1 && this.enablePan === !1) return;
          this._handleTouchStartDollyPan(i), this.state = ut.TOUCH_DOLLY_PAN;
          break;
        case ki.DOLLY_ROTATE:
          if (this.enableZoom === !1 && this.enableRotate === !1) return;
          this._handleTouchStartDollyRotate(i), this.state = ut.TOUCH_DOLLY_ROTATE;
          break;
        default:
          this.state = ut.NONE;
      }
      break;
    default:
      this.state = ut.NONE;
  }
  this.state !== ut.NONE && this.dispatchEvent(fa);
}
function km(i) {
  switch (this._trackPointer(i), this.state) {
    case ut.TOUCH_ROTATE:
      if (this.enableRotate === !1) return;
      this._handleTouchMoveRotate(i), this.update();
      break;
    case ut.TOUCH_PAN:
      if (this.enablePan === !1) return;
      this._handleTouchMovePan(i), this.update();
      break;
    case ut.TOUCH_DOLLY_PAN:
      if (this.enableZoom === !1 && this.enablePan === !1) return;
      this._handleTouchMoveDollyPan(i), this.update();
      break;
    case ut.TOUCH_DOLLY_ROTATE:
      if (this.enableZoom === !1 && this.enableRotate === !1) return;
      this._handleTouchMoveDollyRotate(i), this.update();
      break;
    default:
      this.state = ut.NONE;
  }
}
function Fm(i) {
  this.enabled !== !1 && i.preventDefault();
}
function zm(i) {
  i.key === "Control" && (this._controlActive = !0, this.domElement.getRootNode().addEventListener("keyup", this._interceptControlUp, { passive: !0, capture: !0 }));
}
function Hm(i) {
  i.key === "Control" && (this._controlActive = !1, this.domElement.getRootNode().removeEventListener("keyup", this._interceptControlUp, { passive: !0, capture: !0 }));
}
class Vm extends Vc {
  constructor() {
    super();
    const e = new oo();
    e.deleteAttribute("uv");
    const t = new Hi({ side: Ot }), n = new Hi(), o = new wm(16777215, 900, 28, 2);
    o.position.set(0.418, 16.199, 0.3), this.add(o);
    const s = new mt(e, t);
    s.position.set(-0.757, 13.219, 0.717), s.scale.set(31.713, 28.305, 28.591), this.add(s);
    const r = new mt(e, n);
    r.position.set(-10.906, 2.009, 1.846), r.rotation.set(0, -0.195, 0), r.scale.set(2.328, 7.905, 4.651), this.add(r);
    const a = new mt(e, n);
    a.position.set(-5.607, -0.754, -0.758), a.rotation.set(0, 0.994, 0), a.scale.set(1.97, 1.534, 3.955), this.add(a);
    const l = new mt(e, n);
    l.position.set(6.167, 0.857, 7.803), l.rotation.set(0, 0.561, 0), l.scale.set(3.927, 6.285, 3.687), this.add(l);
    const c = new mt(e, n);
    c.position.set(-2.017, 0.018, 6.124), c.rotation.set(0, 0.333, 0), c.scale.set(2.002, 4.566, 2.064), this.add(c);
    const h = new mt(e, n);
    h.position.set(2.291, -0.756, -2.621), h.rotation.set(0, -0.286, 0), h.scale.set(1.546, 1.552, 1.496), this.add(h);
    const d = new mt(e, n);
    d.position.set(-2.193, -0.369, -5.547), d.rotation.set(0, 0.516, 0), d.scale.set(3.875, 3.487, 2.986), this.add(d);
    const u = new mt(e, Di(50));
    u.position.set(-16.116, 14.37, 8.208), u.scale.set(0.1, 2.428, 2.739), this.add(u);
    const m = new mt(e, Di(50));
    m.position.set(-16.109, 18.021, -8.207), m.scale.set(0.1, 2.425, 2.751), this.add(m);
    const _ = new mt(e, Di(17));
    _.position.set(14.904, 12.198, -1.832), _.scale.set(0.15, 4.265, 6.331), this.add(_);
    const g = new mt(e, Di(43));
    g.position.set(-0.462, 8.89, 14.52), g.scale.set(4.38, 5.441, 0.088), this.add(g);
    const p = new mt(e, Di(20));
    p.position.set(3.235, 11.486, -12.541), p.scale.set(2.5, 2, 0.1), this.add(p);
    const f = new mt(e, Di(100));
    f.position.set(0, 20, 0), f.scale.set(1, 0.1, 1), this.add(f);
  }
  dispose() {
    const e = /* @__PURE__ */ new Set();
    this.traverse((t) => {
      t.isMesh && (e.add(t.geometry), e.add(t.material));
    });
    for (const t of e)
      t.dispose();
  }
}
function Di(i) {
  const e = new la();
  return e.color.setScalar(i), e;
}
const se = Math.PI / 180, x = {
  add: (i, e) => [i[0] + e[0], i[1] + e[1], i[2] + e[2]],
  sub: (i, e) => [i[0] - e[0], i[1] - e[1], i[2] - e[2]],
  scale: (i, e) => [i[0] * e, i[1] * e, i[2] * e],
  dot: (i, e) => i[0] * e[0] + i[1] * e[1] + i[2] * e[2],
  cross: (i, e) => [i[1] * e[2] - i[2] * e[1], i[2] * e[0] - i[0] * e[2], i[0] * e[1] - i[1] * e[0]],
  len: (i) => Math.hypot(i[0], i[1], i[2]),
  dist: (i, e) => Math.hypot(i[0] - e[0], i[1] - e[1], i[2] - e[2]),
  norm: (i) => {
    const e = Math.hypot(i[0], i[1], i[2]) || 1;
    return [i[0] / e, i[1] / e, i[2] / e];
  },
  lerp: (i, e, t) => [i[0] + (e[0] - i[0]) * t, i[1] + (e[1] - i[1]) * t, i[2] + (e[2] - i[2]) * t]
}, L = {
  I: () => [1, 0, 0, 0, 1, 0, 0, 0, 1],
  mul: (i, e) => {
    const t = new Array(9);
    for (let n = 0; n < 3; n++) for (let o = 0; o < 3; o++)
      t[n * 3 + o] = i[n * 3] * e[o] + i[n * 3 + 1] * e[3 + o] + i[n * 3 + 2] * e[6 + o];
    return t;
  },
  T: (i) => [i[0], i[3], i[6], i[1], i[4], i[7], i[2], i[5], i[8]],
  vec: (i, e) => [i[0] * e[0] + i[1] * e[1] + i[2] * e[2], i[3] * e[0] + i[4] * e[1] + i[5] * e[2], i[6] * e[0] + i[7] * e[1] + i[8] * e[2]],
  col: (i, e) => [i[e], i[3 + e], i[6 + e]],
  fromCols: (i, e, t) => [i[0], e[0], t[0], i[1], e[1], t[1], i[2], e[2], t[2]],
  rotX: (i) => {
    const e = Math.cos(i), t = Math.sin(i);
    return [1, 0, 0, 0, e, -t, 0, t, e];
  },
  rotY: (i) => {
    const e = Math.cos(i), t = Math.sin(i);
    return [e, 0, t, 0, 1, 0, -t, 0, e];
  },
  rotZ: (i) => {
    const e = Math.cos(i), t = Math.sin(i);
    return [e, -t, 0, t, e, 0, 0, 0, 1];
  },
  axisAngle: (i, e) => {
    const [t, n, o] = x.norm(i), s = Math.cos(e), r = Math.sin(e), a = 1 - s;
    return [
      s + t * t * a,
      t * n * a - o * r,
      t * o * a + n * r,
      n * t * a + o * r,
      s + n * n * a,
      n * o * a - t * r,
      o * t * a - n * r,
      o * n * a + t * r,
      s + o * o * a
    ];
  },
  // scale along the axes of frame W (columns = axes): W diag(s) W^T
  scaleIn: (i, e) => L.mul(L.mul(i, [e[0], 0, 0, 0, e[1], 0, 0, 0, e[2]]), L.T(i)),
  // minimal rotation taking unit a to unit b
  between: (i, e) => {
    const t = x.dot(i, e), n = x.cross(i, e), o = x.len(n);
    if (o < 1e-9) {
      if (t > 0) return L.I();
      const s = Math.abs(i[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      return L.axisAngle(x.cross(i, s), Math.PI);
    }
    return L.axisAngle(n, Math.atan2(o, t));
  },
  // R = Rx(a) Rz(b) Ry(c)
  eulerXZY: (i, e, t) => L.mul(L.mul(L.rotX(i), L.rotZ(e)), L.rotY(t)),
  toEulerXZY: (i) => [Math.atan2(i[7], i[4]), -Math.asin(Math.max(-1, Math.min(1, i[1]))), Math.atan2(i[2], i[0])],
  // unit quaternion [w, x, y, z] of rotation matrix R (robust for all angles)
  toQuat: (i) => {
    const e = i[0] + i[4] + i[8];
    let t, n, o, s;
    if (e > 0) {
      const r = Math.sqrt(e + 1) * 2;
      t = r / 4, n = (i[7] - i[5]) / r, o = (i[2] - i[6]) / r, s = (i[3] - i[1]) / r;
    } else if (i[0] > i[4] && i[0] > i[8]) {
      const r = Math.sqrt(1 + i[0] - i[4] - i[8]) * 2;
      t = (i[7] - i[5]) / r, n = r / 4, o = (i[1] + i[3]) / r, s = (i[2] + i[6]) / r;
    } else if (i[4] > i[8]) {
      const r = Math.sqrt(1 + i[4] - i[0] - i[8]) * 2;
      t = (i[2] - i[6]) / r, n = (i[1] + i[3]) / r, o = r / 4, s = (i[5] + i[7]) / r;
    } else {
      const r = Math.sqrt(1 + i[8] - i[0] - i[4]) * 2;
      t = (i[3] - i[1]) / r, n = (i[2] + i[6]) / r, o = (i[5] + i[7]) / r, s = r / 4;
    }
    return [t, n, o, s];
  },
  // signed rotation angle of R about unit axis u (twist part of swing-twist decomposition), in (-pi, pi]
  twistAbout: (i, e) => {
    const [t, n, o, s] = L.toQuat(i);
    let r = 2 * Math.atan2(n * e[0] + o * e[1] + s * e[2], t);
    return r > Math.PI ? r -= 2 * Math.PI : r <= -Math.PI && (r += 2 * Math.PI), r;
  },
  orthonormalize: (i) => {
    let e = x.norm(L.col(i, 0)), t = L.col(i, 1);
    return t = x.norm(x.sub(t, x.scale(e, x.dot(e, t)))), L.fromCols(e, t, x.cross(e, t));
  }
};
function Gm(i) {
  const e = i.map((s) => s.slice()), t = 4, n = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  for (let s = 0; s < 40; s++) {
    let r = 0;
    for (let a = 0; a < t; a++) for (let l = a + 1; l < t; l++) r += e[a][l] * e[a][l];
    if (r < 1e-22) break;
    for (let a = 0; a < t; a++) for (let l = a + 1; l < t; l++) {
      if (Math.abs(e[a][l]) < 1e-300) continue;
      const c = (e[l][l] - e[a][a]) / (2 * e[a][l]), h = Math.sign(c || 1) / (Math.abs(c) + Math.sqrt(c * c + 1)), d = 1 / Math.sqrt(h * h + 1), u = h * d;
      for (let m = 0; m < t; m++) {
        const _ = e[m][a], g = e[m][l];
        e[m][a] = d * _ - u * g, e[m][l] = u * _ + d * g;
      }
      for (let m = 0; m < t; m++) {
        const _ = e[a][m], g = e[l][m];
        e[a][m] = d * _ - u * g, e[l][m] = u * _ + d * g;
      }
      for (let m = 0; m < t; m++) {
        const _ = n[m][a], g = n[m][l];
        n[m][a] = d * _ - u * g, n[m][l] = u * _ + d * g;
      }
    }
  }
  let o = 0;
  for (let s = 1; s < t; s++) e[s][s] > e[o][o] && (o = s);
  return [n[0][o], n[1][o], n[2][o], n[3][o]];
}
function Wm(i, e, t, n = 0) {
  let o = 0;
  const s = [0, 0, 0], r = [0, 0, 0];
  for (let S = 0; S < i.length; S++) {
    o += t[S];
    for (let M = 0; M < 3; M++)
      s[M] += t[S] * i[S][M], r[M] += t[S] * e[S][M];
  }
  for (let S = 0; S < 3; S++)
    s[S] /= o, r[S] /= o;
  const a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let S = 0; S < i.length; S++) for (let M = 0; M < 3; M++) for (let D = 0; D < 3; D++)
    a[M][D] += t[S] * (i[S][M] - s[M]) * (e[S][D] - r[D]);
  for (let S = 0; S < 3; S++) a[S][S] += n;
  const [l, c, h] = a[0], [d, u, m] = a[1], [_, g, p] = a[2], f = [
    [l + u + p, m - g, _ - h, c - d],
    [m - g, l - u - p, c + d, _ + h],
    [_ - h, c + d, -l + u - p, m + g],
    [c - d, _ + h, m + g, -l - u + p]
  ];
  let [y, v, b, A] = Gm(f);
  const E = Math.hypot(y, v, b, A);
  y /= E, v /= E, b /= E, A /= E;
  const T = [
    1 - 2 * (b * b + A * A),
    2 * (v * b - A * y),
    2 * (v * A + b * y),
    2 * (v * b + A * y),
    1 - 2 * (v * v + A * A),
    2 * (b * A - v * y),
    2 * (v * A - b * y),
    2 * (b * A + v * y),
    1 - 2 * (v * v + b * b)
  ], C = x.sub(r, L.vec(T, s));
  return { R: T, t: C };
}
const Pl = { male: {}, female: {} }, Vi = ["l", "r"], qn = {
  root: {
    x: { range: [-50, 50], unit: "m", doc: "pelvis centre, world X (body left when yaw = 0)" },
    y: { range: [-5, 5], unit: "m", doc: "pelvis centre height above the floor" },
    z: { range: [-50, 50], unit: "m", doc: "pelvis centre, world Z (forward when yaw = 0)" },
    pitch: { range: [-180, 180], doc: "forward lean of the whole body; 90 = horizontal face down (prone), -90 = face up (supine)" },
    yaw: { range: [-360, 360], doc: "heading about the vertical axis; positive turns to the body's left" },
    roll: { range: [-180, 180], doc: "sideways lean; positive leans to the body's right" }
  },
  spine: {
    flexion: { range: [-30, 85], doc: "trunk bends forward (+) / arches back (-); spread over the lumbar spine" },
    lateral: { range: [-35, 35], doc: "side bend, + to the left" },
    rotation: { range: [-45, 45], doc: "twist, + turns the chest to the left" }
  },
  neck: {
    flexion: { range: [-60, 60], doc: "chin to chest (+) / look up (-)" },
    lateral: { range: [-40, 40], doc: "ear to shoulder, + to the left" },
    rotation: { range: [-80, 80], doc: "+ turns the face to the left" }
  },
  scapula: {
    elevation: { range: [-10, 30], doc: "shrug (+) / depress (-)" },
    protraction: { range: [-25, 25], doc: "shoulder blade slides forward round the ribcage (+) / retracts, squeezing back (-)" },
    upward_rotation: { range: [-10, 30], doc: "extra upward rotation on top of the automatic scapulohumeral rhythm" }
  },
  shoulder: {
    plane: { range: [-90, 180], doc: "direction the upper arm is raised in: 0 = straight out to the side (abduction), 90 = straight forward (flexion), -90 = straight back (extension). Measured relative to the chest." },
    elevation: { range: [0, 180], default: 9, doc: "how far the upper arm is raised away from hanging straight down: 0 = vertical, 90 = horizontal, 180 = overhead. Defaults to 9 (arms relaxed, clear of the hips)" },
    rotation: { range: [-115, 95], doc: "axial rotation of the upper arm relative to the chest (shoulder blade included), + internal (medial), - external (lateral)" }
  },
  elbow: { flexion: { range: [0, 150], doc: "0 = straight" } },
  forearm: { pronation: { range: [-90, 90], doc: "-90 = fully supinated (palm forward/up, anatomical position), 0 = neutral (thumb forward/up), 90 = fully pronated (palm back/down)" } },
  wrist: {
    flexion: { range: [-95, 80], doc: "+ palm toward forearm, - extension (back of hand toward forearm); about -90 when leaning on a flat hand" },
    deviation: { range: [-35, 25], doc: "+ radial (toward thumb), - ulnar" }
  },
  fingers: { curl: { range: [-12, 100], unit: "%", doc: "0 = fingers straight, 100 = fist; slightly negative lays the fingers flat when the palm is on the floor" } },
  thumb: {
    curl: { range: [0, 100], unit: "%", doc: "0 = straight, 100 = folded across the palm" },
    abduction: { range: [-10, 60], doc: "thumb lifted away from the plane of the palm (palmar abduction): 0 = flat in the plane of the hand (e.g. hand flat on the floor), ~35 = relaxed" }
  },
  hip: {
    flexion: { range: [-30, 135], doc: "thigh forward/up (+), behind the body (-); above about 120 only with the knee bent" },
    abduction: { range: [-30, 50], doc: "thigh out to the side (+), across the midline (-)" },
    rotation: { range: [-45, 45], doc: "+ internal, - external" }
  },
  knee: { flexion: { range: [0, 150], doc: "0 = straight" } },
  ankle: {
    dorsiflexion: { range: [-50, 45], doc: "toes toward shin (+), pointing the foot (-); 45 is a deep squat or split squat with the heel down" },
    inversion: { range: [-25, 30], doc: "sole turns inward (+) / outward (-)" }
  },
  toes: { extension: { range: [-40, 90], doc: "toes bend up toward the shin (+), e.g. when on the balls/toes of the feet; curl down (-)" } }
}, Zr = /* @__PURE__ */ new Set(["root", "spine", "neck"]), Xm = {
  "spine.extension": ["flexion", -1],
  "neck.extension": ["flexion", -1],
  "shoulder.internal_rotation": ["rotation", 1],
  "shoulder.external_rotation": ["rotation", -1],
  "wrist.extension": ["flexion", -1],
  "wrist.radial_deviation": ["deviation", 1],
  "wrist.ulnar_deviation": ["deviation", -1],
  "forearm.supination": ["pronation", -1],
  "hip.extension": ["flexion", -1],
  "hip.adduction": ["abduction", -1],
  "hip.internal_rotation": ["rotation", 1],
  "hip.external_rotation": ["rotation", -1],
  "ankle.plantarflexion": ["dorsiflexion", -1],
  "ankle.eversion": ["inversion", -1],
  "toes.flexion": ["extension", -1],
  "scapula.retraction": ["protraction", -1],
  "scapula.depression": ["elevation", -1]
};
function Xc() {
  const i = [];
  for (const [e, t] of Object.entries(qn)) {
    const n = Zr.has(e) ? [e] : Vi.map((o) => `${e}_${o}`);
    for (const o of n) for (const s of Object.keys(t)) i.push(`${o}.${s}`);
  }
  return i;
}
function Ll(i, e = {}, t = [], n = "pose") {
  const o = { ...e }, s = Object.entries(i || {});
  s.sort((r, a) => (/_[lr]$/.test(r[0]) ? 1 : 0) - (/_[lr]$/.test(a[0]) ? 1 : 0));
  for (const [r, a] of s) {
    const l = r.match(/^(.*)_([lr])$/), c = l && qn[l[1]] && !Zr.has(l[1]) ? l[1] : r, h = l && c === l[1] ? [l[2]] : Vi;
    if (!qn[c]) {
      t.push(`${n}: unknown joint "${r}"`);
      continue;
    }
    if (typeof a != "object" || a === null) {
      t.push(`${n}: joint "${r}" must be an object of DOF values`);
      continue;
    }
    const d = Zr.has(c) ? [c] : h.map((m) => `${c}_${m}`);
    let u = { ...a };
    if (c === "shoulder" && (u.flexion !== void 0 || u.abduction !== void 0 || u.extension !== void 0)) {
      const m = (u.flexion ?? 0) - (u.extension ?? 0), _ = u.abduction ?? 0;
      (u.elevation !== void 0 || u.plane !== void 0) && t.push(`${n}: shoulder "${r}": use either plane+elevation or flexion/abduction, not both`), u.elevation = Math.min(180, Math.hypot(m, _)), u.plane = Math.hypot(m, _) < 1e-6 ? 0 : Math.atan2(m, _) / se, delete u.flexion, delete u.abduction, delete u.extension;
    }
    for (const [m, _] of Object.entries(u)) {
      let g = m, p = 1;
      const f = Xm[`${c}.${m}`];
      if (f && ([g, p] = f), !qn[c][g]) {
        t.push(`${n}: joint "${r}" has no DOF "${m}" (valid: ${Object.keys(qn[c]).join(", ")})`);
        continue;
      }
      if (typeof _ != "number" || !Number.isFinite(_)) {
        t.push(`${n}: ${r}.${m} must be a number`);
        continue;
      }
      for (const y of d) o[`${y}.${g}`] = _ * p;
    }
  }
  return o;
}
const Dl = {
  male: { height: null, ...Pl.male },
  female: { height: null, ...Pl.female }
}, Il = {
  slim: { muscle: 0.85, body_fat: 0.2 },
  athletic: { muscle: 1, body_fat: 0.25 },
  average: { muscle: 0.85, body_fat: 0.5 },
  muscular: { muscle: 1.35, body_fat: 0.3 },
  overweight: { muscle: 0.9, body_fat: 0.75 },
  obese: { muscle: 0.9, body_fat: 1 }
}, Kr = {
  sex: "male",
  height: null,
  // metres, standing (null = the figure's own height)
  torso_length: 1,
  arm_length: 1,
  leg_length: 1,
  neck_length: 1,
  shoulder_width: 1,
  hip_width: 1,
  chest_depth: 1,
  head_size: 1,
  hand_size: 1,
  foot_size: 1,
  muscle: 1,
  muscle_arms: 1,
  muscle_legs: 1,
  muscle_torso: 1,
  body_fat: 0.25
  // 0 = very lean, 0.25 = athletic, 0.5 = average, 0.75 = overweight, 1 = obese
}, qm = /^(heel|ball|foot|toes)_/, Ul = ["l5", "l4", "l3", "l2", "l1", "thorax"], Nl = ["c7", "c6", "c5", "c4", "c3", "c2", "c1", "head"], $m = [0.1, 0.1, 0.1, 0.1, 0.1, 0.12, 0.13, 0.25], jm = [0.07, 0.07, 0.08, 0.08, 0.08, 0.08, 0.46, 0.08], Ol = [85, 105, 70], Bm = [30, 55, 75];
function Ym(i, e, t, n) {
  const o = n === "l" ? 1 : -1, s = (C) => L.mul(xo(C.plane * se, C.elevation * se, o), L.rotY(-o * C.rotation * se)), r = L.toQuat(s(i));
  let a = L.toQuat(s(e));
  r[0] * a[0] + r[1] * a[1] + r[2] * a[2] + r[3] * a[3] < 0 && (a = a.map((C) => -C));
  const l = Math.min(1, r[0] * a[0] + r[1] * a[1] + r[2] * a[2] + r[3] * a[3]), c = Math.acos(l), h = c < 1e-6 ? 1 - t : Math.sin((1 - t) * c) / Math.sin(c), d = c < 1e-6 ? t : Math.sin(t * c) / Math.sin(c), [u, m, _, g] = r.map((C, S) => C * h + a[S] * d), p = Math.hypot(u, m, _, g), f = [u / p, m / p, _ / p, g / p], y = [
    1 - 2 * (f[2] ** 2 + f[3] ** 2),
    2 * (f[1] * f[2] - f[0] * f[3]),
    2 * (f[1] * f[3] + f[0] * f[2]),
    2 * (f[1] * f[2] + f[0] * f[3]),
    1 - 2 * (f[1] ** 2 + f[3] ** 2),
    2 * (f[2] * f[3] - f[0] * f[1]),
    2 * (f[1] * f[3] - f[0] * f[2]),
    2 * (f[2] * f[3] + f[0] * f[1]),
    1 - 2 * (f[1] ** 2 + f[2] ** 2)
  ], v = x.scale(L.col(y, 1), -1), b = Math.acos(Math.max(-1, Math.min(1, -v[1]))), E = Math.sin(b) < 0.02 ? (i.plane + (e.plane - i.plane) * t) * se : Math.atan2(v[2], o * v[0]), T = L.mul(L.T(xo(E, b, o)), y);
  return { plane: E / se, elevation: b / se, rotation: -o * Math.atan2(T[2], T[0]) / se };
}
function xo(i, e, t) {
  const n = [t * Math.cos(i), 0, Math.sin(i)];
  return L.axisAngle(x.cross([0, -1, 0], n), e);
}
class Zm {
  constructor(e) {
    this.json = e, this.segments = e.segments.map((t, n) => ({ index: n, name: t.name, parentName: t.parent, center: t.center, W: L.T(t.frame.flat()) })), this.byName = Object.fromEntries(this.segments.map((t) => [t.name, t]));
    for (const t of this.segments)
      t.parent = t.parentName ? this.byName[t.parentName].index : -1, t.children = [];
    for (const t of this.segments) t.parent >= 0 && this.segments[t.parent].children.push(t.index);
    for (const t of this.segments) {
      t.subtree = [];
      const n = [t.index];
      for (; n.length; ) {
        const o = n.pop();
        t.subtree.push(o), n.push(...this.segments[o].children);
      }
    }
    this.n = this.segments.length, this.twist = (e.twist_helpers || []).map((t) => ({ name: t.name, f: t.f, base: this.byName[t.base].index, seg: this.byName[t.seg].index })), this.nSkin = this.n + this.twist.length, this.skinNames = [...this.segments.map((t) => t.name), ...this.twist.map((t) => t.name)], this.matrixNames = [...this.segments.map((t) => t.name), "forearm_tw1_l", "forearm_tw2_l", "forearm_tw1_r", "forearm_tw2_r"], this.nm = this.matrixNames.length, this.effectors = {};
    for (const [t, n] of Object.entries(e.effectors)) {
      const o = /_[lr]$/.test(t) ? n.position : [0, n.position[1], n.position[2]];
      this.effectors[t] = { name: t, segment: this.byName[n.segment].index, position: o, W: n.frame ? L.T(n.frame.flat()) : L.I() };
    }
    this.parts = e.parts, this.restValues = {}, this._buildJoints(), this.setBody({});
  }
  _seg(e) {
    return this.byName[e];
  }
  _buildJoints() {
    const e = (r) => this.byName[r], t = this.restValues, n = L.I(), o = (r, a) => L.mul(L.T(r), a), s = (r, a, l, c, h) => {
      r.F = a, r.Ft = L.T(a), r.op = l, r.fn = c, r.ArestT = L.T(h);
    };
    s(e("pelvis"), n, -1, () => n, n), Ul.forEach((r) => {
      const a = 1 / Ul.length;
      s(e(r), n, e(r).parent, (l) => L.eulerXZY(a * l["spine.flexion"] * se, -a * l["spine.lateral"] * se, a * l["spine.rotation"] * se), n);
    }), Nl.forEach((r, a) => {
      s(e(r), n, e(r).parent, (l) => L.eulerXZY($m[a] * l["neck.flexion"] * se, -l["neck.lateral"] * se / Nl.length, jm[a] * l["neck.rotation"] * se), n);
    });
    for (const r of Vi) {
      const a = r === "l" ? 1 : -1, l = (p, f) => `${p}_${r}.${f}`, c = e("thorax").index, h = (p) => Math.max(0, p[l("shoulder", "elevation")] - 20);
      s(e("clavicle_" + r), n, c, (p) => L.eulerXZY(0, a * (p[l("scapula", "elevation")] + 0.15 * h(p)) * se, -a * p[l("scapula", "protraction")] * se), n), s(e("scapula_" + r), n, c, (p) => L.mul(L.rotY(-a * p[l("scapula", "protraction")] * se), L.rotZ(a * (p[l("scapula", "upward_rotation")] + 0.33 * h(p)) * se)), n);
      const d = e("humerus_" + r);
      s(d, n, c, (p) => L.mul(xo(p[l("shoulder", "plane")] * se, p[l("shoulder", "elevation")] * se, a), L.rotY(-a * p[l("shoulder", "rotation")] * se)), d.W);
      {
        const p = x.scale(L.col(d.W, 1), -1), f = Math.acos(Math.max(-1, Math.min(1, -p[1]))), y = Math.atan2(p[2], a * p[0]), v = L.mul(L.T(xo(y, f, a)), d.W);
        t[l("shoulder", "plane")] = y / se, t[l("shoulder", "elevation")] = f / se, t[l("shoulder", "rotation")] = -a * Math.atan2(v[2], v[0]) / se;
      }
      const u = (p, f, y, v) => {
        const b = o(f, p.W), A = L.toEulerXZY(b);
        s(p, f, p.parent, (E) => L.eulerXZY(...y(E, A)), L.eulerXZY(...A)), v(A);
      };
      u(e("ulna_" + r), d.W, (p, f) => [-p[l("elbow", "flexion")] * se, f[1], f[2]], (p) => {
        t[l("elbow", "flexion")] = -p[0] / se;
      });
      {
        const p = e("ulna_" + r), f = e("radius_" + r), y = x.norm(this.json.extra["forearm_axis_" + r]), v = L.col(p.W, 0), b = L.col(f.W, 0), A = L.col(p.W, 1), E = Math.atan2(x.dot(x.cross(v, b), A), x.dot(v, b)), T = a * -1 * E / se - 90;
        t[l("forearm", "pronation")] = T, s(f, n, f.parent, (C) => L.axisAngle(y, -a * C[l("forearm", "pronation")] * se), L.axisAngle(y, -a * T * se)), f.twistAxis = y, f.twistCenter = -a * (0 - T) * se, f.unwrapTwist = (C) => {
          let S = C - f.twistCenter;
          return S -= 2 * Math.PI * Math.round(S / (2 * Math.PI)), f.twistCenter + S;
        };
      }
      u(
        e("hand_" + r),
        e("radius_" + r).W,
        (p, f) => [-p[l("wrist", "flexion")] * se, a * p[l("wrist", "deviation")] * se, f[2]],
        (p) => {
          t[l("wrist", "flexion")] = -p[0] / se, t[l("wrist", "deviation")] = a * p[1] / se;
        }
      );
      let m = 0, _ = 0;
      for (let p = 2; p <= 5; p++) for (let f = 1; f <= 3; f++) {
        const y = e(`finger${p}${f}_${r}`);
        u(
          y,
          this.segments[y.parent].W,
          (v, b) => [-v[l("fingers", "curl")] / 100 * Ol[f - 1] * se, b[1], b[2]],
          (v) => {
            m += -v[0] / se / Ol[f - 1] * 100, _++;
          }
        );
      }
      t[l("fingers", "curl")] = Math.max(0, m / _), m = 0;
      const g = L.col(e("hand_" + r).W, 2);
      for (let p = 1; p <= 3; p++) {
        const f = e(`thumb${p}_${r}`), y = p === 1 ? e("hand_" + r).W : this.segments[f.parent].W, v = L.toEulerXZY(o(y, f.W)), b = (C) => L.eulerXZY(v[0] - C[l("thumb", "curl")] / 100 * Bm[p - 1] * se, v[1], v[2]);
        if (p > 1) {
          s(f, y, f.parent, b, L.eulerXZY(...v));
          continue;
        }
        const A = x.scale(L.col(f.W, 1), -1), E = Math.asin(Math.max(-1, Math.min(1, x.dot(A, g)))), T = L.vec(L.T(y), x.norm(x.cross(A, g)));
        t[l("thumb", "abduction")] = E / se, s(f, y, f.parent, (C) => L.mul(L.axisAngle(T, C[l("thumb", "abduction")] * se - E), b(C)), L.eulerXZY(...v));
      }
      t[l("thumb", "curl")] = 0, u(
        e("femur_" + r),
        n,
        (p) => [-p[l("hip", "flexion")] * se, a * p[l("hip", "abduction")] * se, -a * p[l("hip", "rotation")] * se],
        (p) => {
          t[l("hip", "flexion")] = -p[0] / se, t[l("hip", "abduction")] = a * p[1] / se, t[l("hip", "rotation")] = -a * p[2] / se;
        }
      ), u(e("tibia_" + r), e("femur_" + r).W, (p, f) => [p[l("knee", "flexion")] * se, f[1], f[2]], (p) => {
        t[l("knee", "flexion")] = p[0] / se;
      }), u(
        e("foot_" + r),
        e("tibia_" + r).W,
        (p, f) => [-p[l("ankle", "dorsiflexion")] * se, -a * p[l("ankle", "inversion")] * se, f[2]],
        (p) => {
          t[l("ankle", "dorsiflexion")] = -p[0] / se, t[l("ankle", "inversion")] = -a * p[1] / se;
        }
      ), u(e("toes_" + r), e("foot_" + r).W, (p, f) => [-p[l("toes", "extension")] * se, f[1], f[2]], (p) => {
        t[l("toes", "extension")] = -p[0] / se;
      });
      for (const p of ["elevation", "protraction", "upward_rotation"]) t[l("scapula", p)] = 0;
    }
    for (const r of ["spine", "neck"]) for (const a of Object.keys(qn[r])) t[`${r}.${a}`] = 0;
    for (const r of ["x", "z", "pitch", "yaw", "roll"]) t[`root.${r}`] = 0;
    t["root.y"] = this._seg("pelvis").center[1];
  }
  /** Neutral standing pose: every angle 0, pelvis at standing height. */
  neutralValues() {
    const e = {};
    for (const t of Xc()) {
      const [n, o] = t.split(".");
      e[t] = qn[n.replace(/_[lr]$/, "")][o].default ?? 0;
    }
    return e["root.y"] = this.standingHeight, e;
  }
  /** Set body proportions (see DEFAULT_BODY). Unknown keys are reported in the returned array. */
  setBody(e, t = this.footwear ?? 0) {
    this.footwear = t;
    const n = { ...Kr }, o = [];
    e?.build != null && (Il[e.build] ? Object.assign(n, Il[e.build], { build: e.build }) : o.push(`build=${e.build}`));
    for (const [c, h] of Object.entries(e || {}))
      c !== "build" && (c === "sex" ? Dl[h] ? n.sex = h : o.push(`sex=${h}`) : c in n && typeof h == "number" ? n[c] = h : o.push(c));
    const s = Dl[n.sex];
    this.female = 0;
    const r = this.baseHeight ??= this._measureHeight();
    typeof e?.height != "number" && (n.height = s.height ?? r), this.body = n;
    const a = (c) => (n[c] ?? 1) * (s[c] ?? 1), l = n.height / r;
    this.globalScale = l;
    for (const c of this.segments) {
      const h = c.name;
      let d = [1, 1, 1], u = 1;
      const m = (v, b) => {
        d = [1, v, 1], u = b;
      };
      h === "pelvis" ? (d = [a("hip_width"), a("pelvis_height"), 1], u = a("muscle_legs") * 0.5 + a("muscle_torso") * 0.5) : /^l\d$/.test(h) ? (d = [1, a("torso_length"), 1], u = a("muscle_torso") * a("waist")) : h === "thorax" ? (d = [a("shoulder_width"), a("torso_length"), a("chest_depth")], u = a("muscle_torso")) : /^c\d$/.test(h) ? (d = [1, a("neck_length"), 1], u = a("muscle_torso") * a("neck_girth")) : h === "head" ? (d = [a("head_size"), a("head_size"), a("head_size")], u = 1) : /^clavicle/.test(h) ? (d = [a("shoulder_width"), 1, 1], u = a("muscle_torso")) : /^scapula/.test(h) ? (d = [a("shoulder_width") ** 0.5, 1, 1], u = a("muscle_torso")) : /^humerus/.test(h) ? m(a("arm_length") * a("upperarm_length"), a("muscle_arms")) : /^(ulna|radius)/.test(h) ? m(a("arm_length") * a("forearm_length"), a("muscle_arms")) : /^hand/.test(h) ? d = [a("hand_size"), a("hand_size") * a("palm_length"), a("hand_size")] : /^(thumb|finger)/.test(h) ? d = [a("hand_size"), a("hand_size"), a("hand_size")] : /^femur/.test(h) ? m(a("leg_length") * a("thigh_length"), a("muscle_legs")) : /^tibia/.test(h) ? m(a("leg_length") * a("shank_length"), a("muscle_legs")) : /^(foot|toes)/.test(h) && (d = [a("foot_size"), a("foot_size"), a("foot_size")]);
      const _ = n.muscle * u, g = /^(pelvis|l\d|thorax|c\d|clavicle|scapula)/.test(h), p = /^(l\d|c\d)/.test(h), f = g ? p ? 1 + (_ - 1) * 0.6 : 1 + Math.max(0, _ - 1) * 0.45 : _, y = /^(head|hand|thumb|finger|foot|toes)/.test(h);
      c.SB = L.scaleIn(c.W, d.map((v) => v * l)), c.SM = y ? c.SB : L.scaleIn(c.W, [d[0] * f * l, d[1] * l, d[2] * f * l]);
    }
    for (let c = 0; c < 2; c++) {
      this.standingHeight = 0;
      const h = this.fk(this.neutralValues());
      let d = 1 / 0;
      for (const m of ["heel_l", "heel_r", "ball_l", "ball_r"]) d = Math.min(d, this.effector(h, m).pos[1]);
      this.standingHeight = -d;
      const u = n.height / (this.effector(h, "head_top").pos[1] - d);
      if (c === 1 || Math.abs(u - 1) < 1e-6) break;
      for (const m of this.segments)
        m.SB = m.SB.map((_) => _ * u), m.SM = m.SM.map((_) => _ * u);
      this.globalScale *= u;
    }
    return o;
  }
  _measureHeight() {
    for (const n of this.segments)
      n.SB = L.I(), n.SM = L.I();
    this.standingHeight = 0;
    const e = this.fk(this.neutralValues());
    let t = 1 / 0;
    for (const n of ["heel_l", "heel_r", "ball_l", "ball_r"]) t = Math.min(t, this.effector(e, n).pos[1]);
    return this.effector(e, "head_top").pos[1] - t;
  }
  /**
   * Keep limbs out of the body: a heavier or more muscular body carries its arms further from its sides and stands
   * with its thighs further apart. `this.clearance` = { arm, hip } in degrees is measured on the actual body surface
   * (persona.js applyBodyShape); here a pose whose arms hang close to the trunk, or whose legs are close together,
   * is opened by just that much. Poses that are already clear are left alone. Mutates and returns `values`.
   */
  adaptValues(e) {
    const t = this.clearance;
    if (!t) return e;
    const n = (o, s, r) => Math.min(1, Math.max(0, (r - o) / (r - s)));
    for (const o of Vi) {
      if (t.arm > 0.05) {
        const s = e[`shoulder_${o}.plane`] * se, r = e[`shoulder_${o}.elevation`] * se, a = t.arm * se * n(r / se, 35, 75), l = [Math.cos(s) * Math.sin(r), -Math.cos(r), Math.sin(s) * Math.sin(r)], c = Math.atan2(l[0], -l[1]);
        if (a > c && l[1] < 0) {
          const h = a - c, d = l[0] * Math.cos(h) - l[1] * Math.sin(h), u = l[0] * Math.sin(h) + l[1] * Math.cos(h), m = Math.acos(Math.max(-1, Math.min(1, -u)));
          e[`shoulder_${o}.elevation`] = m / se, Math.sin(m) > 1e-4 && (e[`shoulder_${o}.plane`] = Math.atan2(l[2], d) / se);
        }
      }
      if (t.hip > 0.05) {
        const s = t.hip * n(e[`hip_${o}.flexion`], 70, 110);
        e[`hip_${o}.abduction`] < s && (e[`hip_${o}.abduction`] = s);
      }
    }
    return e;
  }
  /** Forward kinematics. `values` must contain every canonical key. Returns a state {R, p, values}. */
  fk(e) {
    const t = this.n, n = new Array(t), o = new Array(t), s = L.mul(L.mul(L.rotY(e["root.yaw"] * se), L.rotX(e["root.pitch"] * se)), L.rotZ(e["root.roll"] * se));
    for (let a = 0; a < t; a++) {
      const l = this.segments[a];
      if (l.parent < 0) {
        n[a] = s;
        continue;
      }
      const c = l.fn(e), h = L.mul(L.mul(L.mul(l.F, c), l.ArestT), l.Ft);
      n[a] = L.mul(n[l.op], h);
    }
    const r = { R: n, p: o, values: e, rootPos: [e["root.x"], e["root.y"], e["root.z"]] };
    return this.positions(r), r;
  }
  /** Recompute joint-centre world positions from segment rotations. */
  positions(e) {
    const { R: t, p: n } = e;
    for (let o = 0; o < this.n; o++) {
      const s = this.segments[o];
      if (s.parent < 0) {
        n[o] = e.rootPos.slice();
        continue;
      }
      const r = this.segments[s.parent];
      n[o] = x.add(n[s.parent], L.vec(t[s.parent], L.vec(r.SB, x.sub(s.center, r.center))));
    }
  }
  /** World position of a rest-space point rigidly attached to a segment. */
  pointOn(e, t, n) {
    const o = this.segments[t];
    return x.add(e.p[t], L.vec(e.R[t], L.vec(o.SB, x.sub(n, o.center))));
  }
  /** World position and orientation (columns: side, up/proximal, front/palmar) of a named effector. */
  effector(e, t) {
    const n = this.effectors[t];
    if (!n) throw new Error(`unknown effector "${t}"`);
    const o = this.effectorOffsets?.[t], s = L.mul(e.R[n.segment], n.W), r = this.pointOn(e, n.segment, o ? x.add(n.position, o) : n.position);
    if (this.footwear && qm.test(t)) {
      const a = L.col(s, 1);
      return { pos: x.sub(r, x.scale(a, this.footwear)), R: s };
    }
    return { pos: r, R: s };
  }
  /** Rotate a segment and everything below it by world rotation Q (joint positions must be recomputed afterwards). */
  rotateSubtree(e, t, n) {
    n = L.orthonormalize(n);
    for (const o of this.segments[t].subtree) e.R[o] = L.mul(n, e.R[o]);
  }
  /** 3x4 skinning matrices (row-major, 12 floats each): every segment, then the forearm twist steps. kind: 'bone' | 'muscle'. */
  skinMatrices(e, t = "bone", n = new Float32Array(this.nSkin * 12)) {
    for (let o = 0; o < this.n; o++) {
      const s = this.segments[o], r = L.mul(e.R[o], t === "muscle" ? s.SM : s.SB), a = x.sub(e.p[o], L.vec(r, s.center));
      n.set([r[0], r[1], r[2], a[0], r[3], r[4], r[5], a[1], r[6], r[7], r[8], a[2]], o * 12);
    }
    return this.twist.forEach((o, s) => {
      const r = this.segments[o.base], a = this.segments[o.seg], l = a.unwrapTwist(L.twistAbout(L.mul(L.T(e.R[r.index]), e.R[a.index]), a.twistAxis)), c = L.mul(L.mul(e.R[r.index], L.axisAngle(a.twistAxis, l * o.f)), t === "muscle" ? a.SM : a.SB), h = x.sub(e.p[a.index], L.vec(c, a.center));
      n.set([c[0], c[1], c[2], h[0], c[3], c[4], c[5], h[1], c[6], c[7], c[8], h[2]], (this.n + s) * 12);
    }), n;
  }
  /**
   * Matrices for the skin / clothes layer: the n segment matrices (bone scale, no muscle girth: body shape there
   * comes from morphs) followed by forearm twist helpers. A forearm turns up to 180 degrees between elbow and wrist;
   * spreading that over ulna -> two intermediate steps -> radius keeps the skin from collapsing.
   */
  personaMatrices(e, t = new Float32Array(this.nm * 12)) {
    this.skinMatrices(e, "bone", t);
    let n = this.n;
    for (const o of Vi) {
      const s = this.byName["ulna_" + o], r = this.byName["radius_" + o], a = L.mul(L.T(e.R[s.index]), e.R[r.index]), l = r.unwrapTwist(L.twistAbout(a, r.twistAxis));
      for (const c of [1 / 3, 2 / 3]) {
        const h = L.mul(L.mul(e.R[s.index], L.axisAngle(r.twistAxis, l * c)), r.SB), d = x.sub(e.p[r.index], L.vec(h, r.center));
        t.set([h[0], h[1], h[2], d[0], h[3], h[4], h[5], d[1], h[6], h[7], h[8], d[2]], n * 12), n++;
      }
    }
    return t;
  }
  /** Recover the main anatomical joint angles from a (possibly IK-modified) state. */
  solvedAngles(e) {
    const t = {}, n = (s) => this.byName[s], o = (s) => L.mul(L.mul(L.mul(s.Ft, L.mul(L.T(e.R[s.op]), e.R[s.index])), s.F), L.T(s.ArestT));
    for (const s of Vi) {
      const r = s === "l" ? 1 : -1, a = (p, f) => `${p}_${s}.${f}`, l = o(n("humerus_" + s)), c = x.scale(L.col(l, 1), -1), h = Math.acos(Math.max(-1, Math.min(1, -c[1]))), d = Math.atan2(c[2], r * c[0]), u = L.mul(L.T(xo(d, h, r)), l);
      t[a("shoulder", "plane")] = d / se, t[a("shoulder", "elevation")] = h / se, t[a("shoulder", "rotation")] = -r * Math.atan2(u[2], u[0]) / se, t[a("elbow", "flexion")] = -L.toEulerXZY(o(n("ulna_" + s)))[0] / se;
      const m = n("radius_" + s), _ = L.mul(L.T(e.R[m.op]), e.R[m.index]);
      t[a("forearm", "pronation")] = this.restValues[a("forearm", "pronation")] + -r * m.unwrapTwist(L.twistAbout(_, m.twistAxis)) / se;
      let g = L.toEulerXZY(o(n("hand_" + s)));
      t[a("wrist", "flexion")] = -g[0] / se, t[a("wrist", "deviation")] = r * g[1] / se, g = L.toEulerXZY(o(n("femur_" + s))), t[a("hip", "flexion")] = -g[0] / se, t[a("hip", "abduction")] = r * g[1] / se, t[a("hip", "rotation")] = -r * g[2] / se, t[a("knee", "flexion")] = L.toEulerXZY(o(n("tibia_" + s)))[0] / se, g = L.toEulerXZY(o(n("foot_" + s))), t[a("ankle", "dorsiflexion")] = -g[0] / se, t[a("ankle", "inversion")] = -r * g[1] / se, t[a("toes", "extension")] = -L.toEulerXZY(o(n("toes_" + s)))[0] / se;
    }
    return t;
  }
}
const kl = ["box", "cyl", "sphere", "tube"], Ii = 0.01, Ui = 4, Fl = 60, zl = 16, Qs = {}, $t = (i) => Array.isArray(i) && i.length === 3 && i.every((e) => typeof e == "number" && Number.isFinite(e)), Hl = (i) => Math.hypot(...i);
function Km(i) {
  return i && typeof i == "object" ? { spec: i } : typeof i == "string" ? Qs[i] ? { spec: Qs[i] } : { error: `no custom equipment named "${i}" (known: ${Object.keys(Qs).join(", ") || "none"}; or give the spec inline)` } : { error: '"params.spec" must be the name of a custom equipment file or an inline spec object' };
}
function Jm(i, e) {
  const t = [], n = (c) => t.push(c);
  if (!i || typeof i != "object") return ["the custom equipment spec must be an object"];
  (!Array.isArray(i.parts) || !i.parts.length) && n('"parts" must be a non-empty array');
  const o = Array.isArray(i.parts) ? i.parts : [], s = /* @__PURE__ */ new Set(), r = i.dofs || {};
  o.length > zl && n(`at most ${zl} parts (got ${o.length})`);
  for (const [c, h] of Object.entries(r))
    (!Array.isArray(h?.range) || h.range.length !== 2 || !(h.range[0] < h.range[1])) && n(`dofs.${c}: "range" must be [min, max] with min < max`), typeof h?.default != "number" && n(`dofs.${c}: "default" must be a number`), ["deg", "m"].includes(h?.unit) || n(`dofs.${c}: "unit" must be "deg" or "m"`);
  let a = 0;
  o.forEach((c, h) => {
    const d = `parts[${h}]`;
    if (!c || typeof c.name != "string" || !/^[a-z0-9_]+$/i.test(c.name)) {
      n(`${d}: needs a "name" (letters, digits, underscore)`);
      return;
    }
    if (s.has(c.name) && n(`${d}: duplicate part name "${c.name}"`), c.parent !== void 0 && !s.has(c.parent) && n(`${d}: parent "${c.parent}" must be a part listed before it`), s.add(c.name), c.held !== void 0 && ![!0, !1, "l", "r"].includes(c.held) && n(`${d}: "held" must be true, "l" or "r"`), c.joint) {
      const u = c.joint;
      ["hinge", "slide"].includes(u.type) || n(`${d}.joint: "type" must be "hinge" or "slide"`), (!$t(u.axis) || Hl(u.axis) < 1e-6) && n(`${d}.joint: "axis" must be a non-zero [x, y, z]`), u.type === "hinge" && !$t(u.origin) && n(`${d}.joint: a hinge needs "origin" [x, y, z]`), r[u.dof] || n(`${d}.joint: "dof" must name an entry of "dofs" (got ${JSON.stringify(u.dof)})`);
    }
    if (c.cable) {
      (typeof c.cable.from != "string" || typeof c.cable.to != "string") && n(`${d}.cable: needs "from" and "to" anchor names`);
      return;
    }
    if (!Array.isArray(c.shapes) || !c.shapes.length) {
      n(`${d}: needs "shapes" (or "cable")`);
      return;
    }
    c.shapes.forEach((u, m) => {
      const _ = `${d}.shapes[${m}]`, g = kl.filter((y) => u && u[y]);
      if (a++, g.length !== 1) {
        n(`${_}: give exactly one of ${kl.join(", ")}`);
        return;
      }
      const p = u[g[0]];
      u.mat !== void 0 && !e[u.mat] && n(`${_}: unknown "mat" "${u.mat}" (valid: ${Object.keys(e).join(", ")})`);
      const f = (y, v) => {
        (typeof y != "number" || y < Ii / 2 || y > Ui) && n(`${_}: ${v} must be between ${Ii / 2} and ${Ui} m`);
      };
      if (g[0] === "box" && ($t(p.c) || n(`${_}.box: "c" must be [x, y, z]`), $t(p.size) ? p.size.forEach((y) => {
        (y < Ii || y > Ui) && n(`${_}.box: each size must be between ${Ii} and ${Ui} m`);
      }) : n(`${_}.box: "size" must be [w, h, d]`)), g[0] === "cyl") {
        if (!$t(p.a) || !$t(p.b)) n(`${_}.cyl: "a" and "b" must be [x, y, z]`);
        else {
          const y = Math.hypot(p.a[0] - p.b[0], p.a[1] - p.b[1], p.a[2] - p.b[2]);
          (y < Ii || y > Ui) && n(`${_}.cyl: length must be between ${Ii} and ${Ui} m`);
        }
        f(p.r, "r");
      }
      g[0] === "sphere" && ($t(p.c) || n(`${_}.sphere: "c" must be [x, y, z]`), f(p.r, "r")), g[0] === "tube" && ((!Array.isArray(p.points) || p.points.length < 2 || !p.points.every($t)) && n(`${_}.tube: "points" must be two or more [x, y, z]`), f(p.r, "r")), u.xf !== void 0 && (!u.xf || u.xf.t !== void 0 && !$t(u.xf.t) || u.xf.rot !== void 0 && !$t(u.xf.rot)) && n(`${_}: "xf" must be { "t": [x, y, z], "rot": [x, y, z] degrees }`);
    });
  }), a > Fl && n(`at most ${Fl} shapes in all (got ${a})`);
  const l = i.anchors || {};
  for (const [c, h] of Object.entries(l)) {
    /^[a-z0-9_]+$/i.test(c) || n(`anchors: bad name "${c}"`), s.has(h?.part) || n(`anchors.${c}: "part" must name a part`), $t(h?.pos) || n(`anchors.${c}: "pos" must be [x, y, z]`);
    for (const d of ["axis", "normal", "palm"]) h?.[d] !== void 0 && (!$t(h[d]) || Hl(h[d]) < 1e-6) && n(`anchors.${c}: "${d}" must be a non-zero [x, y, z]`);
  }
  for (const c of o) if (c?.cable) for (const h of ["from", "to"]) !l[c.cable[h]] && !(i.stack && c.cable[h] === "pulley") && n(`parts "${c.name}".cable.${h}: no anchor "${c.cable[h]}"`);
  for (const [c, h] of Object.entries(i.grips || {})) [1, 2].includes(h?.hands) || n(`grips.${c}: "hands" must be 1 or 2`);
  if (i.rider && (r[i.rider.dof] || n('rider: "dof" must name an entry of "dofs"'), l[i.rider.anchor] || n('rider: "anchor" must name an anchor')), i.stack) {
    const c = i.stack;
    $t(c.at) ? (c.at[1] < 1 || c.at[1] > 2.2) && n("stack: the tower height (at[1]) must be 1.0 to 2.2 m") : n('stack: "at" must be [x, y, z] (the top of the stack tower; y is its height, 1.0 to 2.2)');
    const h = c.driven_by || {};
    !(h.dof && r[h.dof]) && !(h.cable && o.some((d) => d.name === h.cable && d.cable)) && n('stack: "driven_by" must be { "dof": <a dof> , "factor": m per unit } or { "cable": <a cable part>, "ratio": 1|2 }');
  }
  return !o.some((c) => c?.held) && !o.some((c) => (c?.shapes || []).some((h) => {
    const d = h.box ? [h.box.c[1] - h.box.size[1] / 2] : h.cyl ? [h.cyl.a[1] - h.cyl.r, h.cyl.b[1] - h.cyl.r] : h.sphere ? [h.sphere.c[1] - h.sphere.r] : (h.tube?.points || []).map((u) => u[1] - h.tube.r);
    return Math.min(...d) < 0.02;
  })) && n('nothing stands on the floor and nothing is held: give a part a shape that reaches the floor (y about 0), or make a part "held"'), t;
}
function Qm(i, e, t) {
  for (const [o, s] of Object.entries(i.dofs || {})) e.dof(o, s.range, s.default, s.unit, s.doc || "");
  const n = [];
  for (const o of i.parts) {
    if (o.cable) {
      n.push(o);
      continue;
    }
    e.part(o.name, { parent: o.parent, joint: o.joint ? { ...o.joint, axis: o.joint.axis.slice(), origin: o.joint.origin?.slice() } : null, held: o.held });
    for (const s of o.shapes) {
      if (s.xf && e.push(s.xf.t || [0, 0, 0], s.xf.rot || [0, 0, 0]), e.color(s.mat || "steel"), s.box) e.box(s.box.c, s.box.size, s.box.r ?? 4e-3);
      else if (s.cyl) {
        const { a: r, b: a, r: l } = s.cyl, c = Math.hypot(a[0] - r[0], a[1] - r[1], a[2] - r[2]), h = o.held ? Math.max(1, Math.ceil(c / 0.06)) : 1;
        for (let d = 0; d < h; d++) e.cyl([0, 1, 2].map((u) => r[u] + (a[u] - r[u]) * d / h), [0, 1, 2].map((u) => r[u] + (a[u] - r[u]) * (d + 1) / h), l, 18);
      } else s.sphere ? e.sphere(s.sphere.c, s.sphere.r, 18) : s.tube && e.tube(s.tube.points, s.tube.r);
      s.xf && e.pop();
    }
    for (const [s, r] of Object.entries(i.anchors || {})) r.part === o.name && e.anchor(s, r.pos, { axis: r.axis, normal: r.normal, radius: r.radius ?? 0, palm: r.palm, slide: r.slide, doc: r.doc || "" });
    if (i.stack && o === i.parts[0]) {
      const s = i.stack.driven_by;
      t(e, i.stack.at, s.cable ? { from: { cable: s.cable }, ratio: s.ratio ?? 1 } : { from: { dof: s.dof }, factor: s.factor ?? 4e-3 }), e.anchor("pulley", [i.stack.at[0], i.stack.at[1] - 0.1, i.stack.at[2]], { doc: "top of the stack tower, where its cable leaves" });
    }
  }
  for (const o of n) e.part(o.name, { cable: { from: o.cable.from, to: o.cable.to, radius: o.cable.radius ?? 4e-3, mat: o.cable.mat } });
  for (const [o, s] of Object.entries(i.grips || {})) e.grip(o, s.hands, s.doc || "");
  if (i.rider) {
    const o = i.anchors[i.rider.anchor], s = e.parts.findIndex((a) => a.name === o.part), r = e.cur;
    e.cur = e.parts[s], e.rider(i.rider.dof, i.rider.anchor, i.rider.offset ?? 0), e.cur = r;
  }
}
const pi = {
  steel: { color: [0.8, 0.81, 0.83], metal: 1, rough: 0.22, shine: 0.9, r: 3e-3 },
  knurl: { color: [0.55, 0.56, 0.58], metal: 1, rough: 0.55, shine: 0.5, r: 2e-3 },
  frame: { color: [0.24, 0.25, 0.28], metal: 0.6, rough: 0.38, shine: 0.5, r: 9e-3 },
  pad: { color: [0.075, 0.08, 0.09], metal: 0, rough: 0.42, shine: 0.45, r: 0.03 },
  rubber: { color: [0.035, 0.035, 0.04], metal: 0, rough: 0.85, shine: 0.12, r: 4e-3 },
  accent: { color: [0.92, 0.42, 0.06], metal: 0.2, rough: 0.4, shine: 0.5, r: 4e-3 },
  cable: { color: [0.04, 0.04, 0.045], metal: 0.3, rough: 0.5, shine: 0.3, r: 0 },
  wood: { color: [0.58, 0.4, 0.22], metal: 0, rough: 0.7, shine: 0.15, r: 0.012 },
  mat: { color: [0.1, 0.22, 0.36], metal: 0, rough: 0.9, shine: 0.08, r: 6e-3 },
  ball: { color: [0.75, 0.35, 0.06], metal: 0, rough: 0.6, shine: 0.25, r: 0 },
  swiss: { color: [0.16, 0.4, 0.62], metal: 0, rough: 0.35, shine: 0.45, r: 0 },
  screen: { color: [0.02, 0.05, 0.08], metal: 0.2, rough: 0.15, shine: 0.8, r: 4e-3 },
  belt: { color: [0.05, 0.05, 0.055], metal: 0, rough: 0.95, shine: 0.05, r: 2e-3 },
  band: { color: [0.1, 0.55, 0.22], metal: 0, rough: 0.6, shine: 0.25, r: 2e-3 },
  rope: { color: [0.62, 0.55, 0.4], metal: 0, rough: 0.95, shine: 0.05, r: 2e-3 },
  strap: { color: [0.85, 0.7, 0.08], metal: 0, rough: 0.7, shine: 0.15, r: 2e-3 },
  canvas: { color: [0.24, 0.3, 0.2], metal: 0, rough: 0.95, shine: 0.05, r: 0.02 },
  foam: { color: [0.2, 0.22, 0.26], metal: 0, rough: 0.9, shine: 0.08, r: 4e-3 },
  // premium finishes (appended: material ids of the names above must not change)
  chrome: { color: [0.92, 0.93, 0.95], metal: 1, rough: 0.08, shine: 1, r: 2e-3 },
  alu: { color: [0.68, 0.7, 0.72], metal: 1, rough: 0.3, shine: 0.7, r: 3e-3 },
  shroud: { color: [0.075, 0.078, 0.088], metal: 0, rough: 0.42, shine: 0.32, r: 0.01 },
  silver: { color: [0.56, 0.58, 0.61], metal: 0.45, rough: 0.32, shine: 0.6, r: 8e-3 },
  piping: { color: [0.22, 0.225, 0.24], metal: 0, rough: 0.55, shine: 0.25, r: 2e-3 },
  gloss: { color: [0.012, 0.013, 0.016], metal: 0.2, rough: 0.05, shine: 1, r: 3e-3 },
  label: { color: [0.86, 0.87, 0.89], metal: 0, rough: 0.5, shine: 0.2, r: 1e-3 },
  red: { color: [0.78, 0.06, 0.05], metal: 0, rough: 0.3, shine: 0.5, r: 3e-3 },
  hole: { color: [8e-3, 8e-3, 0.01], metal: 0, rough: 1, shine: 0, r: 1e-3 },
  slate: { color: [0.15, 0.16, 0.18], metal: 0, rough: 0.7, shine: 0.22, r: 4e-3 }
}, eg = {
  frame: [0.88, 0.89, 0.91],
  pad: [0.7, 0.71, 0.73],
  rubber: [0.66, 0.67, 0.69],
  cable: [0.5, 0.51, 0.53],
  shroud: [0.86, 0.87, 0.89],
  gloss: [0.8, 0.81, 0.83],
  piping: [0.62, 0.63, 0.65],
  slate: [0.74, 0.75, 0.77],
  foam: [0.76, 0.77, 0.79],
  belt: [0.6, 0.6, 0.62],
  hole: [0.42, 0.42, 0.44],
  screen: [0.3, 0.34, 0.38],
  knurl: [0.7, 0.71, 0.73]
};
function tg() {
  for (const [i, e] of Object.entries(eg)) pi[i] && (pi[i].color = e);
}
const pa = Object.keys(pi), ng = Object.fromEntries(pa.map((i, e) => [i, e])), Le = "steel", Q = "frame", yt = "pad", ve = "rubber", Zt = "accent", ci = "cable", cs = "wood", Vl = "mat", ze = "chrome", er = "alu", nt = "shroud", zn = "silver", qc = "piping", Bo = "gloss", tn = "label", Wn = "hole";
function ma(i, e, t = 16) {
  const n = [];
  for (let o = 0; o < t; o++) {
    const s = o / t * 2 * Math.PI, r = Math.cos(s), a = Math.sin(s), l = r / (i / 2), c = a / (e / 2), h = Math.hypot(l, c);
    n.push([r * i / 2, a * e / 2, l / h, c / h]);
  }
  return n;
}
function Tn(i, e, t = Math.min(i, e) * 0.3, n = 3) {
  t = Math.min(t, i / 2 - 1e-4, e / 2 - 1e-4);
  const o = [], s = [[i / 2 - t, e / 2 - t, 0], [-i / 2 + t, e / 2 - t, 90], [-i / 2 + t, -e / 2 + t, 180], [i / 2 - t, -e / 2 + t, 270]];
  for (const [r, a, l] of s) for (let c = 0; c <= n; c++) {
    const h = (l + 90 * c / n) * se;
    o.push([r + t * Math.cos(h), a + t * Math.sin(h), Math.cos(h), Math.sin(h)]);
  }
  return o;
}
function $c(i) {
  let e = 0;
  for (let t = 0; t < i.length; t++) {
    const n = i[t], o = i[(t + 1) % i.length];
    e += n[0] * o[1] - o[0] * n[1];
  }
  return e / 2;
}
function jc(i) {
  const e = i.length, t = [];
  for (let n = 0; n < e; n++) {
    const o = i[n], s = i[(n + 1) % e], r = s[0] - o[0], a = s[1] - o[1], l = Math.hypot(r, a) || 1;
    t.push([a / l, -r / l]);
  }
  return i.map((n, o) => {
    const s = t[(o - 1 + e) % e], r = t[o], a = s[0] + r[0], l = s[1] + r[1], c = Math.hypot(a, l) || 1, h = a / c, d = l / c;
    return [h, d, Math.min(2.5, 1 / Math.max(0.2, h * r[0] + d * r[1]))];
  });
}
function vt(i, e, t = 5) {
  const n = i.length, o = [];
  for (let s = 0; s < n; s++) {
    const r = i[s], a = i[(s - 1 + n) % n], l = i[(s + 1) % n], c = Array.isArray(e) ? e[s] : e, h = [r[0] - a[0], r[1] - a[1]], d = [l[0] - r[0], l[1] - r[1]], u = Math.hypot(...h), m = Math.hypot(...d);
    if (!c || u < 1e-9 || m < 1e-9) {
      o.push(r);
      continue;
    }
    const _ = [h[0] / u, h[1] / u], g = [d[0] / m, d[1] / m], p = _[0] * g[1] - _[1] * g[0], f = Math.acos(Math.max(-1, Math.min(1, _[0] * g[0] + _[1] * g[1])));
    if (f < 1e-3) {
      o.push(r);
      continue;
    }
    const y = Math.min(c * Math.tan(f / 2), 0.49 * u, 0.49 * m), v = y / Math.tan(f / 2), b = Math.sign(p) || 1, A = [r[0] - _[0] * y, r[1] - _[1] * y], E = [A[0] - _[1] * v * b, A[1] + _[0] * v * b], T = [A[0] - E[0], A[1] - E[1]], C = Math.max(1, Math.round(t * f / (Math.PI / 2)));
    for (let S = 0; S <= C; S++) {
      const M = b * f * (S / C), D = Math.cos(M), W = Math.sin(M);
      o.push([E[0] + T[0] * D - T[1] * W, E[1] + T[0] * W + T[1] * D]);
    }
  }
  return o;
}
const Ve = (i, e, t, n = 5, o = 0, s = 0) => vt([[o - i / 2, s - e / 2], [o + i / 2, s - e / 2], [o + i / 2, s + e / 2], [o - i / 2, s + e / 2]], t, n);
function ig(i) {
  const e = i.map((r, a) => a), t = [], n = (r, a, l) => (a[0] - r[0]) * (l[1] - r[1]) - (a[1] - r[1]) * (l[0] - r[0]), o = (r, a, l, c) => n(a, l, r) >= 0 && n(l, c, r) >= 0 && n(c, a, r) >= 0;
  let s = 0;
  for (; e.length > 3 && s++ < 1e4; ) {
    let r = !1;
    for (let a = 0; a < e.length; a++) {
      const l = e[(a - 1 + e.length) % e.length], c = e[a], h = e[(a + 1) % e.length], d = i[l], u = i[c], m = i[h];
      if (n(d, u, m) <= 1e-12) continue;
      let _ = !0;
      for (const g of e) if (g !== l && g !== c && g !== h && o(i[g], d, u, m)) {
        _ = !1;
        break;
      }
      if (_) {
        t.push([l, c, h]), e.splice(a, 1), r = !0;
        break;
      }
    }
    if (!r) {
      for (let a = 1; a < e.length - 1; a++) t.push([e[0], e[a], e[a + 1]]);
      return t;
    }
  }
  return e.length === 3 && t.push([e[0], e[1], e[2]]), t;
}
function og(i, e) {
  if (!e || i.length < 3) return i;
  const t = [i[0]];
  for (let n = 1; n < i.length - 1; n++) {
    const o = i[n - 1], s = i[n], r = i[n + 1], a = x.dist(o, s), l = x.dist(s, r), c = x.norm(x.sub(s, o)), h = x.norm(x.sub(r, s)), d = Math.acos(Math.max(-1, Math.min(1, x.dot(c, h))));
    if (d < 1e-3) {
      t.push(s);
      continue;
    }
    const u = Math.min(e * Math.tan(d / 2), 0.49 * a, 0.49 * l), m = u / Math.tan(d / 2), _ = x.sub(s, x.scale(c, u)), g = x.add(s, x.scale(h, u)), p = x.norm(x.sub(h, x.scale(c, x.dot(h, c)))), f = x.add(_, x.scale(p, m)), y = Math.max(2, Math.round(d / (12 * se)));
    for (let v = 0; v <= y; v++) {
      const b = v / y, A = x.lerp(x.lerp(_, s, b), x.lerp(s, g, b), b), E = x.sub(A, f), T = x.len(E);
      t.push(T > 1e-9 && v > 0 && v < y ? x.add(f, x.scale(E, m / T)) : A);
    }
  }
  return t.push(i[i.length - 1]), t;
}
class Bc {
  constructor() {
    this.parts = [], this.anchors = {}, this.dofs = {}, this.grips = {}, this.cur = null, this.col = Le, this.stack = [{ R: L.I(), t: [0, 0, 0] }];
  }
  get xf() {
    return this.stack[this.stack.length - 1];
  }
  P(e) {
    return x.add(L.vec(this.xf.R, e), this.xf.t);
  }
  D(e) {
    return L.vec(this.xf.R, e);
  }
  /**
   * start a part. opts: parent (name), joint {type:'slide'|'hinge', axis, origin, dof, factor}, cable {from, to, radius},
   * held: true (one rigid piece held in one or both hands) or 'l' / 'r' (a piece of its own that follows only that hand,
   * such as each strap handle of a suspension trainer).
   */
  part(e, t = {}) {
    const n = { name: e, parent: t.parent ?? null, joint: t.joint ?? null, held: t.held === "l" || t.held === "r" ? t.held : !!t.held, cable: t.cable ?? null, pos: [], nrm: [], idx: [], mats: [], col: [] };
    return this.visualOnly = !1, n.joint && (n.joint.axis && (n.joint.axis = x.norm(this.D(n.joint.axis))), n.joint.origin && (n.joint.origin = this.P(n.joint.origin))), this.parts.push(n), this.cur = n, this;
  }
  color(e) {
    return this.col = e, this;
  }
  push(e, t = [0, 0, 0]) {
    const n = L.mul(L.mul(L.rotY(t[1] * se), L.rotX(t[0] * se)), L.rotZ(t[2] * se));
    return this.stack.push({ R: L.mul(this.xf.R, n), t: this.P(e) }), this;
  }
  pop() {
    return this.stack.pop(), this;
  }
  _tri(e, t, n) {
    this.ghosting || (this.cur.idx.push(e, t, n), this.cur.mats.push(ng[this.col]));
  }
  _v(e, t) {
    const n = this.P(e);
    if (this.ghosting)
      return this.cur.col.push(n[0], n[1], n[2]), 0;
    this.cur.held && !this.visualOnly && this.cur.col.push(n[0], n[1], n[2]);
    const o = x.norm(this.D(t));
    return this.cur.pos.push(n[0], n[1], n[2]), this.cur.nrm.push(o[0], o[1], o[2]), this.cur.pos.length / 3 - 1;
  }
  _quad(e, t, n, o) {
    this._tri(e, t, n), this._tri(e, n, o);
  }
  /** box with rounded edges and corners; r defaults to the current material's radius (clamped to the box size) */
  box(e, t, n) {
    if ((this.col === Q || this.col === yt) && n === void 0 && !this.classic) {
      if (this.cur.held && !this.visualOnly && !this.ghosting)
        return this.ghost(() => this.box(e, t, n)), this.visual(() => this.box(e, t, n));
      const a = t.indexOf(this.col === Q ? Math.max(...t) : Math.min(...t)), l = "xyz"[a], [c, h] = l === "x" ? [t[2], t[1]] : l === "y" ? [t[0], t[2]] : [t[0], t[1]];
      if (this.col === Q) return this.prism(e, Ve(c, h, Math.min(c, h) * 0.24, 3), t[a], { axis: l, bevel: Math.min(6e-3, t[a] * 0.2), seg: 2 });
      const d = Math.min(0.022, t[a] * 0.4);
      return this.prism(e, Ve(c, h, Math.min(0.05, Math.min(c, h) * 0.2), 4), t[a], { axis: l, bevel: [d, d], seg: 3 });
    }
    const o = x.scale(t, 0.5);
    n = Math.max(0, Math.min(n ?? pi[this.col].r, 0.45 * Math.min(...t)));
    const s = o.map((a) => a - n), r = (a) => n > 1e-5 ? [-o[a], -s[a] - n * 0.62, -s[a] - n * 0.15, -s[a], s[a], s[a] + n * 0.15, s[a] + n * 0.62, o[a]] : [-o[a], o[a]];
    for (const [a, l, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const h of [-1, 1]) {
      const d = r(l), u = r(c), m = [];
      for (let _ = 0; _ < d.length; _++) {
        const g = [];
        for (let p = 0; p < u.length; p++) {
          const f = [0, 0, 0];
          f[a] = h * o[a], f[l] = d[_], f[c] = u[p];
          const y = f.map((E, T) => Math.max(-s[T], Math.min(s[T], E)));
          let v = x.sub(f, y);
          const b = x.len(v);
          let A;
          n > 1e-5 && b > 1e-9 ? (A = x.scale(v, 1 / b), v = x.scale(A, n)) : (A = [0, 0, 0], A[a] = h, v = x.sub(f, y)), g.push(this._v(x.add(e, x.add(y, v)), A));
        }
        m.push(g);
      }
      for (let _ = 0; _ < d.length - 1; _++) for (let g = 0; g < u.length - 1; g++) {
        const p = m[_][g], f = m[_ + 1][g], y = m[_ + 1][g + 1], v = m[_][g + 1];
        h > 0 ? this._quad(p, f, y, v) : this._quad(p, v, y, f);
      }
    }
    return this;
  }
  _frame(e, t) {
    const n = x.norm(x.sub(t, e)), o = x.norm(x.cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), s = x.cross(n, o);
    return { n, u: o, w: s, len: x.dist(e, t) };
  }
  /** cylinder (or cone frustum) from a to b, smooth sides, flat caps */
  cyl(e, t, n, o = 20, s = n, r = !0) {
    if (this.col === ve && n === s && n >= 0.014 && n <= 0.03 && x.dist(e, t) >= 4 * n && r && !this.classic) {
      if (this.cur.held && !this.visualOnly && !this.ghosting)
        return this.ghost(() => this.cyl(e, t, n, o, s, r)), this.visual(() => this.cyl(e, t, n, o, s, r));
      const _ = x.dist(e, t), g = [[0, 0], [0, n * 0.75], [3e-3, n * 0.94], [8e-3, n]], p = Math.max(2, Math.round((_ - 0.016) / 0.02));
      for (let f = 1; f < p; f++) {
        const y = 8e-3 + (_ - 0.016) * f / p;
        g.push([y - 2e-3, n], [y, n - 13e-4], [y + 2e-3, n]);
      }
      return g.push([_ - 8e-3, n], [_ - 3e-3, n * 0.94], [_, n * 0.75], [_, 0]), this.lathe(e, t, g, Math.min(o, 18));
    }
    const { n: a, u: l, w: c } = this._frame(e, t), h = (n - s) / Math.max(x.dist(e, t), 1e-9), d = (_) => x.add(x.scale(l, Math.cos(_)), x.scale(c, Math.sin(_))), u = [], m = [];
    for (let _ = 0; _ <= o; _++) {
      const g = _ / o * 2 * Math.PI, p = d(g), f = x.norm(x.add(p, x.scale(a, h)));
      u.push(this._v(x.add(e, x.scale(p, n)), f)), m.push(this._v(x.add(t, x.scale(p, s)), f));
    }
    for (let _ = 0; _ < o; _++) this._quad(u[_], u[_ + 1], m[_ + 1], m[_]);
    if (r) for (const [_, g, p] of [[e, n, -1], [t, s, 1]]) {
      if (g <= 0) continue;
      const f = x.scale(a, p), y = this._v(_, f), v = [];
      for (let b = 0; b <= o; b++) v.push(this._v(x.add(_, x.scale(d(b / o * 2 * Math.PI), g)), f));
      for (let b = 0; b < o; b++) p > 0 ? this._tri(y, v[b], v[b + 1]) : this._tri(y, v[b + 1], v[b]);
    }
    return this;
  }
  /**
   * Surface of revolution about the axis a -> b. profile: [[t, radius], ...] with t in metres along the axis.
   * Each profile segment gets its own normals (crisp edges); smooth: average them (rounded profiles).
   */
  lathe(e, t, n, o = 28, s = !1) {
    const { n: r, u: a, w: l } = this._frame(e, t), c = (d) => x.add(x.scale(a, Math.cos(d)), x.scale(l, Math.sin(d))), h = [];
    for (let d = 0; d < n.length - 1; d++) {
      const [u, m] = n[d], [_, g] = n[d + 1], p = _ - u, f = g - m, y = Math.hypot(p, f) || 1;
      h.push([-f / y, p / y]);
    }
    for (let d = 0; d < n.length - 1; d++) {
      const u = [];
      for (const m of [d, d + 1]) {
        let _ = h[d];
        if (s) {
          const y = h[Math.max(0, m - 1)], v = h[Math.min(h.length - 1, m)], b = y[0] + v[0], A = y[1] + v[1], E = Math.hypot(b, A) || 1;
          _ = [b / E, A / E];
        }
        const [g, p] = n[m], f = [];
        for (let y = 0; y <= o; y++) {
          const v = c(y / o * 2 * Math.PI);
          f.push(this._v(x.add(x.add(e, x.scale(r, g)), x.scale(v, p)), x.add(x.scale(r, _[0]), x.scale(v, _[1]))));
        }
        u.push(f);
      }
      for (let m = 0; m < o; m++) this._quad(u[0][m], u[0][m + 1], u[1][m + 1], u[1][m]);
    }
    return this;
  }
  sphere(e, t, n = 20, o = [1, 1, 1]) {
    const s = Math.max(8, n >> 1), r = [];
    for (let a = 0; a <= s; a++) {
      const l = a / s * Math.PI, c = [];
      for (let h = 0; h <= n; h++) {
        const d = h / n * 2 * Math.PI, u = [Math.sin(l) * Math.cos(d), Math.cos(l), Math.sin(l) * Math.sin(d)];
        c.push(this._v(x.add(e, [u[0] * t * o[0], u[1] * t * o[1], u[2] * t * o[2]]), x.norm([u[0] / o[0], u[1] / o[1], u[2] / o[2]])));
      }
      r.push(c);
    }
    for (let a = 0; a < s; a++) for (let l = 0; l < n; l++) this._quad(r[a][l], r[a][l + 1], r[a + 1][l + 1], r[a + 1][l]);
    return this;
  }
  /** bent round tube through points (smooth bends, rounded ends) */
  tube(e, t, n = 14) {
    if (this.classic) {
      for (let o = 0; o < e.length - 1; o++)
        this.cyl(e[o], e[o + 1], t, n, t, !1), this.sphere(e[o], t, n);
      return this.sphere(e[e.length - 1], t, n);
    }
    return e.length < 2 ? this : this.cur.held && !this.visualOnly && !this.ghosting ? (this.ghost(() => this.tube(e, t, n)), this.visual(() => this.tube(e, t, n))) : (this.sweep(e, t, { bend: t * 3, seg: Math.max(12, n), caps: !1 }), this.sphere(e[0], t, Math.max(10, n - 2)).sphere(e[e.length - 1], t, Math.max(10, n - 2)));
  }
  /**
   * Collision ghost: run fn with the original (pre-premium) primitives and keep only its vertices, no triangles. Held
   * pieces are kept off the body by their vertices (animation.js), so a held part keeps the exact vertex envelope it had
   * before its look was refined, and solved poses do not change.
   */
  ghost(e) {
    const t = this.col, n = this.classic, o = this.ghosting;
    return this.classic = !0, this.ghosting = !0, e(), this.classic = n, this.ghosting = o, this.col = t, this;
  }
  /** the geometry drawn from here to the end of the current part is visual only (its collision points come from ghost) */
  vis(e = !0) {
    return this.visualOnly = e, this;
  }
  /** draw fn as visual only, keeping the previous mode afterwards */
  visual(e) {
    const t = this.visualOnly;
    return this.visualOnly = !0, e(), this.visualOnly = t, this;
  }
  /** triangle wound so its face agrees with the vertex normals (outward), whatever order the corners come in */
  _ftri(e, t, n) {
    if (this.ghosting) return;
    const o = this.cur.pos, s = this.cur.nrm, r = [o[e * 3], o[e * 3 + 1], o[e * 3 + 2]], a = x.cross(x.sub([o[t * 3], o[t * 3 + 1], o[t * 3 + 2]], r), x.sub([o[n * 3], o[n * 3 + 1], o[n * 3 + 2]], r)), l = [s[e * 3] + s[t * 3] + s[n * 3], s[e * 3 + 1] + s[t * 3 + 1] + s[n * 3 + 1], s[e * 3 + 2] + s[t * 3 + 2] + s[n * 3 + 2]];
    x.dot(a, l) < 0 ? this._tri(e, n, t) : this._tri(e, t, n);
  }
  _fquad(e, t, n, o) {
    this._ftri(e, t, n), this._ftri(e, n, o);
  }
  /**
   * Sweep a closed 2D section along a path of points, with rotation-minimising frames.
   * section: a radius (round tube) or [[x, y, nx, ny], ...] (a closed loop, see rsec / osec); its +y follows `up`.
   * opts: bend (corner fillet radius), up (hint for the section's +y), seg (round sections), caps (true / false / 'start' / 'end'),
   * taper ([scale at start, scale at end]), closed (the path is a loop).
   */
  sweep(e, t, n = {}) {
    const o = typeof t == "number" ? ma(2 * t, 2 * t, n.seg ?? 16) : t, s = n.closed ? e.slice() : og(e, n.bend ?? 0), r = s.length, a = !!n.closed, l = s.map((p, f) => {
      const y = a ? s[(f - 1 + r) % r] : s[Math.max(0, f - 1)], v = a ? s[(f + 1) % r] : s[Math.min(r - 1, f + 1)];
      return x.norm(x.sub(v, y));
    });
    let c = n.up ?? (Math.abs(l[0][1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]), h = x.sub(c, x.scale(l[0], x.dot(c, l[0])));
    x.len(h) < 1e-6 && (h = x.cross(l[0], [1, 0, 0])), h = x.norm(h);
    const d = [0];
    for (let p = 1; p < r; p++) d.push(d[p - 1] + x.dist(s[p - 1], s[p]));
    const u = [], m = [];
    for (let p = 0; p < r; p++) {
      p > 0 && (h = x.sub(h, x.scale(l[p], x.dot(h, l[p]))), h = x.norm(h));
      const f = x.cross(h, l[p]), y = n.taper ? n.taper[0] + (n.taper[1] - n.taper[0]) * (d[p] / (d[r - 1] || 1)) : 1;
      let v = null;
      if (p > 0 && p < r - 1 || a) {
        const A = x.norm(x.sub(s[p], a ? s[(p - 1 + r) % r] : s[p - 1])), E = x.norm(x.sub(a ? s[(p + 1) % r] : s[p + 1], s[p])), T = x.dot(A, E);
        T < 0.9999 && (v = { k: x.norm(x.sub(E, A)), f: 1 / Math.max(0.5, Math.sqrt((1 + T) / 2)) - 1 });
      }
      const b = o.map(([A, E]) => {
        let T = x.add(x.scale(f, A * y), x.scale(h, E * y));
        return v && (T = x.add(T, x.scale(v.k, x.dot(T, v.k) * v.f))), x.add(s[p], T);
      });
      m.push(b), u.push(o.map(([, , A, E], T) => this._v(b[T], x.add(x.scale(f, A), x.scale(h, E)))));
    }
    const _ = o.length;
    for (let p = 0; p < (a ? r : r - 1); p++) {
      const f = u[p], y = u[(p + 1) % r];
      for (let v = 0; v < _; v++) this._fquad(f[v], f[(v + 1) % _], y[(v + 1) % _], y[v]);
    }
    const g = n.caps ?? !0;
    if (!a) for (const [p, f, y] of [[0, -1, g === !0 || g === "start"], [r - 1, 1, g === !0 || g === "end"]]) {
      if (!y) continue;
      const v = x.scale(l[p], f), b = m[p].map((E) => this._v(E, v)), A = this._v(s[p], v);
      for (let E = 0; E < _; E++) this._ftri(A, b[E], b[(E + 1) % _]);
    }
    return this;
  }
  /** round tube along points with smooth bends of radius `bend` (instead of balls at the joints) */
  pipe(e, t, n = 0.06, o = 16, s = !0) {
    return this.sweep(e, t, { bend: n, seg: o, caps: s });
  }
  /**
   * Prism: a 2D outline (closed loop of [u, v] points, see roundPoly) extruded `depth` along an axis, with rounded edges.
   * axis 'x': outline in (z, y); 'y': outline in (x, z); 'z': outline in (x, y). c: centre. bevel: radius, or [top, bottom]
   * (top = +axis side). Shrouds, consoles, gussets, upholstered pads, foot plates.
   */
  prism(e, t, n, o = {}) {
    const s = o.axis ?? "z", r = s === "x" ? [0, 0, 1] : [1, 0, 0], a = s === "y" ? [0, 0, 1] : [0, 1, 0], l = s === "x" ? [1, 0, 0] : s === "y" ? [0, 1, 0] : [0, 0, 1], c = Array.isArray(o.bevel) ? o.bevel : [o.bevel ?? 4e-3, o.bevel ?? 4e-3], h = o.seg ?? 3;
    let d = t.slice();
    $c(d) < 0 && d.reverse();
    const u = jc(d), m = n / 2, _ = Math.min(c[0], m * 0.98), g = Math.min(c[1], m * 0.98), p = (A, E, T) => x.add(e, x.add(x.add(x.scale(r, A), x.scale(a, E)), x.scale(l, T))), f = [];
    if (g > 1e-5) for (let A = h; A >= 0; A--) {
      const E = A / h * Math.PI / 2;
      f.push([g * (1 - Math.cos(E)), -(m - g) - g * Math.sin(E), Math.cos(E), -Math.sin(E)]);
    }
    else f.push([0, -m, 1, 0]);
    if (_ > 1e-5) for (let A = 0; A <= h; A++) {
      const E = A / h * Math.PI / 2;
      f.push([_ * (1 - Math.cos(E)), m - _ + _ * Math.sin(E), Math.cos(E), Math.sin(E)]);
    }
    else f.push([0, m, 1, 0]);
    const y = f.map(([A, E, T, C]) => d.map((S, M) => {
      const [D, W, k] = u[M], q = [S[0] - D * A * k, S[1] - W * A * k];
      return this._v(p(q[0], q[1], E), x.add(x.add(x.scale(r, D * T), x.scale(a, W * T)), x.scale(l, C)));
    })), v = d.length;
    for (let A = 0; A < y.length - 1; A++) for (let E = 0; E < v; E++) this._fquad(y[A][E], y[A][(E + 1) % v], y[A + 1][(E + 1) % v], y[A + 1][E]);
    const b = ig(d);
    for (const [A, E, T] of [[g, -m, -1], [_, m, 1]]) {
      const C = d.map((S, M) => {
        const [D, W, k] = u[M];
        return this._v(p(S[0] - D * A * k, S[1] - W * A * k, E), x.scale(l, T));
      });
      for (const [S, M, D] of b) this._ftri(C[S], C[M], C[D]);
    }
    return this;
  }
  /** torus: ring of radius R, tube radius r, around `axis` through c. arc: [from, to] in degrees (partial ring, open ends) */
  torus(e, t, n, o = [0, 1, 0], s = 32, r = 12, a = null) {
    const l = x.norm(o), c = x.norm(x.cross(l, Math.abs(l[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), h = x.cross(l, c), d = (a ? a[0] : 0) * se, u = (a ? a[1] : 360) * se, m = [];
    for (let _ = 0; _ <= s; _++) {
      const g = d + (u - d) * (_ / s), p = x.add(x.scale(c, Math.cos(g)), x.scale(h, Math.sin(g))), f = x.add(e, x.scale(p, t)), y = [];
      for (let v = 0; v <= r; v++) {
        const b = v / r * 2 * Math.PI, A = x.add(x.scale(p, Math.cos(b)), x.scale(l, Math.sin(b)));
        y.push(this._v(x.add(f, x.scale(A, n)), A));
      }
      m.push(y);
    }
    for (let _ = 0; _ < s; _++) for (let g = 0; g < r; g++) this._fquad(m[_][g], m[_][g + 1], m[_ + 1][g + 1], m[_ + 1][g]);
    return this;
  }
  /** flat disc (a hole, a dial) centred at c facing n */
  disc(e, t, n, o = 10) {
    t = x.norm(t);
    const s = x.norm(x.cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), r = x.cross(t, s), a = this._v(e, t), l = [];
    for (let c = 0; c < o; c++) {
      const h = c / o * 2 * Math.PI;
      l.push(this._v(x.add(e, x.add(x.scale(s, n * Math.cos(h)), x.scale(r, n * Math.sin(h)))), t));
    }
    for (let c = 0; c < o; c++) this._ftri(a, l[c], l[(c + 1) % o]);
    return this;
  }
  /** flat quad (a decal: a label, a hole, a seam) centred at c facing along normal n; w along u, h along n x u */
  decal(e, t, n, o, s) {
    t = x.norm(t);
    const r = x.scale(x.norm(x.sub(n, x.scale(t, x.dot(n, t)))), o / 2), a = x.scale(x.norm(x.cross(t, r)), s / 2), l = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([c, h]) => this._v(x.add(e, x.add(x.scale(r, c), x.scale(a, h))), t));
    return this._fquad(l[0], l[1], l[2], l[3]), this;
  }
  /** anchor: a point the body can snap to. opts: axis (grip bar direction), normal (surface normal), radius (grip thickness), palm (direction from handle centre to the palm side), up (see below), doc */
  anchor(e, t, n = {}) {
    const o = { part: this.parts.length - 1, pos: this.P(t), radius: n.radius ?? 0, doc: n.doc ?? "" };
    return n.axis && (o.axis = x.norm(this.D(n.axis))), n.normal && (o.normal = x.norm(this.D(n.normal))), n.palm && (o.palm = x.norm(this.D(n.palm))), n.up && (o.up = x.norm(this.D(n.up))), n.follow === "position" && (o.positionOnly = !0), n.slide && (o.slide = !0), this.anchors[e] = o, this;
  }
  dof(e, t, n, o, s) {
    return this.dofs[e] = { range: t, default: n, unit: o, doc: s }, this;
  }
  /**
   * Describe a way of holding the piece, chosen in the scene with "grip": name. hands 2: the anchors name_l and name_r
   * take the two hands; hands 1: the anchor name (or name_l / name_r, by the side of the hand) takes one hand.
   * Grips not described here still work; this is what the catalogue shows the author.
   */
  grip(e, t, n) {
    return this.grips[e] = { hands: t, doc: n }, this;
  }
  /**
   * Let the body set a DOF: with "mounted_on" the piece stays where it stands and only the part driven by `dof` moves,
   * until `anchor` (an anchor on that part) meets the body point the piece is mounted on. A slide part travels until the
   * anchor is level with that point (plus `offset` metres along the slide); a hinged part turns until the anchor points
   * at it (plus `offset` degrees). So a shoulder carriage rides on the shoulders and a leg lever follows the ankle,
   * whatever the size of the body.
   * along (hinged parts, optional): a direction across the hinge axis. The part then turns until the anchor is level with
   * the body point along that direction, as a slide would, instead of pointing at it: a press handle on a lever arm
   * goes as far as the hand has pushed it, and what is left between the two lies across the arm, where it costs no reach.
   */
  rider(e, t, n = 0, o = null) {
    return this.ride = o ? { dof: e, anchor: t, offset: n, along: x.norm(this.D(o)) } : { dof: e, anchor: t, offset: n }, this;
  }
  /**
   * Let one DOF follow the machine by itself (a weight stack rising as the cable is pulled or the lever swings):
   * dof = (source - source at the start of the repetition) * factor, kept in the DOF's range. from: { cable: part } (its
   * length from pulley to attachment) or { dof: name } (after the body has set it, when mounted).
   */
  couple(e, t, n = 1) {
    return (this.couplings ??= []).push({ dof: e, from: t, factor: n }), this;
  }
}
function hi(i, { seatH: e, seatLen: t = 0.38, backLen: n = 0.78, backAngle: o = 80, width: s = 0.34, hingeZ: r = 0 }) {
  const l = r + t / 2 + 0.02, c = t, h = s;
  hs(i, [0, e - 0.07 / 2, l], [h, 0.07, c], { outline: vt([[-h / 2, -c / 2], [h / 2, -c / 2], [h * 0.42, c / 2], [-h * 0.42, c / 2]], [0.03, 0.03, 0.07, 0.07], 5) }), i.anchor("seat", [0, e, r + 0.2], { normal: [0, 1, 0], doc: 'top of the seat pad (pin "seat" when sitting, "sacrum" when lying)' }), i.push([0, e - 0.03, r - 0.02], [o, 0, 0]), hs(i, [0, 0.03 - 0.07 / 2, -n / 2], [h - 0.04, 0.07, n], { r: 0.06 }), i.color(Q).prism([0, 0.03 - 0.07 - 0.02, -n / 2], Ve(0.09, n * 0.8, 0.03, 3), 0.012, { axis: "y", bevel: 4e-3, seg: 1 }), i.anchor("back", [0, 0.03, -0.46], { normal: [0, 1, 0], slide: !0, doc: 'backrest at shoulder-blade level (pin "upper_back")' }), i.anchor("lower_back", [0, 0.03, -0.14], { normal: [0, 1, 0], slide: !0, doc: "backrest at the lumbar level" }), i.anchor("head", [0, 0.03, -0.72], { normal: [0, 1, 0], slide: !0, doc: 'backrest at head level (pin "head_back")' }), i.pop(), i.color(Q).prism([0, e - 0.07 - 0.02, l], Ve(0.09, c * 0.75, 0.03, 3), 0.012, { axis: "y", bevel: 4e-3, seg: 1 });
}
function Ge(i, e, t, n, { bend: o = 0.05, up: s, cap: r = "both", r: a } = {}) {
  const l = Tn(t, n, a ?? Math.min(t, n) * 0.22, 3);
  if (i.sweep(e, l, { bend: o, up: s, caps: !0 }), r) {
    const c = i.col;
    for (const [h, d] of [[0, r === "both" || r === "start"], [1, r === "both" || r === "end"]]) {
      if (!d) continue;
      const u = h ? e[e.length - 1] : e[0], m = h ? e[e.length - 2] : e[1], _ = x.norm(x.sub(u, m));
      i.color(nt).sweep([x.sub(u, x.scale(_, 4e-3)), x.add(u, x.scale(_, 0.01))], Tn(t + 3e-3, n + 3e-3, Math.min(t, n) * 0.3, 3), { up: s, caps: !0 });
    }
    i.color(c);
  }
  return i;
}
function Gl(i, e, t = 0.03, n = 0.03) {
  const [o, s, r] = e, a = i.col;
  return i.color(ve).lathe([o, s, r], [o, s + 0.012, r], [[0, 0], [0, t - 4e-3], [3e-3, t], [0.012, t - 2e-3], [0.012, 0]], 20), i.color(Le).cyl([o, s + 0.012, r], [o, s + 0.012 + n, r], t * 0.28, 10).cyl([o, s + 0.018, r], [o, s + 0.03, r], t * 0.55, 6), i.color(a);
}
function Vt(i, e, t, n, o = nt) {
  const s = i.col, r = x.norm(t);
  return i.color(o).lathe(x.sub(e, x.scale(r, 6e-3)), x.add(e, r), [[0, n * 1.04], [6e-3, n * 1.06], [9e-3, n * 0.95], [0.013, n * 0.6], [0.015, 0]], 18, !0), i.color(s);
}
function hs(i, e, [t, n, o], { r: s = 0.05, roll: r = Math.min(0.028, n * 0.45), outline: a = null, board: l = !0, piping: c = !0 } = {}) {
  const h = i.col, d = a ?? Ve(t, o, Math.min(s, t * 0.49, o * 0.49), 5);
  if (i.color(yt).prism([e[0], e[1], e[2]], d, n, { axis: "y", bevel: [r, 6e-3], seg: 4 }), c) {
    const u = $c(d) < 0 ? d.slice().reverse() : d, m = jc(u), _ = e[1] + n / 2 - r * 0.92, g = u.map((p, f) => [e[0] + p[0] - m[f][0] * (r * 0.08 - 15e-4), _, e[2] + p[1] - m[f][1] * (r * 0.08 - 15e-4)]);
    i.color(qc).sweep(g, ma(65e-4, 65e-4, 6), { closed: !0 });
  }
  if (l) {
    const u = Ve(Math.max(0.02, t - 0.02), Math.max(0.02, o - 0.02), Math.min(s, t * 0.45, o * 0.45), 4);
    i.color(nt).prism([e[0], e[1] - n / 2 - 7e-3, e[2]], u, 0.014, { axis: "y", bevel: 3e-3, seg: 1 });
  }
  return i.color(h);
}
function jt(i, e, t, n, o = 0.022) {
  const s = i.col, r = x.dist(e, t), a = [[0, n * 0.82], [4e-3, n + 15e-4], [0.012, n + 15e-4], [0.016, n]], l = Math.max(2, Math.round((r - 0.032) / o));
  for (let c = 1; c < l; c++) {
    const h = 0.016 + (r - 0.032) * c / l;
    a.push([h - 2e-3, n], [h, n - 14e-4], [h + 2e-3, n]);
  }
  return a.push([r - 0.016, n], [r - 0.012, n + 15e-4], [r - 4e-3, n + 15e-4], [r, n * 0.82]), i.color(ve).lathe(e, t, a, 16), i.color(s);
}
function oi(i, e, t, n, o, s) {
  const r = i.col, a = x.norm(n), l = x.norm(t);
  return i.color(tn).decal(e, l, a, o, s).color(Zt).decal(x.add(e, x.add(x.scale(a, -o * 0.42), x.scale(l, 5e-4))), l, a, s * 0.9, s * 0.9), i.color(r);
}
function ht(i, e, t, n, o, s, r, a) {
  const l = x.scale(x.norm(o), n);
  i.anchor(e + "_l", x.add(t, l), { axis: o, radius: s, doc: r, palm: a }), i.anchor(e + "_r", x.sub(t, l), { axis: o, radius: s, doc: r, palm: a });
}
function tr(i, e, t, n, o, s, r) {
  const a = x.norm(n);
  i.anchor(e + "_l", t, { axis: a, radius: o, doc: s, palm: r }), i.anchor(e + "_r", [-t[0], t[1], t[2]], { axis: [a[0], -a[1], -a[2]], radius: o, doc: s, palm: r });
}
function $n(i, e, t, n = 0.225, o = 0.045) {
  const s = Math.sign(e) || 1;
  for (let r = 0; r < t; r++) {
    const a = [e + s * r * (o + 4e-3), 0, 0], l = [e + s * (r * (o + 4e-3) + o), 0, 0], c = o;
    i.color(ve).lathe(a, l, [[0, 0.03], [0, 0.068], [7e-3, 0.078], [7e-3, n - 0.04], [0, n - 0.026], [0, n - 7e-3], [7e-3, n], [c - 7e-3, n], [c, n - 7e-3], [c, n - 0.026], [c - 7e-3, n - 0.04], [c - 7e-3, 0.078], [c, 0.068], [c, 0.03]], 40), i.color(Le).lathe(a, l, [[-1e-3, 0.0255], [-1e-3, 0.034], [c + 1e-3, 0.034], [c + 1e-3, 0.0255], [-1e-3, 0.0255]], 28), i.color(Zt).lathe(a, l, [[-5e-4, n - 0.024], [-5e-4, n - 0.016], [c + 5e-4, n - 0.016]], 40);
  }
}
function Bt(i, e, t, n = 0.225, o = 0.045) {
  if (i.classic) return $n(i, e, t, n, o);
  if (i.cur.held && !i.visualOnly)
    return i.ghost(() => $n(i, e, t, n, o)), i.visual(() => Bt(i, e, t, n, o));
  const s = Math.sign(e) || 1;
  for (let r = 0; r < t; r++) {
    const a = [e + s * r * (o + 4e-3), 0, 0], l = [e + s * (r * (o + 4e-3) + o), 0, 0], c = o;
    i.color(ve).lathe(a, l, [[0, 0.03], [0, 0.068], [7e-3, 0.078], [7e-3, n - 0.04], [0, n - 0.026], [0, n - 7e-3], [7e-3, n], [c - 7e-3, n], [c, n - 7e-3], [c, n - 0.026], [c - 7e-3, n - 0.04], [c - 7e-3, 0.078], [c, 0.068], [c, 0.03]], 40), i.color(ze).lathe(a, l, [[-15e-4, 0.0255], [-15e-4, 0.05], [0, 0.057], [c, 0.057], [c + 15e-4, 0.05], [c + 15e-4, 0.0255], [-15e-4, 0.0255]], 28), i.color(Zt).lathe(a, l, [[-5e-4, n - 0.024], [-5e-4, n - 0.016]], 40).lathe(a, l, [[c + 5e-4, n - 0.016], [c + 5e-4, n - 0.024]], 40);
    for (const [h, d] of [[7e-3 - 6e-4, -1], [c - 7e-3 + 6e-4, 1]]) for (const u of [1, -1]) {
      const m = [a[0] + s * h, u * (n - 0.07), 0], _ = [s * d, 0, 0];
      i.color(tn).decal(m, _, [0, 0, 1], n * 0.32, 0.013).decal([m[0], u * (n - 0.095), 0], _, [0, 0, 1], n * 0.18, 8e-3);
    }
  }
}
function Vn(i, e, t, n = 0.025, o = 0.04) {
  const s = Math.sign(t - e), r = Math.abs(t - e), a = [e - s * 0.03, 0, 0], l = [t, 0, 0];
  i.color(ze).lathe(a, [e, 0, 0], [[0, 0.0145], [0, o - 4e-3], [4e-3, o], [0.026, o], [0.03, o - 4e-3], [0.03, n]], 28);
  const c = [[0, n]];
  for (let h = 0.05; h < r - 0.06; h += 0.08) c.push([h, n], [h + 2e-3, n - 12e-4], [h + 6e-3, n - 12e-4], [h + 8e-3, n]);
  c.push([r - 5e-3, n], [r, n - 4e-3], [r, n * 0.45]), i.color(ze).lathe([e, 0, 0], l, c, 24), i.color(Le).lathe([t - s * 4e-3, 0, 0], [t + s * 5e-4, 0, 0], [[0, n * 0.45], [45e-4, n * 0.4], [45e-4, 0]], 14);
}
function Wl(i, e, t = 0.025) {
  const n = Math.sign(e) || 1, o = i.col;
  return i.color(nt).lathe([e, 0, 0], [e + n * 0.035, 0, 0], [[0, t], [0, 0.035], [3e-3, 0.038], [0.032, 0.038], [0.035, 0.035], [0.035, t]], 24), i.color(Zt).lathe([e + n * 0.012, 0, 0], [e + n * 0.023, 0, 0], [[0, 0.0385], [0.011, 0.0385]], 24), i.color(nt).prism([e + n * 0.0175, 0.045, 0], Ve(0.026, 0.03, 8e-3, 2), 0.016, { axis: "z", bevel: 4e-3, seg: 1 }), i.color(o);
}
function ds(i, e, t, n = !1) {
  const o = i.col;
  return i.color(n ? ze : Q).prism(e, Ve(0.3, 0.13, 0.018, 2), 0.042, { axis: "y", bevel: 4e-3, seg: 1 }), n || i.color(tn).decal([e[0] - 0.105, e[1], e[2] + 0.0652], [0, 0, 1], [1, 0, 0], 0.026 + (t > 8 ? 8e-3 : 0), 0.011).color(Wn).decal([e[0], e[1], e[2] + 0.0652], [0, 0, 1], [1, 0, 0], 0.016, 0.016), i.color(o);
}
function rs(i, e, t, n = 0.045, o = 0.03, s = !0) {
  const r = i.col, a = x.norm(t), l = x.sub(e, x.scale(a, o / 2)), c = x.add(e, x.scale(a, o / 2));
  if (i.color(nt).lathe(l, c, [[0, n * 0.35], [0, n], [4e-3, n + 1e-3], [o * 0.5, n - 8e-3], [o - 4e-3, n + 1e-3], [o, n], [o, n * 0.35]], 24), i.color(ze).lathe(x.sub(l, x.scale(a, 3e-3)), x.add(c, x.scale(a, 3e-3)), [[0, 0], [0, n * 0.35], [o + 6e-3, n * 0.35], [o + 6e-3, 0]], 14), s) {
    const h = x.norm(x.cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    for (const d of [-1, 1]) {
      const u = x.add(e, x.scale(a, d * (o / 2 + 9e-3)));
      i.color(Q).sweep([x.sub(u, x.scale(a, 3e-3)), x.add(u, x.scale(a, 3e-3))], vt([[-(n + 0.012), -(n * 0.2)], [n + 0.012, -(n * 0.2)], [n * 0.7, n + 0.02], [-(n * 0.7), n + 0.02]], n * 0.6, 4).map(([m, _], g, p) => {
        const f = m, y = _, v = Math.hypot(f, y) || 1;
        return [m, _, f / v, y / v];
      }), { up: h });
    }
  }
  return i.color(r);
}
function Yc(i, e, t, n) {
  i.color(nt).prism([e, 0.03, t], Ve(0.36, 0.2, 0.03, 3), 0.06, { axis: "y", bevel: 0.01, seg: 2 });
  for (const o of [-0.1, 0.1]) i.color(ze).cyl([e + o, 0.06, t], [e + o, n, t], 0.011, 14).color(ve).cyl([e + o, 0.06, t], [e + o, 0.075, t], 0.022, 14);
}
const Xn = 16, us = 5, ji = (i) => 0.085 + i * 0.047;
function pn(i, e, t = null) {
  Yc(i, e[0], e[2], e[1]);
  for (let n = 0; n < Xn - us; n++) ds(i, [e[0], ji(n), e[2]], n);
  i.color(ze).cyl([e[0], 0.08, e[2]], [e[0], ji(Xn - us) - 0.03, e[2]], 8e-3, 10);
  for (const n of [-1, 1]) i.color(nt).prism([e[0] + n * 0.178, (e[1] + 0.06) / 2, e[2]], vt([[-0.012, -(e[1] - 0.06) / 2], [0.012, -(e[1] - 0.06) / 2], [0.012, (e[1] - 0.06) / 2], [-0.012, (e[1] - 0.06) / 2]], 6e-3, 1), 0.2, { axis: "z", bevel: 6e-3, seg: 1 });
  i.color(nt).prism([e[0], e[1] + 0.02, e[2]], Ve(0.43, 0.2, 0.03, 3), 0.04, { axis: "y", bevel: 0.012, seg: 2 }), (i.stacks ??= []).push({ R: i.xf.R, t: i.xf.t, c: e, link: t, travel: Math.max(0.1, Math.min(0.6, e[1] - ji(Xn) - 0.12)) });
}
function sg(i) {
  for (const [e, t] of (i.stacks ?? []).entries()) {
    const n = t.link?.dof ?? (i.stacks.length > 1 ? `lift_${e}` : "lift");
    i.dofs[n] || i.dof(n, [0, t.travel], 0, "m", "how far the selected weight plates are lifted off the stack; follows the cable or the lever by itself (keyframe it only to override)"), i.part(`stack${i.stacks.length > 1 ? "_" + e : ""}`, { joint: { type: "slide", axis: [0, 1, 0], dof: n } }), i.stack.push({ R: t.R, t: t.t });
    const o = t.c, s = ji(Xn - us);
    for (let r = Xn - us; r < Xn; r++) ds(i, [o[0], ji(r), o[2]], r, r === Xn - 1);
    i.color(ze).cyl([o[0], s - 0.02, o[2]], [o[0], ji(Xn - 1) + 0.12, o[2]], 8e-3, 10), i.color(Le).cyl([o[0], s, o[2] + 0.06], [o[0], s, o[2] + 0.085], 6e-3, 8).color("red").lathe([o[0], s, o[2] + 0.085], [o[0], s, o[2] + 0.115], [[0, 0.012], [4e-3, 0.015], [0.026, 0.015], [0.03, 0.01], [0.03, 0]], 14, !0), i.stack.pop(), t.link?.from && i.couple(n, t.link.from, t.link.from.cable ? 1 / (t.link.ratio ?? 1) : t.link.factor ?? 1);
  }
}
function Xl(i, e, t = 0, n = 6) {
  const s = (l) => 0.085 + l * 0.047, r = e[1], a = [e[0], 0, e[2]];
  i.push(a, [0, t, 0]), Yc(i, 0, 0, r - 0.05);
  for (let l = 0; l < 16 - n; l++) ds(i, [0, s(l), 0], l);
  i.color(Q);
  for (const l of [-1, 1])
    Ge(i, [[l * 0.21, 0, 0], [l * 0.21, r, 0]], 0.06, 0.08, { up: [0, 0, 1], cap: null, r: 0.01 }), i.color(nt).prism([l * 0.245, r / 2, 0], Ve(0.012, r - 0.04, 5e-3, 1), 0.2, { axis: "z", bevel: 5e-3, seg: 1 }).color(Q);
  return Ge(i, [[-0.26, r - 0.03, 0], [0.26, r - 0.03, 0]], 0.1, 0.06, { up: [0, 1, 0], r: 0.012 }), i.prism([0.045, r - 0.085, 0], Ve(0.05, 0.07, 0.012, 2), 0.012, { axis: "x", bevel: 3e-3, seg: 1 }), rs(i, [0.045, r - 0.12, 0], [0, 0, 1], 0.044, 0.03, !1), oi(i, [0, r - 0.03, 0.0505], [0, 0, 1], [1, 0, 0], 0.18, 0.03), i.anchor("pulley", [0, r - 0.12, 0], { doc: "where the cable leaves the top pulley" }), i.pop(), () => {
    i.push(a, [0, t, 0]);
    for (let l = 16 - n; l < 16; l++) ds(i, [0, s(l), 0], l, l === 15);
    i.color(ze).cyl([0, s(15), 0], [0, s(15) + 0.1, 0], 8e-3, 10), i.color(Le).cyl([0, s(16 - n), 0.06], [0, s(16 - n), 0.085], 6e-3, 8).color("red").lathe([0, s(16 - n), 0.085], [0, s(16 - n), 0.115], [[0, 0.012], [4e-3, 0.015], [0.026, 0.015], [0.03, 0.01], [0.03, 0]], 14, !0), i.anchor("attach", [0, s(15) + 0.1, 0], {}), i.pop();
  };
}
const oe = (i, e, t) => ({ default: i, range: e, doc: t }), Bi = {
  barbell: {
    doc: "Olympic barbell, 2.2 m. Origin at the centre of the bar, bar along X.",
    use: 'Hold it: "held_by": "hands". Carry it on the body: "mounted_on": {"effector": "bar_back"} and pin "hand" to "<id>.grip". Or place it (on a rack) with "position".',
    params: { plates: oe(1, [0, 4], "plates per side"), pad: oe(0, [0, 1], "1 = a foam pad round the middle of the bar (hip thrusts, seated calf raises, a bar on the thighs)"), plate_radius: oe(0.225, [0.1, 0.225], "plate radius: 0.225 = full-size 20 kg bumper (45 cm across); 0.17 = 10 kg; 0.13 = 5 kg (smaller plates sit the bar lower on the floor)"), grip_width: oe(0.6, [0.2, 1.3], "distance between the two grip anchors"), length: oe(2.2, [1.2, 2.2], "bar length") },
    build(i, e) {
      const t = i.length / 2, n = t - 0.445, o = i.plate_radius, s = o < 0.2 ? 0.035 : 0.045;
      e.part("bar", { held: !0 }), e.ghost(() => {
        if (e.color(Le).cyl([-n, 0, 0], [n, 0, 0], 0.0145, 16).cyl([n, 0, 0], [t, 0, 0], 0.025, 20).cyl([-n, 0, 0], [-t, 0, 0], 0.025, 20).cyl([n - 0.03, 0, 0], [n, 0, 0], 0.04, 24).cyl([-n + 0.03, 0, 0], [-n, 0, 0], 0.04, 24), e.color("knurl").cyl([0.1, 0, 0], [n - 0.06, 0, 0], 0.0148, 16).cyl([-0.1, 0, 0], [-n + 0.06, 0, 0], 0.0148, 16).cyl([-0.04, 0, 0], [0.04, 0, 0], 0.0148, 16), i.plates > 0) {
          const a = Math.round(i.plates), l = n + 2e-3 + a * (s + 4e-3) + 4e-3;
          e.color(Le).cyl([l, 0, 0], [l + 0.035, 0, 0], 0.033, 20).cyl([-l, 0, 0], [-l - 0.035, 0, 0], 0.033, 20);
        }
        $n(e, n + 2e-3, Math.round(i.plates), o, s), $n(e, -n - 2e-3, Math.round(i.plates), o, s);
      }), e.vis().color(Le).cyl([-n, 0, 0], [n, 0, 0], 0.0145, 18, 0.0145, !1), i.pad >= 0.5 && e.color(yt).lathe([-0.2, 0, 0], [0.2, 0, 0], [[0, 0.015], [0, 0.04], [0.01, 0.048], [0.39, 0.048], [0.4, 0.04], [0.4, 0.015]], 22, !0);
      const r = (a, l) => e.color("knurl").lathe([a, 0, 0], [l, 0, 0], [[0, 0.0145], [2e-3, 0.0148], [l - a - 2e-3, 0.0148], [l - a, 0.0145]], 18);
      r(-0.04, 0.04);
      for (const a of [1, -1])
        n - 0.06 > 0.42 ? (r(a > 0 ? 0.1 : -0.4, a > 0 ? 0.4 : -0.1), r(a > 0 ? 0.41 : -(n - 0.06), a > 0 ? n - 0.06 : -0.41)) : r(a > 0 ? 0.1 : -(n - 0.06), a > 0 ? n - 0.06 : -0.1);
      if (Vn(e, n, t), Vn(e, -n, -t), i.plates > 0) {
        const a = Math.round(i.plates), l = n + 2e-3 + a * (s + 4e-3) + 4e-3;
        Wl(e, l), Wl(e, -l);
      }
      Bt(e, n + 2e-3, Math.round(i.plates), o, s), Bt(e, -n - 2e-3, Math.round(i.plates), o, s), ht(e, "grip", [0, 0, 0], i.grip_width / 2, [1, 0, 0], 0.0145, "grip on the bar"), ht(e, "close", [0, 0, 0], 0.15, [1, 0, 0], 0.0145, "close grip, hands about 30 cm apart (close-grip bench, curls)"), ht(e, "wide", [0, 0, 0], 0.42, [1, 0, 0], 0.0145, "wide grip, hands about 84 cm apart (wide bench, upright row variations)"), ht(e, "snatch", [0, 0, 0], 0.6, [1, 0, 0], 0.0145, "snatch grip, hands next to the collars"), e.anchor("center", [0, 0, 0], { axis: [1, 0, 0], radius: 0.0145, doc: "middle of the bar (one hand, or a hand on each side of it for a landmine-style hold)" }), e.grip("grip", 2, 'both hands, "grip_width" apart').grip("close", 2, "hands 30 cm apart").grip("wide", 2, "hands 84 cm apart").grip("snatch", 2, "hands at the collars").grip("center", 1, "one hand in the middle of the bar");
    }
  },
  ez_bar: {
    doc: "EZ curl bar, 1.2 m, with angled grips. Origin at the centre.",
    use: '"held_by": "hands".',
    params: { plates: oe(1, [0, 3], "10 kg plates per side"), grip_width: oe(0.36, [0.2, 0.6], "distance between grips") },
    build(i, e) {
      e.part("bar", { held: !0 }).color(Le);
      const t = [[-0.36, 0, 0], [-0.24, 0, 0.02], [-0.12, 0, -0.02], [-0.04, 0, 0.015], [0.04, 0, 0.015], [0.12, 0, -0.02], [0.24, 0, 0.02], [0.36, 0, 0]];
      e.ghost(() => {
        e.color(Le).tube(t, 0.014).cyl([0.36, 0, 0], [0.6, 0, 0], 0.025).cyl([-0.36, 0, 0], [-0.6, 0, 0], 0.025), $n(e, 0.37, Math.round(i.plates), 0.16), $n(e, -0.37, Math.round(i.plates), 0.16);
      }), e.vis(), e.color(ze).sweep(t, 0.014, { bend: 0.07, seg: 16 }), Vn(e, 0.385, 0.6, 0.025, 0.035), Vn(e, -0.385, -0.6, 0.025, 0.035), Bt(e, 0.37, Math.round(i.plates), 0.16), Bt(e, -0.37, Math.round(i.plates), 0.16), ht(e, "grip", [0, 0, 0], i.grip_width / 2, [1, 0, 0], 0.014, "angled grip"), tr(e, "close", [0.08, 0, -25e-4], [0.08, 0, -0.035], 0.014, "inner angled grip (narrow, palms turned in a little)"), tr(e, "wide", [0.18, 0, 0], [0.12, 0, 0.04], 0.014, "outer angled grip (wide, palms turned in a little)"), e.grip("grip", 2, 'both hands, "grip_width" apart').grip("close", 2, "inner bends of the bar").grip("wide", 2, "outer bends of the bar");
    }
  },
  dumbbell: {
    doc: "Dumbbell. Origin at the middle of the handle, handle along X.",
    use: '"held_by": "hand_l" (or "hand_r"). Use two entries for a pair.',
    params: { kg: oe(10, [1, 50], "weight, sets the head size") },
    build(i, e) {
      const t = 0.035 + 0.0125 * Math.sqrt(i.kg), n = 0.03 + 18e-4 * i.kg;
      e.part("dumbbell", { held: !0 }), e.ghost(() => e.color("knurl").cyl([-0.065, 0, 0], [0.065, 0, 0], 0.0165, 16).color(Le).cyl([0.065, 0, 0], [0.075, 0, 0], 0.024, 18).cyl([-0.065, 0, 0], [-0.075, 0, 0], 0.024, 18).color(ve).cyl([0.075, 0, 0], [0.075 + n, 0, 0], t, 6).cyl([-0.075, 0, 0], [-0.075 - n, 0, 0], t, 6).color(Le).cyl([0.075 + n, 0, 0], [0.078 + n, 0, 0], t * 0.45, 18).cyl([-0.075 - n, 0, 0], [-0.078 - n, 0, 0], t * 0.45, 18)), e.vis().color("knurl").lathe([-0.065, 0, 0], [0.065, 0, 0], [[0, 0.0158], [0.012, 0.0165], [0.118, 0.0165], [0.13, 0.0158]], 16, !0);
      const o = vt([0, 1, 2, 3, 4, 5].map((s) => [t * Math.cos(s * 60 * se), t * Math.sin(s * 60 * se)]), t * 0.12, 2);
      for (const s of [1, -1]) {
        e.color(ze).lathe([s * 0.065, 0, 0], [s * 0.0755, 0, 0], [[0, 0.016], [0, 0.021], [2e-3, 0.024], [0.0105, 0.024]], 18), e.color(ve).prism([s * (0.075 + n / 2), 0, 0], o, n, { axis: "x", bevel: Math.min(8e-3, n * 0.2), seg: 2 }), e.color(ze).lathe([s * (0.075 + n - 2e-3), 0, 0], [s * (0.078 + n), 0, 0], [[0, t * 0.45], [3e-3, t * 0.43], [5e-3, t * 0.3], [5e-3, 0]], 18);
        for (const r of [1, -1]) e.color(tn).decal([s * (0.075 + n / 2), r * t * 0.866 * 0.995 + r * 4e-4, 0], [0, r, 0], [1, 0, 0], Math.min(0.03, n * 0.6), 0.012);
      }
      e.anchor("handle", [0, 0, 0], { axis: [1, 0, 0], radius: 0.015, palm: [0, 0, -1], doc: "the handle" }), e.anchor("goblet_l", [0.075, 0, 0.045], { palm: [-1, 0, 0], normal: [-0.7, 0, 0.7], up: [1, 0, 0], doc: "left palm under the top head (dumbbell upright)" }), e.anchor("goblet_r", [0.075, 0, -0.045], { palm: [-1, 0, 0], normal: [-0.7, 0, -0.7], up: [1, 0, 0], doc: "right palm under the top head (dumbbell upright)" }), e.anchor("ends_l", [0.078 + n, 0, 0], { axis: [0, 1, 0], palm: [1, 0, 0], doc: "left palm on the outside of one head" }), e.anchor("ends_r", [-0.078 - n, 0, 0], { axis: [0, 1, 0], palm: [-1, 0, 0], doc: "right palm on the outside of the other head" }), e.anchor("head", [0.075 + n / 2, t, 0], { axis: [1, 0, 0], radius: 2e-3, palm: [0, 1, 0], doc: 'one hand on top of a head (dumbbell standing on the floor, renegade row, push-up on dumbbells use "handle")' }), e.grip("handle", 1, "one hand round the handle").grip("goblet", 2, "held upright in both hands under the top head (goblet squat, two-hand overhead extension, pullover)").grip("ends", 2, "level between the palms, one on each head (russian twist, front raise with one dumbbell)").grip("head", 1, "palm on top of one head");
    }
  },
  kettlebell: {
    doc: "Kettlebell. Origin at the middle of the handle; the bell hangs below it.",
    use: '"held_by": "hand_l" / "hand_r", or "hands" for two-handed swings.',
    params: { kg: oe(16, [4, 48], "weight, sets the bell size") },
    build(i, e) {
      const t = 0.06 + 0.011 * Math.sqrt(i.kg), n = t + 0.085, o = [[0, 0], [0, t * 0.5], [4e-3, t * 0.56]];
      for (let r = 0; r <= 14; r++) {
        const a = (-64 + 154 * r / 14) * se;
        o.push([t * 0.93 * (Math.sin(a) + 0.93), t * Math.cos(a) * (a > 60 * se ? 1 - (a - 60 * se) * 0.1 : 1)]);
      }
      o.push([t * 0.93 * 1.93 - 5e-4, 0]);
      const s = -n - t * 0.93 * 0.93;
      e.part("kettlebell", { held: !0 }), e.ghost(() => e.color(Q).sphere([0, -n, 0], t, 28, [1, 0.93, 1]).cyl([0, -n - t * 0.93 + 4e-3, 0], [0, -n - t * 0.93 - 2e-3, 0], t * 0.62, 24).color(Le).tube([[-0.055, -n + t * 0.75, 0], [-0.062, -0.02, 0], [-0.045, 0, 0], [0.045, 0, 0], [0.062, -0.02, 0], [0.055, -n + t * 0.75, 0]], 0.016)), e.vis().color(nt).lathe([0, s - 2e-3, 0], [0, s + 1, 0], o, 28, !0), e.color(nt).sweep([[-0.055, -n + t * 0.75, 0], [-0.062, -0.02, 0], [-0.045, 0, 0], [0.045, 0, 0], [0.062, -0.02, 0], [0.055, -n + t * 0.75, 0]], ma(0.032, 0.032, 14), { bend: 0.03, caps: !1 }), oi(e, [0, -n + t * 0.05, t * 1.017], [0, 0.05, 1], [1, 0, 0], t * 0.36, t * 0.1), e.anchor("handle", [0, 0, 0], { axis: [1, 0, 0], radius: 0.016, palm: [0, 0, -1], doc: "the handle" }), ht(e, "grip", [0, 0, 0], 0.03, [1, 0, 0], 0.016, "two-handed grip on the handle"), e.anchor("horns_l", [0.06, -0.035, 0], { axis: [0, 1, 0], radius: 0.016, palm: [1, 0, 0], doc: "left hand round the left horn" }), e.anchor("horns_r", [-0.06, -0.035, 0], { axis: [0, 1, 0], radius: 0.016, palm: [-1, 0, 0], doc: "right hand round the right horn" }), e.anchor("bell_l", [t, -n, 0], { axis: [0, 1, 0], palm: [1, 0, 0], doc: "left palm on the side of the bell" }), e.anchor("bell_r", [-t, -n, 0], { axis: [0, 1, 0], palm: [-1, 0, 0], doc: "right palm on the side of the bell" }), e.anchor("bottoms_up", [0, 0, 0], { axis: [1, 0, 0], radius: 0.016, palm: [0, 0, 1], doc: 'handle, bell up above the fist (palm faces the other way from "handle")' }), e.grip("handle", 1, "one hand, bell hanging below or resting on the forearm (swing, clean, press, snatch)").grip("grip", 2, "both hands on the handle (two-hand swing)").grip("horns", 2, "both hands round the horns (goblet squat, halo)").grip("bell", 2, "palms on the bell, handle up (bell goblet)").grip("bottoms_up", 1, "bell balanced upside down above the fist");
    }
  },
  medicine_ball: {
    doc: "Medicine ball. Origin at its centre.",
    use: '"held_by": "hands" (palms on either side).',
    params: { radius: oe(0.14, [0.09, 0.2], "ball radius") },
    build(i, e) {
      const t = i.radius;
      e.part("ball", { held: !0 }).ghost(() => e.color("ball").sphere([0, 0, 0], t, 28)).vis().color("slate").sphere([0, 0, 0], t, 28);
      const n = [];
      for (let o = 0; o <= 8; o++) {
        const s = (-22 + 44 * o / 8) * se;
        n.push([t * Math.sin(s), t * Math.cos(s) + 3e-4]);
      }
      e.color("ball").lathe([0, 0, 0], [1, 0, 0], n, 40, !0), e.color(ve).torus([t * Math.sin(22 * se), 0, 0], t * Math.cos(22 * se) + 2e-4, 18e-4, [1, 0, 0], 44, 6).torus([-t * Math.sin(22 * se), 0, 0], t * Math.cos(22 * se) + 2e-4, 18e-4, [1, 0, 0], 44, 6), e.torus([0, 0, 0], t - 8e-4, 18e-4, [0, 1, 0], 48, 6), e.color(tn).decal([0, t * Math.cos(10 * se) + 9e-4, t * Math.sin(10 * se)], [0, Math.cos(10 * se), Math.sin(10 * se)], [1, 0, 0], t * 0.3, t * 0.07), e.anchor("grip_l", [i.radius, 0, 0], { doc: "left palm" }), e.anchor("grip_r", [-i.radius, 0, 0], { doc: "right palm" }), e.anchor("under_l", [i.radius * 0.6, -i.radius * 0.8, 0], { palm: [0.6, -0.8, 0], normal: [0.6, -0.8, 0], doc: "left palm under the ball" }), e.anchor("under_r", [-i.radius * 0.6, -i.radius * 0.8, 0], { palm: [-0.6, -0.8, 0], normal: [-0.6, -0.8, 0], doc: "right palm under the ball" }), e.anchor("palm", [0, -i.radius, 0], { palm: [0, -1, 0], doc: "one hand under the ball (one-arm throw)" }), e.anchor("top", [0, i.radius, 0], { normal: [0, 1, 0], doc: "top of the ball, for a hand pressing on it (medicine-ball push-up: place the ball, do not hold it)" }), e.grip("grip", 2, "palms on the sides (chest pass, slam, twist)").grip("under", 2, "palms under the ball (wall ball, overhead throw)").grip("palm", 1, "one hand under the ball");
    }
  },
  bench: {
    doc: "Adjustable bench. Origin on the floor under the seat/backrest hinge. The backrest extends toward -Z, the seat toward +Z, so a lifter lying face up has root pitch -90 with the head at -Z.",
    use: 'Lying: pin "sacrum" to "<id>.seat" and "upper_back" to "<id>.back". Sitting upright (incline 80): pin "seat" to "<id>.seat" and "upper_back" to "<id>.back". Decline: "incline" -15 with "leg_hooks": 1 and pin "ankle" to "<id>.hook". Face down on an incline (chest-supported row, prone incline curl, prone incline raise): do NOT use this bench (its pad is as wide as the hips, so the thighs cannot get round it and the body ends up as a plank with the feet far behind): use the ready-made custom piece "prone_row_bench" (reference "chest supported incline row"). Step-ups, Bulgarian split squats, elevated push-ups: pin the foot or hands to "<id>.seat". Bench dips: hands on the end of the seat, pin "hand" to "<id>.edge" ("anchor": true). Also the seat for any seated exercise: a gym bench, never a chair.',
    params: {
      incline: oe(0, [-30, 85], "backrest angle, 0 = flat, 85 = upright, negative = decline (head lower; -25 to -30 for a decline sit-up board)"),
      height: oe(0.44, [0.3, 0.78], "pad height (0.7 to 0.78 for a tall prone-row bench the arms hang straight down from)"),
      back_length: oe(0.92, [0.4, 1.1], "backrest pad length: shorter so the head reaches past its end (lying triceps extensions, pullovers) or for a short-backed seat"),
      uprights: oe(0, [0, 1], '1 = bench-press uprights with J-hooks behind the head end (bench press, JM press, lying extensions with a rack); the bar may rest on "<id>.rack_l"/"rack_r"'),
      leg_hooks: oe(0, [0, 1], "1 = ankle roller past the end of the seat to hook the feet under (decline sit-up, decline press)")
    },
    build(i, e) {
      const t = i.height;
      if (i.leg_hooks >= 0.5) {
        e.part("hooks").color(Q), Ge(e, [[0, 0.04, 0.5], [0, t + 0.05, 0.64]], 0.06, 0.045, { up: [0, 0, 1], cap: null }), e.color(ze).cyl([-0.2, t + 0.05, 0.64], [0.2, t + 0.05, 0.64], 0.013, 12);
        for (const r of [1, -1]) e.color(yt).lathe([r * 0.025, t + 0.05, 0.64], [r * 0.2, t + 0.05, 0.64], [[0, 0], [0, 0.044], [4e-3, 0.05], [0.167, 0.05], [0.175, 0.044], [0.175, 0]], 22, !0).color(nt).lathe([r * 0.198, t + 0.05, 0.64], [r * 0.21, t + 0.05, 0.64], [[0, 0.03], [8e-3, 0.03], [0.012, 0.02], [0.012, 0]], 16, !0);
        for (const [r, a] of [["l", 0.09], ["r", -0.09]]) e.anchor("hook_" + r, [a, t - 0.04, 0.64], { doc: 'front of the ankle hooked under the roller (pin "ankle")' });
      }
      const n = t - 0.135;
      e.part("frame").color(Q);
      const o = i.back_length, s = -Math.min(0.86, o - 0.06);
      Ge(e, [[0, n, 0.47], [0, n, s]], 0.075, 0.055, { cap: "both" });
      for (const [r, a] of [[0.42, 0.34], [s + 0.02, s + 0.12]]) {
        Ge(e, [[0, 0.045, r], [0, n, a]], 0.075, 0.05, { up: [0, 0, 1], cap: null }), Ge(e, [[-0.27, 0.035, r], [0.27, 0.035, r]], 0.07, 0.05, { up: [0, 1, 0], cap: "both" });
        for (const l of [1, -1]) e.color(ve).prism([l * 0.23, 4e-3, r], Ve(0.07, 0.07, 0.02, 3), 8e-3, { axis: "y", bevel: 2e-3, seg: 1 }).color(Q);
      }
      for (const r of [1, -1]) e.color(ve).cyl([r * 0.285, 0.042, 0.45], [r * 0.31, 0.042, 0.45], 0.04, 18).color(ze).cyl([r * 0.282, 0.042, 0.45], [r * 0.313, 0.042, 0.45], 0.012, 10).color(Q);
      if (e.color(ze).pipe([[0.12, 0.05, s], [0.12, 0.12, s - 0.14], [-0.12, 0.12, s - 0.14], [-0.12, 0.05, s]], 0.014, 0.05, 12, !0).color(Q), o >= 0.66 && e.prism([0, n + 0.04, -0.47], Ve(0.36, 0.05, 0.012, 2), 0.05, { axis: "x", bevel: 4e-3, seg: 1 }), o >= 0.66) for (let r = 0; r < 6; r++) e.color(Wn).decal([0.0255, n + 0.04, -0.33 - r * 0.055], [1, 0, 0], [0, 0, 1], 0.022, 0.016).decal([-0.0255, n + 0.04, -0.33 - r * 0.055], [-1, 0, 0], [0, 0, 1], 0.022, 0.016);
      e.color("red").lathe([0.04, n + 0.01, 0.2], [0.075, n + 0.01, 0.2], [[0, 0.012], [4e-3, 0.016], [0.03, 0.016], [0.035, 0.01], [0.035, 0]], 14, !0).color(Q);
      for (const r of [1, -1]) e.color(Q).prism([r * 0.05, 0, 0], vt([[0.1, n + 0.02], [-0.12, n + 0.02], [-0.05, t - 0.075], [0.02, t - 0.075]], [0.01, 0.02, 0.02, 0.01], 3), 0.01, { axis: "x", bevel: 3e-3, seg: 1 });
      e.color(ze).cyl([-0.058, t - 0.09, -0.02], [0.058, t - 0.09, -0.02], 0.012, 12).color(Q), hi(e, { seatH: t, seatLen: 0.4, backLen: o, backAngle: i.incline, width: 0.32 });
      for (const [r, a] of [["l", 0.3], ["r", -0.1]]) e.anchor("side_" + r, [0.16, t, a], { normal: [0, 1, 0], doc: "the +X long edge of the pad, for the " + (r === "l" ? "left" : "right") + ' hand of a bench dip across the bench (back to this edge, "anchor": true); swap l and r if you face the other way' });
      if (i.uprights >= 0.5 && i.incline <= 30) {
        const r = -Math.cos(i.incline * se) * o - 0.12, a = t + Math.sin(-i.incline * se) * -o;
        e.part("uprights").color(Q);
        for (const [l, c] of [["l", 1], ["r", -1]]) {
          const h = c * 0.55, d = Math.max(0.95, a + 0.55);
          Ge(e, [[h, 0.04, r], [h, d + 0.08, r]], 0.06, 0.06, { up: [0, 0, 1], cap: "both" }), Ge(e, [[h - 0.15, 0.03, r], [h + 0.15, 0.03, r]], 0.06, 0.05, { up: [0, 1, 0], cap: "both" }), e.color(ze).box([h, d, r + 0.05], [0.05, 0.02, 0.07]).box([h, d + 0.035, r + 0.08], [0.05, 0.05, 0.015]).color(Q), e.anchor("rack_" + l, [h, d + 0.025, r + 0.045], { doc: "J-hook where the bar rests between sets" });
        }
      }
      for (const [r, a] of [["l", 0.14], ["r", -0.14]]) e.anchor("edge_" + r, [a, t, 0.4], { normal: [0, 1, 0], doc: 'corner at the end of the seat (pin "hand" to "<id>.edge" for bench dips: back to the bench, "anchor": true)' });
      if (i.incline > 8) {
        const r = [0, t - 0.11 + Math.sin(i.incline * se) * 0.4, -Math.cos(i.incline * se) * 0.4 - 0.02 - 0.06 * Math.sin(i.incline * se)];
        e.color(Q), Ge(e, [[0, n + 0.03, -0.47], r], 0.05, 0.035, { up: [1, 0, 0], cap: null });
      }
    }
  },
  squat_rack: {
    doc: "Power rack with J-hooks, safety bars and a pull-up bar. Origin on the floor at the centre of the cage; the hooks face +Z.",
    use: `Place a barbell on the hooks with "position" = this rack's "hook" anchor (see describe). Pin "hand" to "<id>.pullup" for pull-ups.`,
    params: { hook_height: oe(1.42, [0.5, 1.9], "height of the J-hooks"), safety_height: oe(0.8, [0.3, 1.4], "height of the safety bars"), width: oe(1.15, [1, 1.3], "distance between uprights") },
    build(i, e) {
      const t = i.width / 2, n = 2.3, o = 0.55, s = 0.075, r = i.hook_height, a = i.safety_height;
      e.part("frame").color(Q);
      for (const l of [-t, t]) {
        for (const d of [-o, o]) {
          Ge(e, [[l, 0.05, d], [l, n, d]], s, s, { up: [0, 0, 1], cap: "end", r: 8e-3 }), e.color(Wn);
          for (let u = 0.3; u < n - 0.15; u += u > 0.85 && u < 1.6 ? 0.0254 * 1 * 2 : 0.0508 * 2)
            e.disc([l, u, d + Math.sign(d) * (s / 2 + 4e-4)], [0, 0, Math.sign(d)], 95e-4, 8), e.disc([l + Math.sign(l) * (s / 2 + 4e-4), u, d], [Math.sign(l), 0, 0], 95e-4, 8).disc([l - Math.sign(l) * (s / 2 + 4e-4), u, d], [-Math.sign(l), 0, 0], 95e-4, 8);
          e.color(Q);
        }
        Ge(e, [[l, 0.03, -o - 0.2], [l, 0.03, o + 0.2]], s, 0.06, { up: [0, 1, 0], r: 8e-3 });
        for (const d of [-o - 0.15, o + 0.15]) e.color(ve).prism([l, 3e-3, d], Ve(0.08, 0.1, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 });
        e.color(Q), Ge(e, [[l, n - s / 2, -o], [l, n - s / 2, o]], s, s, { up: [0, 1, 0], cap: null, r: 8e-3 }), e.color(ze).cyl([l, a, -o - 0.12], [l, a, o + 0.12], 0.02, 16);
        for (const d of [-o - 0.12, o + 0.12]) Vt(e, [l, a, d], [0, 0, Math.sign(d)], 0.02, ve);
        for (const d of [-o, o]) e.color(Le).cyl([l - 0.03, a + 0.035, d + Math.sign(d) * (s / 2 + 0.01)], [l + 0.03, a + 0.035, d + Math.sign(d) * (s / 2 + 0.01)], 6e-3, 8);
        const c = o + s / 2, h = r - 25e-4;
        e.color(Q).prism([l, 0, 0], vt([[c - 2e-3, h - 0.11], [c + 8e-3, h - 0.11], [c + 8e-3, h - 0.03], [c + 0.066, h - 0.03], [c + 0.066, h + 0.045], [c + 0.05, h + 0.045], [c + 0.05, h - 0.012], [c + 8e-3, h - 0.012], [c + 8e-3, h + 0.05], [c - 2e-3, h + 0.05]], [3e-3, 3e-3, 0.012, 0.012, 6e-3, 6e-3, 3e-3, 3e-3, 3e-3, 3e-3], 2), 0.06, { axis: "x", bevel: 3e-3, seg: 1 }), e.color(tn).prism([l, h - 65e-4, c + 0.029], Ve(0.054, 0.042, 4e-3, 1), 0.012, { axis: "y", bevel: 2e-3, seg: 1 }), e.color(Le).cyl([l, h - 0.07, c - 2e-3], [l, h - 0.07, c - 0.03], 8e-3, 10), e.color(Q).cyl([l + Math.sign(l) * s / 2, 0.55, -o], [l + Math.sign(l) * 0.09, 0.55, -o], 0.032, 16).color(ze).cyl([l + Math.sign(l) * 0.09, 0.55, -o], [l + Math.sign(l) * 0.3, 0.55, -o], 0.025, 16), Vt(e, [l + Math.sign(l) * 0.3, 0.55, -o], [Math.sign(l), 0, 0], 0.025, ve), e.color(Q);
      }
      Ge(e, [[-t, n - s / 2, -o], [t, n - s / 2, -o]], s, s, { up: [0, 1, 0], cap: null, r: 8e-3 }), Ge(e, [[-t, 0.03, -o], [t, 0.03, -o]], s, 0.06, { up: [0, 1, 0], cap: null, r: 8e-3 }), oi(e, [0, n - s / 2, -o + s / 2 + 5e-4], [0, 0, 1], [1, 0, 0], 0.24, 0.04);
      for (const l of [1, -1]) e.color(ze).cyl([l * t * 0.6, 0.03, -o + s / 2], [l * t * 0.6, 0.03, -o + s / 2 + 0.06], 0.012, 10);
      e.color(Le).cyl([-t, n - 0.03, o], [t, n - 0.03, o], 0.016, 18), e.color("knurl").cyl([-0.52, n - 0.03, o], [-0.2, n - 0.03, o], 0.0162, 18).cyl([0.2, n - 0.03, o], [0.52, n - 0.03, o], 0.0162, 18), e.anchor("hook", [0, i.hook_height + 0.012, o + 0.06], { axis: [1, 0, 0], doc: "where the centre of a racked barbell sits" }), ht(e, "pullup", [0, n - 0.03, o], 0.3, [1, 0, 0], 0.016, "pull-up bar grip (shoulder width)"), ht(e, "pullup_wide", [0, n - 0.03, o], 0.45, [1, 0, 0], 0.016, "wide pull-up grip");
    }
  },
  pull_up_bar: {
    doc: "Free-standing pull-up bar. Origin on the floor under the middle of the bar; bar along X.",
    use: 'Pin "hand" to "<id>.grip" with "anchor": true so the body hangs from it.',
    params: {
      height: oe(2.3, [1.8, 2.7], "bar height"),
      grip_width: oe(0.62, [0.2, 1.2], "distance between grips"),
      // off by default: reviewers marked the two handles under the bar as extra equipment on every pull-up (2026-11-18)
      neutral_handles: oe(0, [0, 1], '1 = two parallel (neutral-grip) handles hanging under the middle of the bar (anchors "neutral_l", "neutral_r")')
    },
    build(i, e) {
      const t = i.height;
      e.part("frame").color(Q);
      for (const n of [-0.7, 0.7]) {
        Ge(e, [[n, 0.06, 0], [n, t + 0.06, 0]], 0.07, 0.07, { up: [0, 0, 1], cap: "end", r: 8e-3 }), Ge(e, [[n, 0.03, -0.52], [n, 0.03, 0.52]], 0.07, 0.06, { up: [0, 1, 0], r: 8e-3 });
        for (const o of [1, -1])
          e.color(Q).prism([n, 0, 0], vt([[o * 0.035, 0.06], [o * 0.25, 0.06], [o * 0.035, 0.32]], [5e-3, 0.02, 0.02], 3), 0.012, { axis: "x", bevel: 3e-3, seg: 1 }), e.color(ve).prism([n, 3e-3, o * 0.47], Ve(0.08, 0.09, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 });
        e.color(Q);
      }
      if (e.color(Le).cyl([-0.7, t, 0], [0.7, t, 0], 0.016, 18).color("knurl").cyl([-0.62, t, 0], [-0.24, t, 0], 0.0162, 18).cyl([0.24, t, 0], [0.62, t, 0], 0.0162, 18), ht(e, "grip", [0, i.height, 0], i.grip_width / 2, [1, 0, 0], 0.016, "grip on the bar"), ht(e, "wide", [0, i.height, 0], 0.48, [1, 0, 0], 0.016, "wide grip on the bar"), ht(e, "narrow", [0, i.height, 0], 0.11, [1, 0, 0], 0.016, "narrow grip, hands about 22 cm apart (chin-up, close-grip pull-up)"), i.neutral_handles) for (const [n, o] of [["l", 0.17], ["r", -0.17]])
        e.color(Q).prism([o, i.height - 0.05, 0], vt([[-0.03, 0.05], [0.03, 0.05], [0.12, -0.05], [-0.12, -0.05]], [0.01, 0.01, 0.015, 0.015], 3), 0.012, { axis: "x", bevel: 3e-3, seg: 1 }), e.color(ze).cyl([o, i.height - 0.1, -0.125], [o, i.height - 0.1, 0.125], 0.014, 14), jt(e, [o, i.height - 0.1, -0.105], [o, i.height - 0.1, 0.105], 0.017), e.anchor("neutral_" + n, [o, i.height - 0.1, 0], { axis: [0, 0, 1], radius: 0.017, doc: "parallel handle, palms facing each other" });
    }
  },
  dip_bars: {
    doc: "Parallel dip bars running along Z. Origin on the floor between them.",
    use: 'Pin "hand" to "<id>.grip" with "anchor": true.',
    params: { height: oe(1.3, [0.9, 1.5], "bar height"), width: oe(0.56, [0.42, 0.7], "distance between the bars") },
    build(i, e) {
      e.part("frame");
      const t = i.height;
      for (const n of [-i.width / 2, i.width / 2]) {
        e.color(Q), Ge(e, [[n, 0.05, -0.35], [n, t - 0.06, -0.35], [n, t - 2e-3, -0.3]], 0.06, 0.06, { up: [0, 0, 1], bend: 0.05, cap: null, r: 8e-3 }), Ge(e, [[n, 0.028, -0.6], [n, 0.028, 0.42]], 0.07, 0.055, { up: [0, 1, 0], r: 8e-3 }), e.prism([n, 0, 0], vt([[-0.38, 0.055], [-0.1, 0.055], [-0.38, 0.33]], [0.01, 0.02, 0.02], 3), 0.012, { axis: "x", bevel: 3e-3, seg: 1 });
        for (const o of [-0.55, 0.37]) e.color(ve).prism([n, 3e-3, o], Ve(0.08, 0.08, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 });
        e.color(ze).cyl([n, t, -0.33], [n, t, 0.4], 0.016, 16), jt(e, [n, t, -0.12], [n, t, 0.36], 0.019), Vt(e, [n, t, 0.4], [0, 0, 1], 0.016, ve);
      }
      e.color(Q), Ge(e, [[-i.width / 2, 0.35, -0.35], [i.width / 2, 0.35, -0.35]], 0.05, 0.05, { up: [0, 1, 0], cap: null, r: 8e-3 }), Ge(e, [[-i.width / 2, 0.028, -0.55], [i.width / 2, 0.028, -0.55]], 0.06, 0.05, { up: [0, 1, 0], cap: null, r: 8e-3 }), e.anchor("grip_l", [i.width / 2, i.height, 0.1], { axis: [0, 0, 1], radius: 0.019, doc: "left bar" }), e.anchor("grip_r", [-i.width / 2, i.height, 0.1], { axis: [0, 0, 1], radius: 0.019, doc: "right bar" });
    }
  },
  plyo_box: {
    doc: "Plyometric box. Origin on the floor under its centre.",
    use: 'Pin "foot" (orientation "flat") or "hand" to "<id>.top". Explicit pin offsets are not needed: place the box where the contact should be.',
    params: { height: oe(0.5, [0.05, 0.9], "box height (0.05 to 0.15 for an aerobic step or a calf-raise block)"), width: oe(0.6, [0.3, 1], "side to side"), depth: oe(0.5, [0.3, 1], "front to back") },
    build(i, e) {
      const t = i.height, n = i.width, o = i.depth;
      if (e.part("box").color(cs).prism([0, t / 2, 0], Ve(n, o, 0.012, 2), t, { axis: "y", bevel: 0.01, seg: 2 }), e.color(ve).prism([0, t - 3e-3, 0], Ve(n - 0.04, o - 0.04, 0.02, 3), 8e-3, { axis: "y", bevel: 3e-3, seg: 1 }), t > 0.3) for (const s of [1, -1]) e.color(Wn).prism([s * (n / 2 + 4e-4), t * 0.78, 0], vt([[-0.06, -0.018], [0.06, -0.018], [0.06, 0.018], [-0.06, 0.018]], 0.017, 4), 12e-4, { axis: "x", bevel: 0, seg: 1 });
      for (const s of [1, -1]) e.color(tn).decal([0, t * 0.5, s * (o / 2 + 5e-4)], [0, 0, s], [s, 0, 0], Math.min(0.12, n * 0.3), 0.03);
      for (const s of [1, -1]) for (const r of [1, -1]) e.color(ve).cyl([s * (n / 2 - 0.04), 0, r * (o / 2 - 0.04)], [s * (n / 2 - 0.04), 4e-3, r * (o / 2 - 0.04)], 0.02, 10);
      e.anchor("top", [0, i.height, 0], { normal: [0, 1, 0], doc: "centre of the top" }), e.anchor("top_l", [i.width * 0.22, i.height, 0], { normal: [0, 1, 0], doc: "left half of the top" }), e.anchor("top_r", [-i.width * 0.22, i.height, 0], { normal: [0, 1, 0], doc: "right half of the top" });
    }
  },
  mat: {
    doc: "Exercise mat, 1.8 x 0.6 m, long axis along Z. Origin at its centre on the floor.",
    use: "Decoration for floor exercises; contacts still use the floor.",
    params: { rolled: oe(0, [0, 1], "1 = rolled up (for pictures and a mat carried or stored)") },
    build(i, e) {
      if (i.rolled >= 0.5) {
        e.part("mat").color(Vl).lathe([-0.31, 0.075, 0], [0.31, 0.075, 0], [[0, 0.02], [0, 0.075], [0.62, 0.075], [0.62, 0.02]], 32).color("belt").cyl([0.18, 0.075, 0], [0.22, 0.075, 0], 0.078).cyl([-0.18, 0.075, 0], [-0.22, 0.075, 0], 0.078);
        return;
      }
      e.part("mat").color(Vl).prism([0, 6e-3, 0], Ve(0.62, 1.85, 0.03, 4), 0.012, { axis: "y", bevel: 4e-3, seg: 2 });
      for (let t = -8; t <= 8; t++) e.color("slate").decal([0, 0.0121, t * 0.1], [0, 1, 0], [1, 0, 0], 0.56, 25e-4);
      e.color(tn).decal([0, 0.0122, -0.86], [0, 1, 0], [1, 0, 0], 0.12, 0.025);
    }
  },
  stability_ball: {
    doc: "Stability (Swiss) ball. Origin on the floor under it.",
    use: 'Pin "seat", "sacrum" or "upper_back" to "<id>.top".',
    params: { radius: oe(0.325, [0.225, 0.4], "ball radius") },
    build(i, e) {
      const t = i.radius;
      e.part("ball").color("swiss").sphere([0, t, 0], t, 36, [1, 0.96, 1]);
      for (const n of [[1, 0, 0], [0, 0, 1]]) e.color("slate").torus([0, t, 0], t * 0.999, 12e-4, n, 64, 4);
      e.color(tn).decal([0, t + t * 0.96 * 0.5, t * 0.866 + 1e-3], [0, 0.5, 0.866], [1, 0, 0], t * 0.3, t * 0.06).color(tn).disc([t * 0.999 + 5e-4, t, 0], [1, 0, 0], 8e-3, 10), e.anchor("top", [0, 2 * i.radius, 0], { normal: [0, 1, 0], doc: "top of the ball" });
    }
  },
  cable_machine: {
    doc: "Single adjustable cable column. Origin on the floor where the user stands; the column is at +Z.",
    use: 'Set "held_by" to "hand_l" / "hand_r" (attachment "handle"), "hands" (attachments "bar", "rope", "v_bar", "ez_bar", "lat_bar"), or "ankle_l" / "ankle_r" (attachment "ankle_strap"); the cable follows. For crossovers and flyes with a handle in each hand use "cable_crossover".',
    params: { pulley_height: oe(2, [0.1, 2.2], "height of the pulley"), bar_width: oe(0.52, [0.3, 1], "length of the straight bar attachment; its grip puts the hands this much minus 30 cm apart (upright rows and wide rows need a longer bar)"), pulley_reach: oe(0, [0, 0.8], "an arm carries the pulley this far out from the column toward the user, so a cable can come straight down from overhead (pulldowns, overhead triceps work) or straight up from the floor in front (upright rows) while the user stands clear of the column"), distance: oe(0.7, [0.3, 1.6], "how far in front of the user the column is"), attachment: { default: "bar", options: ["bar", "handle", "rope", "v_bar", "ez_bar", "lat_bar", "ankle_strap"], doc: 'what hangs on the cable: straight bar, single stirrup handle, triceps rope, V-bar (neutral close grip), EZ curl bar, long lat bar, ankle strap ("held_by": "ankle_l" / "ankle_r")' }, pulley_ratio: oe(2, [1, 2], "cable pulled per unit the weight stack rises: 1, or 2 for a 2:1 pulley (the stack moves half as far)") },
    build(i, e) {
      const t = i.distance, n = i.pulley_height;
      e.part("frame").color(Q), e.color(nt).prism([0, 0.03, t + 0.15], Ve(0.7, 0.7, 0.06, 4), 0.06, { axis: "y", bevel: 0.015, seg: 2 });
      for (const l of [1, -1]) for (const c of [1, -1]) e.color(ve).cyl([l * 0.29, 0, t + 0.15 + c * 0.29], [l * 0.29, 6e-3, t + 0.15 + c * 0.29], 0.03, 12);
      e.color(Q), Ge(e, [[0, 0.06, t + 0.12], [0, 2.3, t + 0.12]], 0.1, 0.1, { up: [0, 0, 1], cap: "end", r: 0.014 }), Ge(e, [[0, 2.2, t + 0.12], [0, 2.2, t + 0.3], [0, 1.95, t + 0.3]], 0.08, 0.08, { up: [1, 0, 0], bend: 0.06, cap: null, r: 0.012 }), e.color(Wn);
      for (let l = 0.25; l < 2.2; l += 0.06) e.disc([0, l, t + 0.0695], [0, 0, -1], 8e-3, 8);
      pn(e, [0, 1.9, t + 0.3], { from: { cable: "cable" }, ratio: i.pulley_ratio }), e.color(Q).prism([0, n, t + 0.12], Ve(0.15, 0.15, 0.03, 3), 0.17, { axis: "y", bevel: 0.012, seg: 2 }), e.color(Q).prism([0, n, t + 5e-3], vt([[0.04, -0.04], [0.08, -0.06], [0.08, 0.06], [0.04, 0.04]], 0.01, 2).map(([l, c]) => [l - 0.04, c]), 0.08, { axis: "x", bevel: 6e-3, seg: 1 });
      const o = i.pulley_reach, s = t - 0.04 - o;
      if (o > 0.05) {
        const l = n >= 1 ? n + 0.07 : n - 0.07;
        e.color(Q), Ge(e, [[0, l, t + 0.05], [0, l, s]], 0.07, 0.06, { up: [1, 0, 0], cap: "end", r: 0.01 }), e.box([0, (l + n) / 2, s], [0.03, Math.abs(l - n) + 0.02, 0.07]);
      }
      rs(e, [0, n, s], [1, 0, 0], 0.046, 0.03), e.color("red").lathe([0.075, n + 0.03, t + 0.12], [0.11, n + 0.03, t + 0.12], [[0, 0.012], [4e-3, 0.016], [0.03, 0.016], [0.035, 0.01], [0.035, 0]], 14, !0), e.anchor("pulley", [0, n - 0.045, s], { doc: "where the cable leaves the pulley" }), e.part("attachment", { held: !0 }).color(Le);
      const r = Math.max(0.5, n - 0.75);
      e.push([0, r, t - 0.06 - o]);
      const a = () => {
        e.color(ze).cyl([0, 0, 0], [0, 0.03, 0], 0.01, 12).torus([0, 0.042, 0], 0.012, 35e-4, [0, 0, 1], 16, 6);
      };
      if (e.ghost(() => {
        e.color(Le), i.attachment === "bar" ? e.cyl([-i.bar_width / 2, 0, 0], [i.bar_width / 2, 0, 0], 0.014).cyl([0, 0, 0], [0, 0.05, 0], 0.01) : i.attachment === "rope" ? e.color(ve).tube([[-0.05, -0.2, 0], [0, 0, 0], [0.05, -0.2, 0]], 0.014).sphere([-0.05, -0.2, 0], 0.025).sphere([0.05, -0.2, 0], 0.025) : i.attachment === "v_bar" ? e.cyl([0, 0, 0], [0, 0.05, 0], 0.01).tube([[0.07, -0.16, 0], [0.012, -0.02, 0], [-0.012, -0.02, 0], [-0.07, -0.16, 0]], 0.012).color(ve).cyl([0.055, -0.12, 0], [0.085, -0.2, 0], 0.016).cyl([-0.055, -0.12, 0], [-0.085, -0.2, 0], 0.016) : i.attachment === "ez_bar" ? e.tube([[-0.24, 0, 0], [-0.14, 0, 0.015], [-0.06, 0, -0.015], [0.06, 0, -0.015], [0.14, 0, 0.015], [0.24, 0, 0]], 0.014).cyl([0, 0, 0], [0, 0.05, 0], 0.01) : i.attachment === "lat_bar" ? e.tube([[-0.6, -0.07, 0], [-0.46, 0, 0], [0.46, 0, 0], [0.6, -0.07, 0]], 0.015).cyl([0, 0, 0], [0, 0.05, 0], 0.01) : i.attachment === "ankle_strap" ? e.color("belt").lathe([0, -0.04, 0], [0, 0.04, 0], [[0, 0.05], [0.08, 0.05]], 24).color(Le).tube([[0, 0, 0.05], [0, 0, 0.09]], 6e-3) : e.cyl([-0.06, 0, 0], [0.06, 0, 0], 0.015).color(ve).tube([[-0.06, 0, 0], [0, 0, 0.11], [0.06, 0, 0]], 6e-3);
      }), e.vis(), i.attachment === "bar") {
        const l = i.bar_width / 2, c = Math.max(0.11, l - 0.15);
        e.color(ze).cyl([-l, 0, 0], [l, 0, 0], 0.014, 16).color("knurl").cyl([-(l - 0.06), 0, 0], [-0.05, 0, 0], 0.0141, 16).cyl([0.05, 0, 0], [l - 0.06, 0, 0], 0.0141, 16);
        for (const h of [1, -1]) Vt(e, [h * l, 0, 0], [h, 0, 0], 0.014, ve);
        a(), ht(e, "grip", [0, 0, 0], c, [1, 0, 0], 0.014, "grip on the bar"), e.anchor("attach", [0, 0.05, 0], {});
      } else if (i.attachment === "rope") {
        e.color(ci).sweep([[-0.05, -0.2, 0], [-0.012, -0.03, 0], [0, 0, 0], [0.012, -0.03, 0], [0.05, -0.2, 0]], 0.014, { bend: 0.03, seg: 12, caps: !1 });
        for (const l of [1, -1]) e.color(ve).lathe([l * 0.05, -0.2, 0], [l * 0.0565, -0.227, 0], [[-0.012, 0.0145], [0, 0.022], [0.012, 0.025], [0.024, 0.02], [0.028, 0]], 16, !0);
        e.color(ze).lathe([0, -0.012, 0], [0, 0.012, 0], [[0, 0.018], [0.024, 0.018]], 14), e.anchor("grip_l", [0.04, -0.14, 0], { axis: [0.24, -1, 0], radius: 0.014 }), e.anchor("grip_r", [-0.04, -0.14, 0], { axis: [-0.24, -1, 0], radius: 0.014 }), e.anchor("attach", [0, 0, 0], {});
      } else if (i.attachment === "v_bar")
        a(), e.color(ze).sweep([[0.07, -0.16, 0], [0.012, -0.02, 0], [-0.012, -0.02, 0], [-0.07, -0.16, 0]], 0.011, { bend: 0.02, seg: 12 }), jt(e, [0.055, -0.12, 0], [0.085, -0.2, 0], 0.016), jt(e, [-0.055, -0.12, 0], [-0.085, -0.2, 0], 0.016), e.anchor("grip_l", [0.07, -0.16, 0], { axis: [0.35, -0.94, 0], radius: 0.016, palm: [0.94, 0.35, 0], doc: "left handle of the V-bar, palms facing each other" }), e.anchor("grip_r", [-0.07, -0.16, 0], { axis: [-0.35, -0.94, 0], radius: 0.016, palm: [-0.94, 0.35, 0], doc: "right handle of the V-bar" }), e.anchor("attach", [0, 0.05, 0], {});
      else if (i.attachment === "ez_bar") {
        a(), e.color(ze).sweep([[-0.24, 0, 0], [-0.14, 0, 0.015], [-0.06, 0, -0.015], [0.06, 0, -0.015], [0.14, 0, 0.015], [0.24, 0, 0]], 0.014, { bend: 0.06, seg: 14 });
        for (const l of [1, -1]) Vt(e, [l * 0.24, 0, 0], [l, 0, 0], 0.014, ve);
        ht(e, "grip", [0, 0, 0], 0.13, [1, 0, 0], 0.014, "angled grip on the EZ attachment"), e.anchor("attach", [0, 0.05, 0], {});
      } else if (i.attachment === "lat_bar") {
        a(), e.color(ze).sweep([[-0.6, -0.07, 0], [-0.46, 0, 0], [0.46, 0, 0], [0.6, -0.07, 0]], 0.015, { bend: 0.08, seg: 14 });
        for (const l of [1, -1])
          jt(e, [l * 0.49, -0.015, 0], [l * 0.592, -0.066, 0], 0.0165), Vt(e, [l * 0.6, -0.07, 0], [l * 0.9, -0.45, 0], 0.015, ve);
        e.color("knurl").cyl([-0.43, 0, 0], [-0.3, 0, 0], 0.0151, 14).cyl([0.3, 0, 0], [0.43, 0, 0], 0.0151, 14), ht(e, "grip", [0, 0, 0], 0.4, [1, 0, 0], 0.015, "grip on the long bar"), ht(e, "wide", [0, -0.05, 0], 0.53, [1, 0, 0], 0.015, "grip on the angled ends"), e.anchor("attach", [0, 0.05, 0], {});
      } else i.attachment === "ankle_strap" ? (e.color("belt").lathe([0, -0.04, 0], [0, 0.04, 0], [[0, 0.046], [4e-3, 0.05], [0.076, 0.05], [0.08, 0.046]], 24, !0), e.color(qc).torus([0, -0.036, 0], 0.0495, 2e-3, [0, 1, 0], 32, 4).torus([0, 0.036, 0], 0.0495, 2e-3, [0, 1, 0], 32, 4), e.color(ze).cyl([0, 0, 0.048], [0, 0, 0.062], 8e-3, 10).torus([0, 0, 0.076], 0.012, 4e-3, [1, 0, 0], 16, 6), e.anchor("cuff", [0, 0, 0], { axis: [0, 1, 0], radius: 0, palm: [0, 0, -1], doc: "the ankle inside the cuff" }), e.anchor("attach", [0, 0, 0.09], {}), e.grip("cuff", 1, 'round the ankle: "held_by": "ankle_l" or "ankle_r"')) : (e.color(ze).cyl([-0.06, 0, 0], [0.06, 0, 0], 0.011, 12), jt(e, [-0.052, 0, 0], [0.052, 0, 0], 0.015), e.color(ci).sweep([[-0.06, 0, 0], [-0.03, 0, 0.08], [0, 0, 0.1], [0.03, 0, 0.08], [0.06, 0, 0]], Tn(0.02, 4e-3, 15e-4, 1), { up: [0, 1, 0], bend: 0.03 }), e.color(ze).torus([0, 0, 0.1], 9e-3, 3e-3, [1, 0, 0], 14, 5), e.anchor("handle", [0, 0, 0], { axis: [1, 0, 0], radius: 0.015, palm: [0, 0, -1], doc: "stirrup handle" }), e.anchor("attach", [0, 0, 0.11], {}));
      e.pop(), e.part("cable", { cable: { from: "pulley", to: "attach", radius: 4e-3 } });
    }
  },
  lat_pulldown: {
    doc: "Lat pulldown station. Origin on the floor under the seat; the user faces +Z toward the column.",
    use: 'Pin "seat" to "<id>.seat", set "held_by": "hands" (the bar follows the hands, the cable follows the bar).',
    params: { grip_width: oe(0.9, [0.3, 1.2], "distance between grips on the bar"), seat_height: oe(0.5, [0.4, 0.6], "seat height"), pulley_ratio: oe(1, [1, 2], "cable pulled per unit the weight stack rises: 1, or 2 for a 2:1 pulley (the stack moves half as far)") },
    build(i, e) {
      const t = i.seat_height;
      e.part("frame").color(Q), Ge(e, [[0, 0.06, 0.6], [0, 2.3, 0.6], [0, 2.3, -0.02]], 0.1, 0.1, { up: [1, 0, 0], bend: 0.1, cap: "end", r: 0.014 }), Ge(e, [[0, 0.035, -0.3], [0, 0.035, 0.95]], 0.1, 0.07, { up: [0, 1, 0], r: 0.012 });
      for (const n of [-0.3, 0.95]) {
        Ge(e, [[-0.32, 0.035, n], [0.32, 0.035, n]], 0.08, 0.07, { up: [0, 1, 0], r: 0.012 });
        for (const o of [1, -1]) e.color(ve).prism([o * 0.28, 3e-3, n], Ve(0.08, 0.09, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 }).color(Q);
      }
      Ge(e, [[0, 0.07, 0.02], [0, t - 0.09, 0.02]], 0.08, 0.08, { up: [0, 0, 1], cap: null, r: 0.012 }), pn(e, [0, 1.9, 0.82], { from: { cable: "cable" }, ratio: i.pulley_ratio }), hs(e, [0, t - 0.035, 0], [0.38, 0.07, 0.34], { r: 0.07 }), e.color(Q), Ge(e, [[0, t - 0.15, 0.6], [0, t - 0.15, 0.4], [0, t + 0.2, 0.2]], 0.06, 0.06, { up: [1, 0, 0], bend: 0.08, cap: null, r: 0.01 }), e.color(ze).cyl([-0.235, t + 0.2, 0.2], [0.235, t + 0.2, 0.2], 0.014, 12);
      for (const n of [1, -1]) e.color(yt).lathe([n * 0.035, t + 0.2, 0.2], [n * 0.22, t + 0.2, 0.2], [[0, 0], [0, 0.044], [5e-3, 0.05], [0.18, 0.05], [0.185, 0.044], [0.185, 0]], 22, !0).color(nt).lathe([n * 0.218, t + 0.2, 0.2], [n * 0.232, t + 0.2, 0.2], [[0, 0.03], [0.01, 0.03], [0.014, 0.018], [0.014, 0]], 14, !0);
      e.color("red").lathe([0.03, t + 0.1, 0.45], [0.065, t + 0.1, 0.45], [[0, 0.012], [4e-3, 0.016], [0.03, 0.016], [0.035, 0.01], [0.035, 0]], 14, !0), rs(e, [0, 2.245, 0.05], [1, 0, 0], 0.045, 0.03), e.color(Q).prism([0, 2.27, 0.06], Ve(0.1, 0.06, 0.02, 2), 0.1, { axis: "z", bevel: 0.01, seg: 1 }), oi(e, [0.0505, 2.3, 0.3], [1, 0, 0], [0, 0, 1], 0.22, 0.035), e.anchor("seat", [0, t, 0], { normal: [0, 1, 0], doc: "seat pad" }), e.anchor("pulley", [0, 2.2, 0.05], { doc: "top pulley" }), e.part("bar", { held: !0 }).ghost(() => e.color(Le).tube([[-0.62, 1.86, 0.05], [-0.48, 1.93, 0.05], [0.48, 1.93, 0.05], [0.62, 1.86, 0.05]], 0.015).cyl([0, 1.93, 0.05], [0, 1.98, 0.05], 0.01)).vis(), e.color(ze).sweep([[-0.62, 1.86, 0.05], [-0.48, 1.93, 0.05], [0.48, 1.93, 0.05], [0.62, 1.86, 0.05]], 0.015, { bend: 0.08, seg: 14 });
      for (const n of [1, -1])
        jt(e, [n * 0.505, 1.918, 0.05], [n * 0.612, 1.864, 0.05], 0.0165), Vt(e, [n * 0.62, 1.86, 0.05], [n * 0.88, -0.47, 0], 0.015, ve);
      e.color("knurl").cyl([-0.47, 1.93, 0.05], [-0.3, 1.93, 0.05], 0.0151, 14).cyl([0.3, 1.93, 0.05], [0.47, 1.93, 0.05], 0.0151, 14), e.color(ze).cyl([0, 1.93, 0.05], [0, 1.96, 0.05], 0.01, 12).torus([0, 1.972, 0.05], 0.012, 35e-4, [0, 0, 1], 16, 6), ht(e, "grip", [0, 1.93, 0.05], i.grip_width / 2, [1, 0, 0], 0.015, "grip on the pulldown bar", [0, 0, -1]), ht(e, "close", [0, 1.93, 0.05], 0.16, [1, 0, 0], 0.015, "close grip on the middle of the bar (close-grip or reverse-grip pulldown)", [0, 0, -1]), tr(e, "wide", [0.55, 1.895, 0.05], [0.14, -0.07, 0], 0.015, "on the angled ends of the bar (wide-grip pulldown)", [0, 0, -1]), e.anchor("attach", [0, 1.98, 0.05], {}), e.part("cable", { cable: { from: "pulley", to: "attach", radius: 4e-3 } });
    }
  },
  seated_row: {
    doc: "Seated cable row. Origin on the floor under the seat; the user faces +Z toward the foot plates and pulley.",
    use: 'Pin "seat" to "<id>.seat", "foot" (orientation "flat") to "<id>.foot", set "held_by": "hands".',
    params: { seat_height: oe(0.42, [0.3, 0.5], "seat height"), pulley_ratio: oe(1, [1, 2], "cable pulled per unit the weight stack rises: 1, or 2 for a 2:1 pulley (the stack moves half as far)") },
    build(i, e) {
      const t = i.seat_height;
      e.part("frame").color(Q), Ge(e, [[0, t - 0.115, -0.75], [0, t - 0.115, 1.22]], 0.1, 0.07, { up: [0, 1, 0], r: 0.012 }), Ge(e, [[0, 0.06, -0.55], [0, t - 0.15, -0.55]], 0.08, 0.08, { up: [0, 0, 1], cap: null, r: 0.012 }), Ge(e, [[-0.27, 0.035, -0.55], [0.27, 0.035, -0.55]], 0.08, 0.07, { up: [0, 1, 0], r: 0.012 }), Ge(e, [[0, 0.06, 1.25], [0, 1.2, 1.25]], 0.1, 0.1, { up: [0, 0, 1], cap: "end", r: 0.014 }), e.color(nt).prism([0, 0.03, 1.25], Ve(0.6, 0.6, 0.05, 4), 0.06, { axis: "y", bevel: 0.015, seg: 2 });
      for (const n of [1, -1]) e.color(ve).prism([n * 0.23, 3e-3, -0.55], Ve(0.08, 0.09, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 });
      pn(e, [0, 1, 1.42], { from: { cable: "cable" }, ratio: i.pulley_ratio }), hs(e, [0, t - 0.035, -0.1], [0.34, 0.07, 0.9], { r: 0.07 }), e.anchor("seat", [0, t, 0], { normal: [0, 1, 0], doc: "seat pad" });
      for (const [n, o] of [["l", 0.14], ["r", -0.14]]) {
        e.push([o, t - 0.05, 0.86], [-65, 0, 0]), e.color(Q).prism([0, -0.018, 0], Ve(0.15, 0.32, 0.025, 3), 0.016, { axis: "y", bevel: 4e-3, seg: 1 }), e.color(ve).prism([0, 1e-3, 0], Ve(0.13, 0.3, 0.02, 3), 0.02, { axis: "y", bevel: 4e-3, seg: 1 });
        for (let s = 0; s < 6; s++) e.color(nt).decal([0, 0.0112, -0.12 + s * 0.048], [0, 1, 0], [1, 0, 0], 0.1, 6e-3);
        e.color(Q).prism([0, 0.03, 0.155], Ve(0.15, 0.06, 0.012, 2), 0.016, { axis: "z", bevel: 4e-3, seg: 1 }), e.anchor("foot_" + n, [0, 0.011, 0], { normal: [0, 1, 0], doc: "foot plate" }), e.pop();
      }
      e.color(Q), Ge(e, [[0, t - 0.115, 0.8], [0, t - 0.05, 0.86]], 0.05, 0.05, { up: [1, 0, 0], cap: null }), rs(e, [0, t + 0.18, 1.18], [1, 0, 0], 0.04, 0.028), e.anchor("pulley", [0, t + 0.18, 1.14], { doc: "low pulley" }), e.part("handle", { held: !0 }).ghost(() => e.color(Le).cyl([-0.3, t + 0.2, 0.7], [0.3, t + 0.2, 0.7], 0.014).cyl([0, t + 0.2, 0.7], [0, t + 0.2, 0.76], 0.01)).vis(), e.color(ze).cyl([-0.3, t + 0.2, 0.7], [0.3, t + 0.2, 0.7], 0.014, 16), e.color("knurl").cyl([-0.26, t + 0.2, 0.7], [-0.05, t + 0.2, 0.7], 0.0141, 16).cyl([0.05, t + 0.2, 0.7], [0.26, t + 0.2, 0.7], 0.0141, 16);
      for (const n of [1, -1]) Vt(e, [n * 0.3, t + 0.2, 0.7], [n, 0, 0], 0.014, ve);
      e.color(ze).cyl([0, t + 0.2, 0.7], [0, t + 0.2, 0.735], 0.01, 12).torus([0, t + 0.2, 0.748], 0.012, 35e-4, [0, 1, 0], 16, 6), ht(e, "grip", [0, t + 0.2, 0.7], 0.2, [1, 0, 0], 0.014, "row bar grip"), ht(e, "close", [0, t + 0.2, 0.7], 0.08, [1, 0, 0], 0.014, "close grip on the middle of the bar"), ht(e, "wide", [0, t + 0.2, 0.7], 0.27, [1, 0, 0], 0.014, "wide grip near the ends of the bar"), e.anchor("attach", [0, t + 0.2, 0.76], {}), e.part("cable", { cable: { from: "pulley", to: "attach", radius: 4e-3 } });
    }
  },
  leg_press: {
    doc: "45-degree leg press. Origin on the floor under the seat. The backrest reclines toward -Z, the sled rides up toward +Z.",
    use: 'root pitch about -55 (the backrest reclines 35 degrees from the floor). Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "foot" (orientation "flat") to "<id>.foot". Add "mounted_on": "foot_l" to the equipment entry: the sled then follows the feet ("travel" is taken from the body), so author the press with the legs (knees from about 90 to nearly straight). Without it, keyframe "travel".',
    params: { stance_width: oe(0.3, [0.1, 0.6], "distance between the feet on the plate") },
    build(i, e) {
      const t = [0, Math.SQRT1_2, Math.SQRT1_2];
      e.part("frame").color(Q);
      for (const n of [-0.4, 0.4]) {
        Ge(e, [[n, 0.04, -0.62], [n, 0.04, 1.42]], 0.1, 0.08, { up: [0, 1, 0], r: 0.012 }), e.color(ze).cyl([n, 0.3, -0.02], [n, 1.62, 1.3], 0.03, 16).color(Q), Ge(e, [[n, 0.08, 1.32], [n, 1.66, 1.32]], 0.07, 0.07, { up: [0, 0, 1], cap: "end", r: 0.01 }), Ge(e, [[n, 0.08, 0], [n, 0.33, 0]], 0.07, 0.07, { up: [0, 0, 1], cap: null, r: 0.01 }), e.prism([n, 0, 0], vt([[-0.06, 0.24], [0.06, 0.24], [0.06, 0.36], [-0.02, 0.36]], 0.01, 2), 0.08, { axis: "x", bevel: 6e-3, seg: 1 }), e.prism([n, 0, 0], vt([[1.26, 1.56], [1.38, 1.56], [1.38, 1.68], [1.32, 1.68]], 0.01, 2), 0.08, { axis: "x", bevel: 6e-3, seg: 1 });
        for (const o of [-0.6, 1.4]) e.color(ve).prism([n, 3e-3, o], Ve(0.1, 0.08, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 }).color(Q);
        e.color(Q), Ge(e, [[n * 0.62, 0.15, 0.05], [n * 0.62, 0.36, 0.05], [n * 0.62, 0.38, 0.22]], 0.04, 0.04, { up: [1, 0, 0], bend: 0.04, cap: null }), jt(e, [n * 0.62, 0.38, 0.12], [n * 0.62, 0.38, 0.3], 0.019), Vt(e, [n * 0.62, 0.38, 0.3], [0, 0, 1], 0.019, ve);
      }
      for (const n of [-0.6, 0.5, 1.4]) Ge(e, [[-0.4, 0.04, n], [0.4, 0.04, n]], 0.08, 0.07, { up: [0, 1, 0], cap: null, r: 0.012 });
      Ge(e, [[-0.4, 1.62, 1.32], [0.4, 1.62, 1.32]], 0.07, 0.07, { up: [0, 1, 0], cap: null, r: 0.01 }), Ge(e, [[0, 0.07, -0.05], [0, 0.2, -0.05], [0, 0.2, -0.45]], 0.08, 0.06, { up: [1, 0, 0], bend: 0.05, cap: null }), e.push([0, 0.2, -0.05]), hi(e, { seatH: 0.1, seatLen: 0.34, backLen: 0.8, backAngle: 35, width: 0.4 }), e.pop(), e.dof("travel", [0, 0.5], 0, "m", "how far the sled has been pushed away: 0 = knees fully bent, about 0.45 = legs nearly straight"), e.part("sled", { joint: { type: "slide", axis: t, dof: "travel" } }), e.push([0, 0.3 + 0.5 * t[1] + 0.2 * t[1], 0.2 + 0.5 * t[2] - 0.2 * t[2]], [-135, 0, 0]), e.color(Q).prism([0, -0.025, 0], Ve(0.74, 0.54, 0.04, 4), 0.03, { axis: "y", bevel: 8e-3, seg: 2 }), e.color(er).prism([0, -6e-3, 0], Ve(0.7, 0.5, 0.035, 4), 0.012, { axis: "y", bevel: 3e-3, seg: 1 });
      for (let n = 0; n < 7; n++) for (let o = 0; o < 9; o++) e.color(nt).decal([-0.27 + o * 0.0675, 3e-4, -0.2 + n * 0.066], [0, 1, 0], [n + o & 1 ? 1 : 1e-4, 0, n + o & 1 ? 1e-4 : 1], 0.03, 6e-3);
      e.color(Q), Ge(e, [[-0.43, -0.07, 0], [0.43, -0.07, 0]], 0.1, 0.06, { up: [0, 1, 0], cap: null, r: 0.012 });
      for (const n of [1, -1])
        e.color(Q).prism([n * 0.4, -0.07, 0], Ve(0.07, 0.1, 0.02, 2), 0.16, { axis: "z", bevel: 0.01, seg: 1 }), e.color(ze).cyl([n * 0.43, -0.07, 0], [n * 0.6, -0.07, 0], 0.025, 16), Vt(e, [n * 0.6, -0.07, 0], [n, 0, 0], 0.025, ve);
      e.push([0, -0.07, 0]), Bt(e, 0.44, 2, 0.2, 0.045), Bt(e, -0.44, 2, 0.2, 0.045), e.pop(), e.anchor("foot_l", [i.stance_width / 2, 0, 0.15], { normal: [0, 1, 0], doc: "left foot on the plate" }), e.anchor("foot_r", [-i.stance_width / 2, 0, 0.15], { normal: [0, 1, 0], doc: "right foot on the plate" }), e.rider("travel", "foot_l"), e.pop();
    }
  },
  leg_extension: {
    doc: "Seated leg extension. Origin on the floor under the seat; the user faces +Z.",
    use: 'Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "shin" to "<id>.pad". Keyframe "angle". To fit any body: slide the backrest back ("back_offset" about 0.09) so the knees reach the pivot, sit right back (pin "seat" to "<id>.seat_back" instead of "<id>.seat"), leave the legs unpinned and add "mounted_on": "ankle_l" to the equipment entry: the lever then follows the lower leg ("angle" is taken from the body, not from keyframes) and the pad stays on the shin whatever the leg length. With "handles": 1, pin "hand" to "<id>.grip".',
    params: {
      back_offset: oe(0, [0, 0.3], "how far the backrest is moved back from the knee pivot (the seat grows with it); about 0.09 puts an adult's knees on the pivot"),
      lever_length: oe(0.4, [0.25, 0.5], "distance from the knee pivot to the shin pad"),
      handles: oe(0, [0, 1], '1 = side handles next to the seat (anchors "grip")')
    },
    build(i, e) {
      ql(e, !1, i);
    }
  },
  leg_curl: {
    doc: "Seated leg curl. Origin on the floor under the seat; the user faces +Z. The legs start out straight in front with the roller pad under the lower legs just above the heels; a second pad holds the thighs down.",
    use: 'Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "calf" to "<id>.pad". Keyframe "angle". To fit any body: slide the backrest back ("back_offset" about 0.06) so the knees reach the pivot, sit right back (pin "seat" to "<id>.seat_back" instead of "<id>.seat"), shorten the seat ("seat_length" about 0.3) so the calves clear its front edge, leave the legs unpinned and add "mounted_on": "ankle_l" to the equipment entry: the lever then follows the lower leg ("angle" is taken from the body, not from keyframes) and the pad stays under the lower leg whatever the leg length. With "handles": 1, pin "hand" to "<id>.grip".',
    params: {
      back_offset: oe(0, [0, 0.3], "how far the backrest is moved back from the knee pivot (the seat grows with it); about 0.06 puts an adult's knees on the pivot"),
      lever_length: oe(0.4, [0.25, 0.5], "distance from the knee pivot to the roller pad"),
      seat_length: oe(0.42, [0.26, 0.42], "how far the seat pad reaches forward toward the knee pivot; about 0.3 leaves room for the calves at the bottom of the curl"),
      thigh_pad: oe(0.17, [0.14, 0.3], "height of the centre of the thigh hold-down pad above the seat (its underside is 0.05 lower)"),
      handles: oe(0, [0, 1], '1 = side handles next to the seat (anchors "grip")')
    },
    build(i, e) {
      ql(e, !0, i);
    }
  },
  lying_leg_curl: {
    doc: "Lying (prone) leg curl. Origin on the floor under the crest of the bench, where the hips go; the user lies face down with the head toward +Z and the feet toward -Z. The chest pad slopes 8 degrees down toward the head and the thigh pad 10 degrees down toward the knees; the lever pivots on the knee axis just past the thigh pad and its roller rests on the back of the lower legs.",
    use: 'root pitch about 98 (face down, head a little lower than the hips), hip flexion about 23 so the thighs lie on the thigh pad. Pin "pelvis" to "<id>.hips", "chest" to "<id>.chest", "hand" to "<id>.grip"; leave the legs unpinned and add "mounted_on": "ankle_l" to the equipment entry: the lever then follows the lower leg ("angle" is taken from the body, not from keyframes), so the roller stays on the calves whatever the leg length. Without "mounted_on", keyframe "angle" with the knee flexion and pin "ankle" to "<id>.pad".',
    params: { lever_length: oe(0.32, [0.26, 0.42], "distance from the knee pivot to the roller pad") },
    build(i, e) {
      const n = i.lever_length, o = 0.055, s = [0, 0.78 - 0.012, -0.4], r = -0.66;
      e.part("frame").color(Q).box([0, 0.03, 0.22], [0.08, 0.06, 1.34]).box([0, 0.03, 0.86], [0.62, 0.06, 0.08]).box([-0.2, 0.03, s[2]], [1.2, 0.06, 0.08]).box([0, (0.78 - 0.1) / 2, 0.03], [0.08, 0.78 - 0.1, 0.08]).box([0, (0.78 - 0.17) / 2, 0.4], [0.08, 0.78 - 0.17, 0.08]).cyl([0, 0.32, 0], [0, 0.78 - 0.15, -0.24], 0.022);
      for (const c of [-0.345, 0.345]) e.box([c, (s[1] + 0.05) / 2, s[2]], [0.06, s[1] + 0.05, 0.06]);
      e.color(ve).box([0.3, 0.03, 0.86], [0.04, 0.066, 0.086]).box([-0.3, 0.03, 0.86], [0.04, 0.066, 0.086]).box([0.39, 0.03, s[2]], [0.04, 0.066, 0.086]).box([-0.79, 0.03, s[2]], [0.04, 0.066, 0.086]), e.push([0, 0.78, 0], [8, 0, 0]), e.color(Q).box([0, -0.085, 0.25], [0.2, 0.03, 0.44]).color(yt).box([0, -0.035, 0.26], [0.36, 0.07, 0.5]), e.anchor("chest", [0, 0, 0.38], { normal: [0, 1, 0], slide: !0, doc: 'chest pad (pin "chest"); the chest may rest anywhere along it' }), e.pop(), e.push([0, 0.78, 0], [-10, 0, 0]), e.color(Q).box([0, -0.085, -0.16], [0.24, 0.03, 0.3]).color(yt).box([0, -0.035, -0.165], [0.48, 0.07, 0.35]), e.pop(), e.anchor("hips", [0, 0.78 + 0.115, 0], { normal: [0, 1, 0], doc: 'where the centre of the pelvis rests, above the crest of the bench (pin "pelvis")' }), e.color(Q).cyl([0, 0.78 - 0.3, 0.44], [0, 0.78 - 0.3, 0.62], 0.02).color(Le).cyl([-0.33, 0.78 - 0.3, 0.62], [0.33, 0.78 - 0.3, 0.62], 0.016);
      for (const [c, h] of [["l", 1], ["r", -1]])
        e.color(ve).cyl([h * 0.185, 0.78 - 0.3, 0.62], [h * 0.32, 0.78 - 0.3, 0.62], 0.02), e.anchor("grip_" + c, [h * 0.25, 0.78 - 0.3, 0.62], { axis: [1, 0, 0], radius: 0.02, doc: "hand grip on the crossbar below the head end" });
      const a = Xl(e, [r, 1.36, s[2]], 90);
      e.dof("angle", [0, 130], 0, "deg", "how far the lever has been curled up: 0 = knees straight (lower legs in line with the thighs), 90 = lower legs at right angles to the thighs; equals the knee flexion"), e.part("lever", { joint: { type: "hinge", origin: s, axis: [1, 0, 0], dof: "angle", factor: 1 } }), e.push(s, [-15, 0, 0]);
      const l = [0, 0.038 + o, -n];
      for (const c of [1, -1]) e.color(Q).cyl([c * 0.27, 0, 0], [c * 0.315, 0, 0], 0.04).tube([[c * 0.292, 0, 0], [c * 0.292, l[1], l[2]]], 0.02);
      e.color(Le).cyl([-0.3, l[1], l[2]], [0.3, l[1], l[2]], 0.012).cyl([-0.375, 0, 0], [-0.5, 0, 0], 0.015), e.color(Q).cyl([-0.455, 0, 0], [-0.485, 0, 0], 0.11, 28).color(yt).cyl([-0.26, l[1], l[2]], [0.26, l[1], l[2]], o, 24);
      for (const [c, h] of [["l", 0.1], ["r", -0.1]]) e.anchor("pad_" + c, [h, 0, -n], { normal: [0, 1, 0], slide: !0, doc: "line of the lower leg under the roller pad; the pad rests on the back of the leg above the heel and may roll along it" });
      e.rider("angle", "pad_l"), e.pop(), e.part("weights", { joint: { type: "slide", axis: [0, 1, 0], dof: "angle", factor: 22e-4 } }), a(), e.part("cable", { cable: { from: "pulley", to: "attach", radius: 4e-3 } });
    }
  },
  calf_raise: {
    doc: "Standing calf raise machine. Origin on the floor where the user stands, facing the column at +Z. A foot platform 0.15 m high has its rear edge under the balls of the feet so the heels hang free behind it; two shoulder pads ride up and down on a guided carriage, and the weight stack is in the column.",
    use: 'Stand tall. Pin "ball" to "<id>.platform" with "orientation": "free" and "anchor": true (the feet carry the body and pivot on the edge), "bar_back" to "<id>.pad_line" (keeps the shoulders under the pads). Add "mounted_on": "bar_back" to the equipment entry: the carriage then rides on the shoulders of whatever body performs it (its "height" is taken from the body, not from keyframes). Pin "hand" to "<id>.grip". The weight plates rise with the carriage by themselves. Without "mounted_on", keyframe "height" yourself.',
    params: { stance_width: oe(0.28, [0.1, 0.5], "distance between the balls of the feet on the platform") },
    build(i, e) {
      e.part("frame").color(Q);
      for (const a of [-0.39, 0.39]) e.box([a, 0.03, 0.39], [0.07, 0.06, 1.24]).color(ve).box([a, 0.03, -0.22], [0.076, 0.066, 0.04]).color(Q);
      e.box([0, 0.03, 0.98], [0.85, 0.06, 0.07]).box([0, 0.03, 0.66], [0.85, 0.06, 0.07]).box([0, (0.15 - 8e-3) / 2, 0.09 + 0.185], [0.71, 0.15 - 8e-3, 0.33]).cyl([-0.355, 0.15 - 0.02, 0.09 + 0.02], [0.355, 0.15 - 0.02, 0.09 + 0.02], 0.02), e.color(ve).box([0, 0.15 - 6e-3, 0.09 + 0.19], [0.66, 0.012, 0.3], 4e-3), e.anchor("platform_l", [i.stance_width / 2, 0.15, 0.09 + 0.035], { normal: [0, 1, 0], doc: 'rear edge of the foot platform, under the ball of the left foot (pin "ball" with "orientation": "free")' }), e.anchor("platform_r", [-i.stance_width / 2, 0.15, 0.09 + 0.035], { normal: [0, 1, 0], doc: "rear edge of the foot platform, under the ball of the right foot" }), e.anchor("pad_line", [0, 1.6, -0.12], { normal: [0, 0, 1], slide: !0, doc: 'vertical plane the upper back keeps to while the shoulders travel under the pads (pin "bar_back")' }), e.color(Le).cyl([-0.11, 0.06, 0.66], [-0.11, 2.06 - 0.05, 0.66], 0.014, 16).cyl([0.11, 0.06, 0.66], [0.11, 2.06 - 0.05, 0.66], 0.014, 16), e.color(Q).box([0, 2.06 - 0.03, 0.66 + 0.08], [0.48, 0.06, 0.24]);
      const r = Xl(e, [0, 2.06, 0.66 + 0.2], 180);
      e.dof("height", [1, 2], 1.6, "m", 'height of the underside of the shoulder pads above the floor; set by the body when the piece has "mounted_on"'), e.dof("lift", [0, 0.6], 0, "m", "how far the selected weight plates are lifted off the stack"), e.part("carriage", { joint: { type: "slide", axis: [0, 1, 0], dof: "height" } }), e.color(Q).box([0, 0.07, 0.66], [0.4, 0.2, 0.09]).color(Le).cyl([-0.11, -0.045, 0.66], [-0.11, 0.185, 0.66], 0.022, 16).cyl([0.11, -0.045, 0.66], [0.11, 0.185, 0.66], 0.022, 16);
      for (const [a, l] of [["l", 1], ["r", -1]]) {
        const c = l * 0.14;
        e.color(Q).tube([[c, 0.055, 0.66 - 0.03], [c, 0.055, 0.02]], 0.022).color(ve).cyl([c, 0.055, 0.15], [c, 0.055, 0.29], 0.026), e.push([c, 0, -0.04], [0, 0, -10 * l]), e.color(Q).box([0, 0.095, 0], [0.1, 0.02, 0.2]).color(yt).box([0, 0.045, 0], [0.15, 0.09, 0.26]), e.pop(), e.anchor("pad_" + a, [c, 0, -0.04], { normal: [0, -1, 0], doc: "underside of the shoulder pad" }), e.anchor("grip_" + a, [c, 0.055, 0.22], { axis: [0, 0, 1], radius: 0.026, doc: "hand grip on the pad arm, in front of the shoulder" });
      }
      e.rider("height", "pad_l", 0.022), e.part("weights", { joint: { type: "slide", axis: [0, 1, 0], dof: "lift" } }), r(), e.couple("lift", { dof: "height" }, 1), e.part("cable", { cable: { from: "pulley", to: "attach", radius: 4e-3 } });
    }
  },
  chest_press: {
    doc: 'Seated chest press machine. Origin on the floor under the seat; the user faces +Z. With "lever": 1 the handles hang on two lever arms from a pivot above the user and swing forward on an arc.',
    use: 'Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "hand" to "<id>.grip". Keyframe "press". To fit any body: set "lever": 1, "handle_height" about 0.47 (mid-chest) and "handle_reach" about 0.14, and add "mounted_on": "hand_l" to the equipment entry: the handles then travel with the hands ("press" is taken from the body, not from keyframes), so author the arms as for a bench press and the machine follows.',
    params: {
      seat_height: oe(0.46, [0.36, 0.56], "seat height"),
      grip_width: oe(0.6, [0.4, 0.8], "distance between handles"),
      handle_height: oe(0.62, [0.35, 0.75], "height of the handles above the seat at the start; about 0.47 is mid-chest for an adult"),
      handle_reach: oe(0.12, [0.05, 0.35], "how far in front of the backrest hinge the handles are at the start"),
      lever: oe(0, [0, 1], "1 = lever arms hinged above the user, the handles swing forward on an arc (0 = the handles slide on a straight line)")
    },
    build(i, e) {
      $l(e, i, [0, 0.12, 1]);
    }
  },
  shoulder_press: {
    doc: 'Seated shoulder press machine. Origin on the floor under the seat; the user faces +Z. With "lever": 1 the handles are on two lever arms hinged behind the user and swing up on an arc.',
    use: 'Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "hand" to "<id>.grip". Keyframe "press". To fit any body: set "lever": 1, "handle_height" about 0.7 (just above the shoulders) and "handle_reach" about 0.12, and add "mounted_on": "hand_l" to the equipment entry: the handles then travel with the hands ("press" is taken from the body, not from keyframes), so author the arms as for an overhead press and the machine follows.',
    params: {
      seat_height: oe(0.46, [0.36, 0.56], "seat height"),
      grip_width: oe(0.6, [0.4, 0.8], "distance between handles"),
      handle_height: oe(0.9, [0.55, 1], "height of the handles above the seat at the start; about 0.7 is just above the shoulders of an adult"),
      handle_reach: oe(0.05, [0, 0.3], "how far in front of the backrest hinge the handles are at the start"),
      lever: oe(0, [0, 1], "1 = lever arms hinged behind the user, the handles swing up on an arc (0 = the handles slide on a straight line)")
    },
    build(i, e) {
      $l(e, i, [0, 1, 0.06]);
    }
  },
  pec_deck: {
    doc: "Pec deck / chest fly machine. Origin on the floor under the seat; the user faces +Z. Two arms swing about vertical pivots and carry a vertical handle each.",
    use: 'Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "hand" to "<id>.grip". Keyframe "angle". To fit any body: put the pivots over the shoulders ("pivot_width" about 0.36, "pivot_offset" about 0.06), carry the arms over the head ("arm_height" about 0.78) and add "mounted_on": "hand_l" to the equipment entry: the arms then swing with the hands ("angle" is taken from the body, not from keyframes), so author the fly with the arms and the machine follows.',
    params: {
      seat_height: oe(0.46, [0.36, 0.56], "seat height"),
      handle_height: oe(0.5, [0.35, 0.65], "height of the middle of the handles above the seat"),
      pivot_width: oe(0.72, [0.3, 0.8], "distance between the two arm pivots; about 0.36 puts them over the shoulder joints"),
      pivot_offset: oe(-0.2, [-0.25, 0.15], "how far in front of the backrest hinge the arm pivots are (negative = behind the backrest)"),
      arm_length: oe(0.5, [0.4, 0.65], "distance from a pivot to its handle"),
      arm_height: oe(0.22, [0.2, 0.95], "how far above the handles the arms and the beam carrying their pivots are; about 0.78 clears the head")
    },
    build(i, e) {
      const t = i.seat_height, n = t + i.handle_height, o = i.pivot_width / 2, s = i.pivot_offset, r = i.arm_length, a = n + i.arm_height;
      e.part("frame").color(Q).box([0, 1, -0.32], [0.1, 2, 0.1]).box([0, 0.03, -0.1], [0.7, 0.06, 0.9]).box([0, (t - 0.09) / 2, 0.1], [0.08, t - 0.09, 0.08]).box([0, a + 0.03, s], [2 * o + 0.08, 0.07, 0.07]), s > -0.18 && e.box([0, a + 0.03, (s - 0.32) / 2], [0.07, 0.07, s + 0.32]), a > 1.93 && e.box([0, a / 2 + 0.03, -0.32], [0.1, a + 0.06, 0.1]), pn(e, [0, 1.7, -0.5], { from: { dof: "angle" }, factor: 4e-3 }), hi(e, { seatH: t, backAngle: 86, backLen: 0.7 }), e.anchor("seat_back", [0, t, 0.085], { normal: [0, 1, 0], doc: 'rear of the seat pad, for sitting right back against the backrest (pin "seat")' }), e.dof("angle", [0, 95], 0, "deg", "how far the arms have swung together: 0 = handles out to the sides, 90 = handles together in front");
      for (const [l, c] of [["l", 1], ["r", -1]]) {
        const h = [c * o, n, s], d = c * (o + r), u = s + 0.04;
        e.part("arm_" + l, { joint: { type: "hinge", origin: h, axis: [0, 1, 0], dof: "angle", factor: -c } }), e.color(Q).cyl([h[0], a + 0.05, s], [h[0], a - 0.02, s], 0.045, 24).color(ze).cyl([h[0], a + 0.05, s], [h[0], a + 0.06, s], 0.02, 14).color(Q), Ge(e, [[h[0], a, s], [d, a, u], [d, n + 0.13, u]], 0.045, 0.045, { up: [0, 1, 0], bend: 0.09, cap: null }), e.color(ze).cyl([d, n + 0.13, u], [d, n - 0.16, u], 0.016, 14), jt(e, [d, n - 0.1, u], [d, n + 0.1, u], 0.022), Vt(e, [d, n - 0.16, u], [0, -1, 0], 0.016, ve), e.anchor("grip_" + l, [d, n, u], { axis: [0, 1, 0], radius: 0.022, doc: "vertical handle" });
      }
      e.rider("angle", "grip_l", -0.022 / (r * se));
    }
  },
  smith_machine: {
    doc: "Smith machine: a barbell guided on vertical rails. Origin on the floor under the middle of the bar.",
    use: 'Pin "hand" to "<id>.grip" and keyframe "height"; or pin "bar_back" to "<id>.center" for squats. To fit any body in a squat: add "mounted_on": "bar_back" to the equipment entry (the bar then rides up and down its rails on the shoulders, "height" is taken from the body), pin "foot" with "orientation": "flat" and "anchor": true, "bar_back" to "<id>.bar_line" (keeps the shoulders in the plane of the rails) and "hand" to "<id>.grip".',
    params: { grip_width: oe(0.7, [0.15, 1.2], "distance between grips (down to 0.15 for close-grip presses and push-ups)"), plates: oe(1, [0, 4], "20 kg plates per side") },
    build(i, e) {
      e.part("frame").color(Q);
      for (const t of [-0.62, 0.62]) {
        e.box([t, 1.15, -0.35], [0.07, 2.3, 0.07]).box([t, 0.035, 0], [0.07, 0.07, 1.3]).box([t, 1.15, 0.35], [0.07, 2.3, 0.07]), e.color(ze).cyl([t, 0.07, 0], [t, 2.25, 0], 0.016, 16).color(Q).box([t, 2.27, 0], [0.07, 0.06, 0.77]);
        for (const n of [-0.6, 0.6]) e.color(ve).prism([t, 3e-3, n], Ve(0.08, 0.08, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 });
        e.color(ve).cyl([t, 0.07, 0], [t, 0.16, 0], 0.035, 16).color(Q);
        for (let n = 0.4; n < 2.1; n += 0.1) e.color(Zt).prism([t - Math.sign(t) * 0.036, n, 0.35], Ve(0.02, 0.045, 6e-3, 1), 0.012, { axis: "x", bevel: 2e-3, seg: 1 }).color(Q);
      }
      e.box([0, 2.27, -0.35], [1.3, 0.06, 0.07]).box([0, 2.27, 0.35], [1.3, 0.06, 0.07]), oi(e, [0, 2.27, 0.3845], [0, 0, 1], [1, 0, 0], 0.26, 0.04), e.anchor("bar_line", [0, 1.4, 0], { normal: [0, 0, 1], slide: !0, doc: 'vertical plane of the rails, which the bar and the shoulders under it keep to (pin "bar_back")' }), e.dof("height", [0.25, 2], 1.4, "m", 'height of the bar above the floor; set by the body when the piece has "mounted_on"'), e.part("bar", { joint: { type: "slide", axis: [0, 1, 0], dof: "height" } }).color(Le).cyl([-0.66, 0, 0], [0.66, 0, 0], 0.0145, 16), e.color("knurl").cyl([-0.5, 0, 0], [-0.1, 0, 0], 0.0148, 16).cyl([0.1, 0, 0], [0.5, 0, 0], 0.0148, 16), Vn(e, 0.69, 1, 0.025, 0.035), Vn(e, -0.69, -1, 0.025, 0.035);
      for (const t of [1, -1])
        e.color(Q).prism([t * 0.62, 0, 0], Ve(0.08, 0.1, 0.02, 3), 0.11, { axis: "y", bevel: 0.01, seg: 2 }), e.color(Zt).prism([t * 0.62, 0, 0.07], vt([[-0.02, -0.03], [0.02, -0.03], [0.02, 0], [0, 0.03], [-0.02, 0.03]], 4e-3, 1), 0.016, { axis: "x", bevel: 3e-3, seg: 1 }), e.color(Le).cyl([t * 0.66, 0, 0], [t * 0.69, 0, 0], 0.03, 16);
      Bt(e, 0.7, Math.round(i.plates)), Bt(e, -0.7, Math.round(i.plates)), ht(e, "grip", [0, 0, 0], i.grip_width / 2, [1, 0, 0], 0.0145, "grip on the bar"), e.anchor("center", [0, 0, 0], { axis: [1, 0, 0], radius: 0.0145, doc: "middle of the bar" }), e.rider("height", "center");
    }
  },
  exercise_bike: {
    doc: "Upright exercise bike. Origin on the floor under the saddle; the user faces +Z.",
    use: 'Pin "seat" to "<id>.seat", "ball" to "<id>.pedal", "hand" to "<id>.grip". Keyframe "crank" (360 per pedal turn) with ease "linear".',
    params: { seat_height: oe(0.95, [0.8, 1.1], "saddle height") },
    build(i, e) {
      const t = i.seat_height, n = 0.32, o = 0.22;
      e.part("frame").color(Q);
      for (const s of [-0.25, 0.95]) {
        Ge(e, [[-0.27, 0.035, s], [0.27, 0.035, s]], 0.08, 0.06, { up: [0, 1, 0], r: 0.015 });
        for (const r of [1, -1]) Gl(e, [r * 0.22, 0, s], 0.022, 0.012);
      }
      e.color(Q).sweep([[0, 0.06, -0.25], [0, n, o], [0, 0.06, 0.95]], Tn(0.06, 0.09, 0.025, 3), { up: [1, 0, 0], bend: 0.12 }), e.sweep([[0, n, o], [0, t - 0.2, 0.03]], Tn(0.06, 0.08, 0.025, 3), { up: [1, 0, 0] }), e.sweep([[0, n, o], [0, 0.98, 0.56]], Tn(0.06, 0.09, 0.025, 3), { up: [1, 0, 0], taper: [1, 0.8] }), e.color(ze).cyl([0, t - 0.24, 0.035], [0, t - 0.05, -0.02], 0.016, 14).color("red").lathe([0.03, t - 0.21, 0.03], [0.065, t - 0.21, 0.03], [[0, 0.01], [4e-3, 0.014], [0.03, 0.014], [0.035, 0]], 12, !0), e.color(nt).prism([0, 0, 0], vt([[0.12, 0.12], [0.98, 0.12], [1, 0.55], [0.7, 0.66], [0.4, 0.55], [0.18, 0.4]], [0.04, 0.06, 0.2, 0.25, 0.15, 0.08], 6), 0.14, { axis: "x", bevel: 0.035, seg: 3 });
      for (const s of [1, -1]) e.color(zn).disc([s * 0.0705, 0.38, 0.7], [s, 0, 0], 0.17, 32).color(nt).disc([s * 0.0712, 0.38, 0.7], [s, 0, 0], 0.15, 32);
      e.color(ze).cyl([0.071, 0.38, 0.7], [0.075, 0.38, 0.7], 0.03, 16).cyl([-0.071, 0.38, 0.7], [-0.075, 0.38, 0.7], 0.03, 16), oi(e, [0.0711, 0.5, 0.48], [1, 0, 0], [0, 0, 1], 0.14, 0.025), e.color(ve).cyl([-0.02, 0.04, 1], [0.02, 0.04, 1], 0.03, 14), e.color(yt).prism([0, t - 0.03, 0], vt([[-0.1, -0.12], [0.1, -0.12], [0.1, -0.02], [0.03, 0.13], [-0.03, 0.13], [-0.1, -0.02]], [0.05, 0.05, 0.06, 0.02, 0.02, 0.06], 5), 0.06, { axis: "y", bevel: [0.022, 8e-3], seg: 3 }), e.color(nt).prism([0, t - 0.065, -0.01], Ve(0.1, 0.14, 0.03, 3), 0.014, { axis: "y", bevel: 4e-3, seg: 1 }), e.color(nt).prism([0, 1.05, 0.6], Ve(0.06, 0.12, 0.02, 2), 0.06, { axis: "y", bevel: 0.01, seg: 1 }), e.push([0, 1.24, 0.66], [35, 0, 0]), e.color(nt).prism([0, 0, 0], Ve(0.3, 0.2, 0.04, 4), 0.05, { axis: "z", bevel: [0.01, 0.02], seg: 2 }), e.color(Bo).prism([0, 0.01, -0.026], Ve(0.2, 0.12, 0.012, 3), 6e-3, { axis: "z", bevel: 2e-3, seg: 1 }), e.color("screen").decal([0, 0.01, -0.0295], [0, 0, -1], [1, 0, 0], 0.18, 0.1), e.pop(), e.color(ze).sweep([[-0.24, 1.15, 0.62], [-0.12, 1.15, 0.62], [-0.06, 1.1, 0.62], [0.06, 1.1, 0.62], [0.12, 1.15, 0.62], [0.24, 1.15, 0.62]], 0.0135, { bend: 0.04, seg: 14 });
      for (const s of [1, -1])
        e.color(ve).lathe([s * 0.13, 1.15, 0.62], [s * 0.24, 1.15, 0.62], [[0, 0.0136], [4e-3, 0.014], [0.106, 0.014], [0.11, 0.0136]], 16), Vt(e, [s * 0.24, 1.15, 0.62], [s, 0, 0], 0.0135, ve);
      e.anchor("seat", [0, t, 0], { normal: [0, 1, 0], doc: "saddle" }), ht(e, "grip", [0, 1.15, 0.62], 0.2, [1, 0, 0], 0.014, "handlebar"), e.dof("crank", [-36e3, 36e3], 0, "deg", "crank rotation; 0 = left pedal forward and level, increasing = pedalling forward"), e.part("crank", { joint: { type: "hinge", origin: [0, n, o], axis: [1, 0, 0], dof: "crank", factor: 1 } }).color(ze).cyl([-0.09, n, o], [0.09, n, o], 0.02, 14);
      for (const s of [1, -1]) e.color(ze).sweep([[s * 0.09, n, o], [s * 0.09, n, o + s * 0.17]], Tn(0.014, 0.03, 6e-3, 2), { up: [1, 0, 0] }).cyl([s * 0.085, n, o], [s * 0.097, n, o], 0.025, 16).cyl([s * 0.09, n, o + s * 0.17], [s * 0.13, n, o + s * 0.17], 8e-3, 10);
      for (const [s, r, a] of [["l", 1, 0.17], ["r", -1, -0.17]]) {
        const l = [r * 0.145, n, o + a];
        e.part("pedal_" + s, { parent: "crank", joint: { type: "hinge", origin: l, axis: [1, 0, 0], dof: "crank", factor: -1 } }).color(nt).prism(l, Ve(0.1, 0.09, 0.015, 2), 0.025, { axis: "y", bevel: 6e-3, seg: 1 }), e.color(ve).prism([l[0], l[1] + 0.0127, l[2]], Ve(0.085, 0.075, 0.012, 2), 15e-4, { axis: "y", bevel: 0, seg: 1 }), e.color(ci).sweep([[l[0] - 0.045, l[1] + 0.012, l[2] - 0.01], [l[0] - 0.04, l[1] + 0.05, l[2] + 5e-3], [l[0] + 0.04, l[1] + 0.05, l[2] + 5e-3], [l[0] + 0.045, l[1] + 0.012, l[2] - 0.01]], Tn(4e-3, 0.025, 15e-4, 1), { up: [0, 0, 1], bend: 0.02 }), e.anchor("pedal_" + s, [l[0], l[1] + 0.013, l[2]], { normal: [0, 1, 0], doc: "pedal, stays level" });
      }
    }
  },
  rowing_machine: {
    doc: "Rowing ergometer. Origin on the floor under the seat at the catch (seat fully forward); the user faces +Z toward the flywheel.",
    use: 'Pin "seat" to "<id>.seat", "foot" (orientation "flat") to "<id>.foot", set "held_by": "hands". Keyframe "slide".',
    params: {},
    build(i, e) {
      e.part("frame").color(Q).box([0, 0.22, -0.35], [0.09, 0.05, 1.7]).box([0, 0.11, -1.15], [0.4, 0.22, 0.05]).box([0, 0.11, 0.55], [0.5, 0.22, 0.05]).tube([[0, 0.22, 0.5], [0, 0.5, 0.95]], 0.03).color(Q).lathe([-0.06, 0.42, 0.98], [0.06, 0.42, 0.98], [[0, 0.03], [0, 0.25], [0.01, 0.27], [0.11, 0.27], [0.12, 0.25], [0.12, 0.03]], 40);
      for (const [t, n] of [["l", 0.13], ["r", -0.13]])
        e.push([n, 0.3, 0.52], [-48, 0, 0]), e.color(ve).box([0, 0, 0], [0.12, 0.02, 0.3]), e.anchor("foot_" + t, [0, 0.011, 0], { normal: [0, 1, 0], doc: "foot plate" }), e.pop();
      e.anchor("pulley", [0, 0.62, 0.72], { doc: "where the chain leaves the flywheel housing" }), e.dof("slide", [0, 0.75], 0, "m", "how far back the seat has slid: 0 = catch (knees bent), about 0.65 = finish (legs straight)"), e.part("seat", { joint: { type: "slide", axis: [0, 0, -1], dof: "slide" } }).color(yt).box([0, 0.275, 0], [0.3, 0.05, 0.26]), e.anchor("seat", [0, 0.3, 0], { normal: [0, 1, 0], doc: "sliding seat" }), e.part("handle", { held: !0 }).color(Le).cyl([-0.24, 0.62, 0.55], [0.24, 0.62, 0.55], 0.015).cyl([0, 0.62, 0.55], [0, 0.62, 0.6], 8e-3), ht(e, "grip", [0, 0.62, 0.55], 0.14, [1, 0, 0], 0.015, "handle"), e.anchor("attach", [0, 0.62, 0.6], {}), e.part("cable", { cable: { from: "pulley", to: "attach", radius: 4e-3 } });
    }
  },
  treadmill: {
    doc: "Treadmill. Origin on the belt surface line: floor under the middle of the belt; the user faces +Z toward the console.",
    use: 'The belt top is at the "belt" anchor height. Pin feet with explicit positions or to "<id>.belt"; "hand" to "<id>.rail" for holding on.',
    params: {},
    build(i, e) {
      e.part("frame"), e.color("belt").prism([0, 0, 0], vt([[-0.8, 0.17 - 0.055], [0.99, 0.17 - 0.055], [0.99, 0.17], [-0.8, 0.17]], 0.027, 4), 0.54, { axis: "x", bevel: 4e-3, seg: 2 });
      for (const s of [-0.773, 0.963]) e.color(er).cyl([-0.272, 0.17 - 0.0275, s], [0.272, 0.17 - 0.0275, s], 0.024, 16);
      for (const s of [1, -1]) {
        const r = s * 0.34;
        e.color(nt).prism([r, 0, 0], vt([[-0.97, 0.03], [1, 0.03], [1, 0.168], [-0.9, 0.168], [-0.97, 0.12]], [0.03, 0.01, 0.01, 0.03, 0.04], 4), 0.13, { axis: "x", bevel: 0.014, seg: 2 }), e.color(er).prism([r + s * 3e-3, 0, 0], vt([[-0.92, 0.16], [0.98, 0.16], [0.98, 0.188], [-0.92, 0.188]], 0.012, 2), 0.136, { axis: "x", bevel: 6e-3, seg: 2 }), e.color(ve).prism([r - s * 5e-3, 0.1895, -0.02], Ve(0.075, 1.72, 0.03, 3), 4e-3, { axis: "y", bevel: 15e-4, seg: 1 });
        for (let a = 0; a < 7; a++) e.color(nt).decal([r - s * 5e-3, 0.1918, -0.8 + a * 0.26], [0, 1, 0], [1, 0, 0], 0.06, 4e-3);
        e.color(nt).prism([r + s * 2e-3, 0, 0], vt([[-0.985, 0.04], [-0.86, 0.04], [-0.86, 0.19], [-0.93, 0.19], [-0.985, 0.13]], [0.02, 5e-3, 5e-3, 0.04, 0.05], 4), 0.142, { axis: "x", bevel: 0.018, seg: 3 }), e.color(zn).decal([r + s * 0.0655, 0.1, -0.5], [s, 0, 0], [0, 0, 1], 0.5, 0.012), Gl(e, [s * 0.33, 0, -0.9], 0.028, 0.03), e.color(ve).cyl([s * 0.36, 0.035, 1.24], [s * 0.39, 0.035, 1.24], 0.035, 18).color(Le).cyl([s * 0.355, 0.035, 1.24], [s * 0.395, 0.035, 1.24], 0.012, 10);
      }
      e.color(nt).prism([0, 0, -0.93], Ve(0.56, 0.08, 0.02, 3, 0, 0.075), 0.07, { axis: "z", bevel: 0.012, seg: 2 });
      const n = vt([[0.95, 0.03], [1.34, 0.03], [1.34, 0.11], [1.22, 0.3], [1.04, 0.315], [0.955, 0.2]], [0.01, 0.025, 0.09, 0.07, 0.05, 0.02], 6);
      e.color(nt).prism([0, 0, 0], n, 0.86, { axis: "x", bevel: 0.04, seg: 4 }), e.color(zn).prism([0, 4e-3, 4e-3], vt([[1.03, 0.29], [1.2, 0.282], [1.215, 0.296], [1.045, 0.306]], 8e-3, 2), 0.62, { axis: "x", bevel: 6e-3, seg: 2 }), oi(e, [0, 0.207, 1.283], [0, 0.534, 0.845], [1, 0, 0], 0.16, 0.022), e.color(Bo).decal([0, 0.259, 0.9955], [0, 0.6, -0.8], [1, 0, 0], 0.5, 0.035);
      for (const s of [1, -1])
        e.color(zn).sweep([[s * 0.435, 0.06, 1.21], [s * 0.435, 0.6, 1.15], [s * 0.425, 1.22, 1.05]], Tn(0.07, 0.13, 0.032, 3), { bend: 0.4, up: [0, 0, 1], taper: [1, 0.78] }), e.color(nt).prism([s * 0.43, 0, 0], vt([[1.12, 0.03], [1.28, 0.03], [1.27, 0.12], [1.17, 0.14]], 0.02, 3), 0.08, { axis: "x", bevel: 0.015, seg: 2 });
      const o = (s) => [0, 1.1 + 0.16 * (s - 0.75), s];
      for (const s of [1, -1]) {
        const r = s * 0.38, a = (l) => {
          const c = o(l);
          return c[0] = r, c;
        };
        e.color(ze).pipe([a(1.075), a(0.44), [r, 1.035, 0.37], [r, 0.98, 0.345]], 0.019, 0.05, 18, !1), Vt(e, [r, 0.98, 0.345], [0, -1, -0.15], 0.019), jt(e, a(0.47), a(1), 0.022), e.color(zn).cyl([s * 0.4, 1.155, 1.06], [s * 0.37, 1.155, 1.06], 0.03, 16);
      }
      e.color(zn).pipe([[0.4, 1.16, 1.05], [0.3, 1.11, 0.97], [-0.3, 1.11, 0.97], [-0.4, 1.16, 1.05]], 0.017, 0.1, 14, !1);
      for (const s of [1, -1]) e.color(ze).cyl(x.add([s * 0.2, 1.11, 0.97], [0, 0, 0]), [s * 0.29, 1.11, 0.97], 0.0195, 18);
      e.push([0, 1.31, 1.075], [30, 0, 0]), e.color(nt).prism([0, 0, 0.01], Ve(0.86, 0.38, 0.07, 6), 0.09, { axis: "z", bevel: [0.02, 0.035], seg: 3 }), e.color(zn).prism([0, 0, 5e-3], Ve(0.875, 0.395, 0.075, 6), 0.03, { axis: "z", bevel: 0.01, seg: 2 }), e.color(Bo).prism([0, 0.015, -0.038], Ve(0.6, 0.33, 0.025, 4), 0.012, { axis: "z", bevel: 4e-3, seg: 2 }), e.color("screen").decal([0, 0.015, -0.0445], [0, 0, -1], [1, 0, 0], 0.55, 0.3);
      for (const s of [1, -1]) {
        for (let r = 0; r < 4; r++) e.color(r === 0 ? tn : zn).prism([s * 0.36, -0.1 + r * 0.06, -0.037], Ve(0.05, 0.035, 0.01, 2), 0.01, { axis: "z", bevel: 3e-3, seg: 1 });
        e.color(Bo).prism([s * 0.36, 0.13, -0.036], Ve(0.07, 0.05, 0.012, 2), 8e-3, { axis: "z", bevel: 2e-3, seg: 1 });
      }
      e.color(nt).prism([0, -0.19, -0.03], Ve(0.5, 0.05, 0.02, 3), 0.07, { axis: "z", bevel: 0.015, seg: 2 }), e.color(nt).prism([0, -0.01, 0.07], Ve(0.62, 0.27, 0.06, 5), 0.06, { axis: "z", bevel: [0.025, 0.01], seg: 3 });
      for (let s = 0; s < 5; s++) e.color(Wn).decal([0, -0.07 + s * 0.03, 0.1005], [0, 0, 1], [1, 0, 0], 0.3, 8e-3);
      e.color("red").lathe([0, -0.205, -0.07], [0, -0.205, -0.1], [[0, 0.012], [4e-3, 0.02], [0.016, 0.02], [0.02, 0.015], [0.022, 0]], 18, !0), e.pop(), e.anchor("belt", [0, 0.17, 0], { normal: [0, 1, 0], doc: "centre of the belt surface" }), e.anchor("belt_l", [0.1, 0.17, 0], { normal: [0, 1, 0] }), e.anchor("belt_r", [-0.1, 0.17, 0], { normal: [0, 1, 0] }), e.anchor("rail_l", [0.38, 1.1, 0.75], { axis: [0, 0.16, 1], radius: 0.022, doc: "left handrail" }), e.anchor("rail_r", [-0.38, 1.1, 0.75], { axis: [0, 0.16, 1], radius: 0.022, doc: "right handrail" });
    }
  }
};
function ql(i, e, t = {}) {
  const o = [0, 0.5900000000000001, 0.4], s = t.back_offset ?? 0, r = t.lever_length ?? 0.4, a = t.seat_length ?? 0.42, l = t.thigh_pad ?? 0.17;
  i.part("frame").color(Q);
  for (const d of [-0.3, 0.3]) Ge(i, [[d, 0.035, -0.5], [d, 0.035, 0.52]], 0.08, 0.07, { up: [0, 1, 0], r: 0.012 });
  for (const d of [-0.45, 0.45]) {
    Ge(i, [[-0.34, 0.035, d], [0.34, 0.035, d]], 0.08, 0.07, { up: [0, 1, 0], cap: "both", r: 0.012 });
    for (const u of [1, -1]) i.color(ve).prism([u * 0.3, 3e-3, d], Ve(0.08, 0.08, 0.02, 2), 6e-3, { axis: "y", bevel: 2e-3, seg: 1 }).color(Q);
  }
  if (Ge(i, [[0, 0.07, 0.05], [0, 0.56 - 0.09, 0.05]], 0.1, 0.1, { up: [0, 0, 1], cap: null, r: 0.014 }), Ge(i, [[0.34, 0.07, 0.36], [0.34, 0.56 + 0.1, 0.36]], 0.08, 0.08, { up: [0, 0, 1], cap: "end", r: 0.012 }), i.prism([0.34, 0.56 + 0.03, 0.4], Ve(0.08, 0.16, 0.03, 3), 0.14, { axis: "x", bevel: 0.012, seg: 2 }), i.color(Zt).disc([0.411, 0.56 + 0.03, 0.4], [1, 0, 0], 0.012, 14).color(Q), pn(i, [0.42, 1.2, -0.25], { from: { dof: "angle" }, factor: 35e-4 }), hi(i, { seatH: 0.56, backAngle: 72, seatLen: a + s, backLen: 0.7, width: 0.44, hingeZ: -s }), i.color(Q), Ge(i, [[0, 0.56 - 0.12, 0.05], [0, 0.56 - 0.12, -s - 0.1], [0, 0.56 + 0.25, -s - 0.2]], 0.06, 0.05, { up: [1, 0, 0], bend: 0.06, cap: null }), s > 0.02 && i.color(Q).box([0, 0.56 - 0.09, 0.05 - s / 2], [0.08, 0.06, s + 0.1]), t.handles >= 0.5) for (const [d, u] of [["l", 1], ["r", -1]]) {
    const m = u * 0.275, _ = [0, 0.643, 0.766], g = [m, 0.56 + 0.1, 0.14 - s], p = x.sub(g, x.scale(_, 0.09)), f = x.add(g, x.scale(_, 0.09));
    i.color(Q), Ge(i, [[u * 0.05, 0.56 - 0.08, p[2]], [m, 0.56 - 0.08, p[2]], p], 0.035, 0.035, { up: [0, 0, 1], bend: 0.04, cap: null }), i.color(ze).cyl(p, f, 0.015, 14), jt(i, x.sub(g, x.scale(_, 0.065)), x.add(g, x.scale(_, 0.065)), 0.02), Vt(i, f, _, 0.015, ve), i.anchor("grip_" + d, g, { axis: _, radius: 0.02, doc: "side handle next to the seat" });
  }
  if (i.anchor("seat_back", [0, 0.56, 0.035 - s], { normal: [0, 1, 0], doc: 'rear of the seat pad, for sitting right back against the backrest (pin "seat")' }), e) {
    i.color(Q), Ge(i, [[0.34, 0.56 + 0.1, 0.36], [0.34, 0.56 + l, 0.3], [0.255, 0.56 + l, 0.3]], 0.045, 0.045, { up: [0, 0, 1], bend: 0.04, cap: null }), i.color(ze).cyl([-0.25, 0.56 + l, 0.3], [0.255, 0.56 + l, 0.3], 0.013, 12);
    for (const d of [1, -1]) i.color(yt).lathe([d * 0.012, 0.56 + l, 0.3], [d * 0.235, 0.56 + l, 0.3], [[0, 0], [0, 0.044], [5e-3, 0.05], [0.218, 0.05], [0.223, 0.044], [0.223, 0]], 22, !0);
    i.color(nt).lathe([-0.232, 0.56 + l, 0.3], [-0.246, 0.56 + l, 0.3], [[0, 0.03], [0.01, 0.03], [0.014, 0.018], [0.014, 0]], 14, !0);
  }
  i.dof("angle", [0, e ? 110 : 95], 0, "deg", e ? "how far the lever has been curled down: 0 = legs straight out in front, 90 = shins vertical" : "how far the lever has been raised: 0 = shins hanging vertical (knee 90), 90 = legs straight out"), i.part("lever", { joint: { type: "hinge", origin: o, axis: [1, 0, 0], dof: "angle", factor: e ? 1 : -1 } }), i.push(o, [e ? -90 : 0, 0, 0]), i.color(Q).cyl([0.29, 0, 0], [0.335, 0, 0], 0.075, 28).color(ze).cyl([0.335, 0, 0], [0.345, 0, 0], 0.02, 14), i.color(Wn);
  for (let d = 0; d < 8; d++) {
    const u = d / 8 * Math.PI * 1.4 - 0.2;
    i.disc([0.3355, Math.cos(u) * 0.055, Math.sin(u) * 0.055], [1, 0, 0], 6e-3, 8);
  }
  i.color(Q), Ge(i, [[0.3, 0, 0], [0.3, -r, 0]], 0.045, 0.06, { up: [0, 0, 1], cap: "end", r: 0.012 });
  const c = e ? -0.085 : 0.085;
  i.color(Q), Ge(i, [[0.3, -r, 0], [0.3, -r, c]], 0.035, 0.035, { up: [0, 1, 0], cap: null }), i.color(ze).cyl([-0.25, -r, c], [0.3, -r, c], 0.013, 12);
  for (const [d, u] of [[-0.24, 0.02], [0.03, 0.29]]) i.color(yt).lathe([d, -r, c], [u, -r, c], [[0, 0], [0, 0.044], [5e-3, 0.05], [u - d - 5e-3, 0.05], [u - d, 0.044], [u - d, 0]], 22, !0);
  i.color(nt).lathe([-0.238, -r, c], [-0.252, -r, c], [[0, 0.03], [0.01, 0.03], [0.014, 0.018], [0.014, 0]], 14, !0);
  const h = e ? 0.05 : -0.05;
  i.anchor("pad_l", [0.1, -r, c + h], { doc: e ? "back of the left ankle" : "front of the left ankle" }), i.anchor("pad_r", [-0.1, -r, c + h], { doc: e ? "back of the right ankle" : "front of the right ankle" });
  for (const [d, u] of [["l", 0.1], ["r", -0.1]]) i.anchor("roller_" + d, [u, -r, 0], { normal: [0, 0, 1], slide: !0, doc: e ? "line of the lower leg in front of the roller pad; the pad may roll along the back of the leg" : "line of the lower leg behind the shin pad; the pad may roll along the shin" });
  i.rider("angle", "roller_l"), i.pop();
}
function $l(i, e, t) {
  const n = e.seat_height, o = x.norm(t), s = n + e.handle_height, r = e.handle_reach, a = e.grip_width / 2, l = [1, 0, 0], c = e.lever >= 0.5, h = o[1] > o[2];
  if (i.part("frame").color(Q).box([0, 1, -0.34], [0.1, 2, 0.1]).box([0, 0.03, -0.05], [0.8, 0.06, 1]).box([0, (n - 0.09) / 2, 0.12], [0.08, n - 0.09, 0.08]), pn(i, [0, 1.7, -0.52], { from: { dof: "press" }, factor: 0.6 }), hi(i, { seatH: n, backAngle: 84, backLen: 0.72 }), i.anchor("seat_back", [0, n, 0.085], { normal: [0, 1, 0], doc: 'rear of the seat pad, for sitting right back against the backrest (pin "seat")' }), i.dof("press", [0, c ? 0.75 : 0.5], 0, "m", "how far the handles have been pushed from the start position" + (c ? ", measured along their arc" : "")), c) {
    const u = h ? [0, s + 0.29, -0.455] : [0, s + 0.83, r + 0.15], m = Math.hypot(s - u[1], r - u[2]), _ = a + 0.13;
    if (i.color(Q), h) i.box([0, u[1], -0.425], [0.2, 0.1, 0.11]);
    else {
      const g = Math.max(1.96, u[1] + 0.1);
      g > 1.96 && i.box([0, g / 2 + 0.02, -0.34], [0.1, g + 0.04, 0.1]), i.box([0, g, (u[2] - 0.34) / 2], [0.08, 0.08, u[2] + 0.34 + 0.08]).box([0, (g + u[1]) / 2, u[2]], [0.07, g - u[1] + 0.07, 0.07]).cyl([-0.08, u[1], u[2]], [0.08, u[1], u[2]], 0.04);
    }
    i.part("arms", { joint: { type: "hinge", origin: u, axis: [1, 0, 0], dof: "press", factor: -1 / (m * se) } }), i.color(Le).cyl([-_ - 0.02, u[1], u[2]], [_ + 0.02, u[1], u[2]], 0.018);
    for (const g of [1, -1]) {
      const p = [g * _, s, r];
      i.color(Q), Ge(i, [[g * _, u[1], u[2]], p], 0.05, 0.035, { up: [1, 0, 0], cap: null }), i.cyl([g * _, u[1], u[2]], [g * (_ - 0.05), u[1], u[2]], 0.045, 24), i.color(ze).cyl(p, [g * (a - 0.09), s, r], 0.016, 14), jt(i, [g * (a - 0.075), s, r], [g * (a + 0.075), s, r], 0.018);
    }
    ht(i, "grip", [0, s, r], a, l, 0.018, "handle"), i.rider("press", "grip_l", 0, o);
    return;
  }
  i.part("arms", { joint: { type: "slide", axis: o, dof: "press" } });
  const d = x.scale(o, -0.5);
  for (const u of [1, -1]) {
    const m = [u * a, s, r], _ = [u * (a + 0.09), s, r];
    i.color(Q), Ge(i, [x.add(_, d), _], 0.045, 0.045, { up: [1, 0, 0], cap: "end" }), i.color(ze).cyl(x.add(m, x.scale(l, -0.075)), _, 0.013, 12), jt(i, x.add(m, x.scale(l, -0.07)), x.add(m, x.scale(l, 0.11 * u > 0 ? 0.09 : 0.07)), 0.018);
  }
  i.color(Q), Ge(i, [x.add([a + 0.09, s, r], d), x.add([-a - 0.09, s, r], d)], 0.05, 0.05, { up: [0, 1, 0], cap: "both" }), i.color(nt).prism(x.add([0, s, r], d), Ve(0.18, 0.14, 0.03, 3), 0.1, { axis: "z", bevel: 0.02, seg: 2 }), ht(i, "grip", [0, s, r], a, l, 0.018, "handle"), i.rider("press", "grip_l");
}
function rg(i, e, t, n, o = "yz", s = 28) {
  const r = [];
  for (let a = 0; a <= s; a++) {
    const l = a / s * 2 * Math.PI;
    r.push(o === "yz" ? [e[0], e[1] + t * Math.cos(l), e[2] + t * Math.sin(l)] : [e[0] + t * Math.cos(l), e[1] + t * Math.sin(l), e[2]]);
  }
  for (let a = 0; a < s; a++) i.cyl(r[a], r[a + 1], n, 10, n, !1);
  return i;
}
function nr(i, e, t, n, o = [0, 0, 1]) {
  const s = x.norm(o), r = x.add(n, x.scale(s, 0.11));
  i.color(ve).cyl(x.add(n, [-0.065, 0, 0]), x.add(n, [0.065, 0, 0]), 0.017).color(Le).tube([x.add(n, [-0.07, 0, 0]), r, x.add(n, [0.07, 0, 0])], 6e-3), i.anchor(e, n, { axis: [1, 0, 0], radius: 0.017, palm: x.scale(s, -1), doc: "stirrup handle" }), i.anchor("attach_" + t, r, {});
}
function jl(i, e, t) {
  const n = e.angle, o = [0, 0.16, 0], s = [0, Math.sin(n * se), Math.cos(n * se)], r = [0, Math.cos(n * se), -Math.sin(n * se)], a = e.pad_distance, l = x.add(x.add(o, x.scale(s, a)), x.scale(r, -0.11));
  i.part("frame").color(Q).box([0, 0.03, 0.45], [0.08, 0.06, 1.5]).box([0, 0.03, -0.1], [0.62, 0.06, 0.08]).box([0, 0.03, 1.1], [0.62, 0.06, 0.08]).cyl([0, 0.06, 0.02], o, 0.025).cyl([0, 0.06, Math.max(0.15, l[2] - 0.05)], x.add(l, x.scale(r, -0.05)), 0.03), i.push(o, [90 - n, 0, 0]), i.color(ve).box([0, -0.012, 0.03], [0.4, 0.024, 0.3]), i.anchor("foot_l", [0.1, 0, 0.05], { normal: [0, 1, 0], doc: 'foot plate, left sole (pin "foot" with "orientation": "flat")' }), i.anchor("foot_r", [-0.1, 0, 0.05], { normal: [0, 1, 0], doc: "foot plate, right sole" }), i.anchor("side_foot_a", [0.08, 0, -0.03], { normal: [0, 1, 0], doc: "foot plate, one foot when lying on one side (side bend, side hyperextension); the other foot on side_foot_b" }), i.anchor("side_foot_b", [-0.08, 0, -0.03], { normal: [0, 1, 0], doc: "foot plate, the other foot when lying on one side, staggered beside side_foot_a" }), i.color(Q).cyl([0, 0, -0.03], [0, 0.17, -0.12], 0.02).color(yt).cyl([-0.2, 0.17, -0.13], [0.2, 0.17, -0.13], 0.05, 20);
  for (const [c, h] of [["l", 0.09], ["r", -0.09]]) i.anchor("roller_" + c, [h, 0.17, -0.07], { normal: [0, 0, 1], doc: 'back of the lower leg just above the heel, under the ankle roller (pin "calf" or "ankle")' });
  i.color(Q).box([0, a, 0.15], [0.3, 0.3, 0.03]).color(yt).box([0, a, 0.11], [0.44, e.pad_length, 0.08]), i.anchor("pad", [0, a, 0.07], { normal: [0, 0, -1], slide: !0, doc: t });
  for (const [c, h] of [["l", 0.1], ["r", -0.1]]) i.anchor("knee_" + c, [h, a, 0], { doc: 'knee joint level with the middle of the pad (pin "knee" on a glute-ham raise)' });
  i.anchor("hips", [0, a + e.pad_length / 2 + 0.06, -0.02], { doc: 'where the centre of the pelvis sits just past the top of the pad (pin "pelvis" on a back extension)' });
  for (const [c, h] of [["l", 1], ["r", -1]])
    i.color(Q).cyl([h * 0.22, a - 0.15, 0.13], [h * 0.3, a - 0.15, 0.13], 0.02).color(ve).cyl([h * 0.3, a - 0.25, 0.13], [h * 0.3, a - 0.05, 0.13], 0.02), i.anchor("grip_" + c, [h * 0.3, a - 0.15, 0.13], { axis: [0, 1, 0], radius: 0.02, doc: "side handle by the pad (getting on and off)" });
  i.pop();
}
Object.assign(Bi, {
  trap_bar: {
    doc: "Trap (hex) bar. Origin between the two handles; the user stands inside the hexagon facing +Z, the handles run along Z at the sides.",
    use: '"held_by": "hands". "grip": "grip" (low handles) or "high" (raised handles). The palms face the body; author forearm pronation about 0 so the hands are neutral.',
    params: { plates: oe(1, [0, 4], "20 kg plates per side") },
    build(i, e) {
      e.part("bar", { held: !0 }).color(Le);
      const t = [[0.3, 0, -0.32], [0.48, 0, 0], [0.3, 0, 0.32], [-0.3, 0, 0.32], [-0.48, 0, 0], [-0.3, 0, -0.32], [0.3, 0, -0.32]];
      e.ghost(() => {
        e.color(Le).tube(t, 0.016).cyl([0.48, 0, 0], [0.98, 0, 0], 0.025).cyl([-0.48, 0, 0], [-0.98, 0, 0], 0.025);
        for (const n of [1, -1]) e.color(Le).cyl([n * 0.28, 0, -0.3], [n * 0.28, 0, -0.12], 0.016).cyl([n * 0.28, 0, 0.12], [n * 0.28, 0, 0.3], 0.016).color("knurl").cyl([n * 0.28, 0, -0.12], [n * 0.28, 0, 0.12], 0.0165).color(Le).tube([[n * 0.24, 0, -0.3], [n * 0.24, 0.1, -0.2], [n * 0.24, 0.1, 0.2], [n * 0.24, 0, 0.3]], 0.0155);
        $n(e, 0.53, Math.round(i.plates)), $n(e, -0.53, Math.round(i.plates));
      }), e.vis(), e.color(Q).sweep(t.slice(0, 6).concat([t[0]]), 0.016, { bend: 0.05, seg: 14, caps: !1 }), e.cyl([0.46, 0, 0], [0.5, 0, 0], 0.03, 16).cyl([-0.46, 0, 0], [-0.5, 0, 0], 0.03, 16), Vn(e, 0.53, 0.98, 0.025, 0.03), Vn(e, -0.53, -0.98, 0.025, 0.03);
      for (const n of [1, -1])
        e.color(ze).cyl([n * 0.28, 0, -0.3], [n * 0.28, 0, -0.12], 0.016).cyl([n * 0.28, 0, 0.12], [n * 0.28, 0, 0.3], 0.016).color("knurl").cyl([n * 0.28, 0, -0.12], [n * 0.28, 0, 0.12], 0.0165), e.color(ze).sweep([[n * 0.24, 0, -0.3], [n * 0.24, 0.1, -0.2], [n * 0.24, 0.1, 0.2], [n * 0.24, 0, 0.3]], 0.0155, { bend: 0.05, seg: 14 }), e.color("knurl").cyl([n * 0.24, 0.1, -0.11], [n * 0.24, 0.1, 0.11], 0.0155);
      Bt(e, 0.53, Math.round(i.plates)), Bt(e, -0.53, Math.round(i.plates)), e.anchor("grip_l", [0.28, 0, 0], { axis: [0, 0, 1], radius: 0.0165, palm: [1, 0, 0], doc: "left low handle" }), e.anchor("grip_r", [-0.28, 0, 0], { axis: [0, 0, 1], radius: 0.0165, palm: [-1, 0, 0], doc: "right low handle" }), e.anchor("high_l", [0.24, 0.1, 0], { axis: [0, 0, 1], radius: 0.0155, palm: [1, 0, 0], doc: "left raised handle" }), e.anchor("high_r", [-0.24, 0.1, 0], { axis: [0, 0, 1], radius: 0.0155, palm: [-1, 0, 0], doc: "right raised handle" }), e.grip("grip", 2, "low handles, palms facing in").grip("high", 2, "raised handles, 10 cm higher (shorter pull)");
    }
  },
  weight_plate: {
    doc: "Weight plate standing upright, its face toward the user (+Z). Origin at its centre.",
    use: `"held_by": "hands" with "grip": "rim" (hands at 3 and 9 o'clock: front raise, plate press, steering wheel, halo) or "handles" (the cut-out handles); "held_by": "hand_l" / "hand_r" with "grip": "pinch". To hold it flat against the chest (weighted sit-up, weighted side bend, weighted plank) use "mounted_on": { "effector": "chest", "offset": [0, -0.01, 0.025], "rotation": [0, 0, 0] } instead: the mount follows the chest, so no rotation keeps the plate face-on to the breastbone ([90, 0, 0] turns it into a shelf through the trunk). A weight fixed to the body is measured against it like a held one.`,
    params: { kg: oe(20, [2.5, 25], "weight; sets the diameter") },
    build(i, e) {
      const t = 0.11 + 58e-4 * i.kg, n = 0.025 + 12e-4 * i.kg, o = t - 0.05;
      e.part("plate", { held: !0 }).ghost(() => {
        const s = [];
        for (let r = 0.05; r < t - 0.015; r += 0.02) s.push(r);
        e.color(ve).lathe([0, 0, -n / 2], [0, 0, n / 2], [[0, 0.03], ...s.map((r) => [0, r]), [0, t - 8e-3], [6e-3, t], [n - 6e-3, t], [n, t - 8e-3], ...s.reverse().map((r) => [n, r]), [n, 0.03]], 40).color(Le).lathe([0, 0, -n / 2 - 1e-3], [0, 0, n / 2 + 1e-3], [[0, 0.0255], [0, 0.04], [n + 2e-3, 0.04], [n + 2e-3, 0.0255]], 24).color(Zt).lathe([0, 0, n / 2], [0, 0, n / 2 + 8e-4], [[0, t - 0.03], [0, t - 0.022]], 40);
        for (const r of [1, -1]) e.color(Le).cyl([r * o, -0.045, 0], [r * o, 0.045, 0], 0.014);
      }).vis(), e.color(ve).lathe([0, 0, -n / 2], [0, 0, n / 2], [[0, 0.03], [0, t - 8e-3], [6e-3, t], [n - 6e-3, t], [n, t - 8e-3], [n, 0.03]], 40).color(Le).lathe([0, 0, -n / 2 - 1e-3], [0, 0, n / 2 + 1e-3], [[0, 0.0255], [0, 0.04], [n + 2e-3, 0.04], [n + 2e-3, 0.0255]], 24).color(Zt).lathe([0, 0, n / 2], [0, 0, n / 2 + 8e-4], [[0, t - 0.03], [0, t - 0.022]], 40).lathe([0, 0, -n / 2], [0, 0, -n / 2 - 8e-4], [[0, t - 0.022], [0, t - 0.03]], 40), e.color(ze).lathe([0, 0, -n / 2 - 15e-4], [0, 0, n / 2 + 15e-4], [[0, 0.0255], [0, 0.05], [n + 3e-3, 0.05], [n + 3e-3, 0.0255]], 24);
      for (const s of [1, -1]) {
        e.color(Le).cyl([s * o, -0.045, 0], [s * o, 0.045, 0], 0.014);
        for (const r of [1, -1])
          e.color(Wn).prism([s * o, 0, r * (n / 2 + 4e-4)], Ve(0.042, 0.12, 0.02, 4), 6e-4, { axis: "z", bevel: 0, seg: 1 }), e.color(Le).decal([s * o, 0, r * (n / 2 + 9e-4)], [0, 0, r], [0, 1, 0], 0.09, 0.02), e.color(tn).decal([0, -(t * 0.62), r * (n / 2 + 6e-4)], [0, 0, r], [r, 0, 0], t * 0.36, 0.016);
      }
      e.anchor("rim_l", [t, 0, 0], { axis: [0, 1, 0], radius: 4e-3, palm: [1, 0, 0], doc: "left hand round the rim at 9 o'clock" }), e.anchor("rim_r", [-t, 0, 0], { axis: [0, 1, 0], radius: 4e-3, palm: [-1, 0, 0], doc: "right hand round the rim at 3 o'clock" }), e.anchor("handles_l", [o, 0, 0], { axis: [0, 1, 0], radius: 0.014, palm: [1, 0, 0], doc: "left cut-out handle" }), e.anchor("handles_r", [-o, 0, 0], { axis: [0, 1, 0], radius: 0.014, palm: [-1, 0, 0], doc: "right cut-out handle" }), e.anchor("pinch", [0, t, 0], { axis: [1, 0, 0], radius: n / 2, palm: [0, 0, 1], doc: "one hand pinching the top of the plate" }), e.anchor("face", [0, 0, n / 2], { normal: [0, 0, 1], doc: "centre of the front face" }), e.grip("rim", 2, "both hands on the rim at 3 and 9 o'clock").grip("handles", 2, "both hands in the cut-out handles").grip("pinch", 1, "one hand pinching the top edge");
    }
  },
  sandbag: {
    doc: "Sandbag, a canvas cylinder lying along X with two handles on top and one at each end. Origin at its centre.",
    use: '"held_by": "hands" with "grip": "handles" (top handles: clean, row, deadlift), "ends" (end handles: rotational work) or "hug" (arms round it, palms under it: bear-hug squat, carry). On the shoulder: "mounted_on": { "effector": "shoulder_l", "offset": [0, 0.12, 0] }.',
    params: { kg: oe(25, [10, 70], "weight; sets the size") },
    build(i, e) {
      const t = 0.1 + 12e-4 * i.kg, n = 0.42 + 3e-3 * i.kg;
      e.part("bag", { held: !0 }).color("canvas").cyl([-n / 2, 0, 0], [n / 2, 0, 0], t, 24).sphere([n / 2, 0, 0], t, 20, [0.25, 1, 1]).sphere([-n / 2, 0, 0], t, 20, [0.25, 1, 1]), e.color("belt");
      for (const o of [1, -1])
        e.tube([[o * 0.18, t - 0.01, -0.04], [o * 0.18, t + 0.035, -0.02], [o * 0.07, t + 0.035, -0.02], [o * 0.07, t - 0.01, -0.04]], 0.012), e.tube([[o * (n / 2 + 0.01), 0.05, -0.05], [o * (n / 2 + 0.05), 0.05, 0], [o * (n / 2 + 0.01), 0.05, 0.05]], 0.012);
      e.anchor("handles_l", [0.125, t + 0.035, -0.02], { axis: [1, 0, 0], radius: 0.012, palm: [0, 1, 0], doc: "left top handle" }), e.anchor("handles_r", [-0.125, t + 0.035, -0.02], { axis: [1, 0, 0], radius: 0.012, palm: [0, 1, 0], doc: "right top handle" }), e.anchor("ends_l", [n / 2 + 0.05, 0.05, 0], { axis: [0, 0, 1], radius: 0.012, palm: [1, 0, 0], doc: "left end handle" }), e.anchor("ends_r", [-n / 2 - 0.05, 0.05, 0], { axis: [0, 0, 1], radius: 0.012, palm: [-1, 0, 0], doc: "right end handle" }), e.anchor("hug_l", [0.12, -t * 0.85, 0], { palm: [0, -1, 0], normal: [0, -1, 0], up: [0, 1, 0], doc: "left palm under the bag (bear hug)" }), e.anchor("hug_r", [-0.12, -t * 0.85, 0], { palm: [0, -1, 0], normal: [0, -1, 0], up: [0, 1, 0], doc: "right palm under the bag" }), e.grip("handles", 2, "the two top handles").grip("ends", 2, "the end handles").grip("hug", 2, "arms round the bag, palms under it");
    }
  },
  ab_wheel: {
    doc: "Ab wheel: a wheel on an axle along X with a handle on each side. Origin at the axle centre; the wheel touches the floor 0.09 below it.",
    use: '"held_by": "hands". Keep the hands 0.09 above the floor so the wheel rolls on it (the "floor" anchor shows the contact point).',
    params: {},
    build(i, e) {
      e.part("wheel", { held: !0 }).color(ve).lathe([-0.04, 0, 0], [0.04, 0, 0], [[0, 0.03], [0, 0.08], [0.01, 0.09], [0.07, 0.09], [0.08, 0.08], [0.08, 0.03]], 32, !0).color(Zt).cyl([-0.041, 0, 0], [0.041, 0, 0], 0.035, 20).color(Le).cyl([-0.2, 0, 0], [0.2, 0, 0], 0.011).color(ve).cyl([0.1, 0, 0], [0.19, 0, 0], 0.018).cyl([-0.1, 0, 0], [-0.19, 0, 0], 0.018), ht(e, "grip", [0, 0, 0], 0.145, [1, 0, 0], 0.018, "handle", [0, 1, 0]), e.anchor("floor", [0, -0.09, 0], { normal: [0, -1, 0], doc: "where the wheel touches the floor" });
    }
  },
  towel: {
    doc: 'Towel. With "hang_height" 0 it is rolled up and held between the hands along X (origin at its middle); with "hang_height" above 0 it hangs doubled over a bar at that height (origin on the floor under the bar).',
    use: 'Held: "held_by": "hands" (towel rows, isometric pulls, stretches). Hanging (towel pull-up, towel hang): pin "hand" to "<id>.hang" with "anchor": true and put the towel under the bar of a "pull_up_bar" or "squat_rack" (same "hang_height").',
    params: { width: oe(0.5, [0.2, 0.8], "distance between the hands (held) or between the two hanging ends"), hang_height: oe(0, [0, 2.7], "0 = held in the hands; otherwise the height of the bar it hangs over") },
    build(i, e) {
      const t = i.width / 2;
      if (i.hang_height > 0.05) {
        const n = i.hang_height;
        e.part("towel").color("canvas");
        for (const [o, s] of [["l", t], ["r", -t]])
          e.box([s, n - 0.3, 0], [0.09, 0.62, 0.025]), e.anchor("hang_" + o, [s, n - 0.4, 0], { axis: [0, 1, 0], radius: 0.035, doc: "hanging end of the towel" });
        e.box([0, n + 0.02, 0], [2 * t + 0.09, 0.04, 0.05]);
        return;
      }
      e.part("towel", { held: !0 }).color("canvas").cyl([-0.42, 0, 0], [0.42, 0, 0], 0.028, 14), ht(e, "grip", [0, 0, 0], t, [1, 0, 0], 0.028, "rolled towel");
    }
  },
  resistance_band: {
    doc: 'Resistance band fixed at one end ("anchor": under the feet when "anchor_height" is 0, otherwise a door or post anchor at that height, "anchor_distance" in front of the origin) and held at the other. The band is drawn straight from the anchor to what the hands hold.',
    use: 'Set "attachment": "handles" with "held_by": "hands" (a handle in each hand, each follows its own hand: rows, presses, curls, lateral raises, face pulls), "handle" with "held_by": "hand_l" / "hand_r" (single-arm work), "bar" with "held_by": "hands" (band bar: squats, deadlifts, presses), or "between_hands" with "held_by": "hands" (nothing fixed, the band stretched between the fists: pull-aparts, overhead band stretches, band dislocates; the anchor parameters are ignored). Standing on the band: "anchor_height" 0, "anchor_distance" 0 and pin the feet where they stand. Tension is not simulated: author the movement as with free weights.',
    params: {
      anchor_height: oe(0, [0, 2.2], "0 = under the feet; otherwise the height of the door or post anchor"),
      anchor_distance: oe(0, [-2, 2], "how far in front (+) or behind (-) of the origin the anchor is"),
      width: oe(0.3, [0, 0.8], "distance between the two ends at the anchor (under the feet: about the stance width)"),
      attachment: { default: "handles", options: ["handles", "handle", "bar", "between_hands"], doc: "a handle per hand, a single handle, a straight bar, or the band held between the two hands with nothing fixed (pull-aparts, overhead band stretches, band dislocates)" }
    },
    build(i, e) {
      const t = i.anchor_height, n = i.anchor_distance, o = i.width / 2;
      if (i.attachment === "between_hands") {
        for (const [s, r] of [["l", 1], ["r", -1]]) {
          const a = [r * 0.22, 1.3, 0.4];
          e.part("end_" + s, { held: s }).color("band").cyl(x.add(a, [-0.05, 0, 0]), x.add(a, [0.05, 0, 0]), 0.018), e.anchor("grip_" + s, a, { axis: [1, 0, 0], radius: 0.018, doc: "the band wrapped round the " + (s === "l" ? "left" : "right") + " fist" }), e.anchor("end_" + s, x.add(a, [-r * 0.05, 0, 0]), { doc: "where the band leaves the fist toward the other hand" });
        }
        e.part("band", { cable: { from: "end_l", to: "end_r", radius: 0.01, mat: "band" } }), e.grip("grip", 2, "an end of the band in each fist, each following its own hand");
        return;
      }
      if (e.part("anchor").color("band"), t > 0.05 ? e.color(Q).box([0, t, n + 0.04], [0.06, 0.08, 0.03]).color("belt").box([0, t, n + 0.07], [0.04, 0.12, 0.01]) : e.box([0, 4e-3, n], [2 * o + 0.08, 8e-3, 0.05]), e.anchor("anchor", [0, t, n], { doc: "where the band is fixed" }), e.anchor("anchor_l", [o, t, n], {}), e.anchor("anchor_r", [-o, t, n], {}), i.attachment === "bar")
        e.part("bar", { held: !0 }).color(Le).cyl([-0.5, 0.95, 0.25], [0.5, 0.95, 0.25], 0.016).color("band").cyl([0.48, 0.95, 0.25], [0.5, 0.95, 0.25], 0.03).cyl([-0.48, 0.95, 0.25], [-0.5, 0.95, 0.25], 0.03), ht(e, "grip", [0, 0.95, 0.25], 0.25, [1, 0, 0], 0.016, "band bar"), e.anchor("attach_l", [0.49, 0.95, 0.25], {}), e.anchor("attach_r", [-0.49, 0.95, 0.25], {}), e.part("band_l", { cable: { from: "anchor_l", to: "attach_l", radius: 7e-3, mat: "band" } }), e.part("band_r", { cable: { from: "anchor_r", to: "attach_r", radius: 7e-3, mat: "band" } }), e.grip("grip", 2, "both hands on the bar");
      else if (i.attachment === "handle")
        e.part("handle", { held: !0 }), nr(e, "handle", "c", [0, 0.95, 0.25], [0, -0.5, -0.85]), e.part("band", { cable: { from: "anchor", to: "attach_c", radius: 7e-3, mat: "band" } }), e.grip("handle", 1, "one handle");
      else {
        for (const [s, r] of [["l", 1], ["r", -1]])
          e.part("handle_" + s, { held: s }), nr(e, "grip_" + s, s, [r * 0.25, 0.95, 0.25], [0, -0.5, -0.85]);
        e.part("band_l", { cable: { from: "anchor_l", to: "attach_l", radius: 7e-3, mat: "band" } }), e.part("band_r", { cable: { from: "anchor_r", to: "attach_r", radius: 7e-3, mat: "band" } }), e.grip("grip", 2, "a handle in each hand, each moving on its own");
      }
    }
  },
  cable_crossover: {
    doc: 'Cable crossover: two cable columns "width" apart, a stirrup handle on each. Origin on the floor midway between them where the user stands; the left column is at +X.',
    use: '"held_by": "hands": each handle follows its own hand and its cable redraws from its pulley (crossovers, flyes, single-arm rows both sides). "held_by": "hand_l" or "hand_r" uses one column; the other handle hangs at rest. Set "pulley_height" high (1.9 to 2.3), middle or low (0.2 to 0.4) and "distance" to step in front of (+) or behind (-) the columns.',
    params: { width: oe(2.4, [1, 3.2], "distance between the columns (1.0 to 1.4 for a compact dual-pulley machine)"), pulley_height: oe(1.9, [0.2, 2.3], "height of both pulleys"), distance: oe(0, [-0.8, 0.8], "how far in front (+) of the user the columns stand"), pulley_ratio: oe(2, [1, 2], "cable pulled per unit the weight stack rises: 1, or 2 for a 2:1 pulley (the stack moves half as far)") },
    build(i, e) {
      const t = i.width / 2, n = i.pulley_height, o = i.distance;
      e.part("frame").color(Q).box([0, 2.35, o], [2 * t + 0.16, 0.08, 0.08]);
      for (const [s, r] of [["l", 1], ["r", -1]]) {
        const a = r * t;
        e.color(Q).box([a, 1.18, o], [0.1, 2.36, 0.1]).box([a, 0.03, o], [0.4, 0.06, 0.7]).box([a - r * 0.07, n, o], [0.08, 0.12, 0.08]), pn(e, [a + r * 0.25, 1.9, o], { dof: "lift_" + s, from: { cable: "cable_" + s }, ratio: i.pulley_ratio }), e.color(Le).lathe([a - r * 0.1, n, o - 0.015], [a - r * 0.1, n, o + 0.015], [[0, 0.01], [0, 0.045], [0.012, 0.038], [0.018, 0.038], [0.03, 0.045], [0.03, 0.01]], 24), e.anchor("pulley_" + s, [a - r * 0.12, n, o], { doc: "where the cable leaves the " + (s === "l" ? "left" : "right") + " pulley" });
      }
      for (const [s, r] of [["l", 1], ["r", -1]])
        e.part("handle_" + s, { held: s }), nr(e, "grip_" + s, s, [r * (t - 0.3), Math.max(0.35, n - 0.35), o + 0.05], [r, 0.3, 0]);
      e.part("cable_l", { cable: { from: "pulley_l", to: "attach_l", radius: 4e-3 } }), e.part("cable_r", { cable: { from: "pulley_r", to: "attach_r", radius: 4e-3 } }), e.grip("grip", 2, "a handle in each hand");
    }
  },
  suspension_trainer: {
    doc: 'Suspension trainer (TRX-style): one strap from an anchor point "height" up and "distance" in front of the origin, splitting into two straps with a handle and a foot cradle each.',
    use: 'Hands: "held_by": "hands" (rows, chest press, Y-raise, biceps curl, atomic push-up hands): each handle follows its own hand and its strap redraws, so keep the hands about the strap length (anchor height minus about 0.4) from the anchor. Feet in the cradles (plank, pike, mountain climber, hamstring curl): leave it unheld, set "handle_height" to where the feet are and pin "foot" to "<id>.cradle" with "anchor": true. Static hold with the hands: pin "hand" to "<id>.grip".',
    params: { height: oe(2.4, [1.8, 3], "height of the anchor point"), distance: oe(0.6, [-1.5, 1.5], "how far in front (+) of the origin the anchor is"), handle_height: oe(1, [0.15, 1.8], "height of the handles when nobody holds them") },
    build(i, e) {
      const t = i.height, n = i.distance, o = [0, t - 0.45, n], s = i.handle_height;
      e.part("anchor").color(Le).sphere([0, t, n], 0.025).color("strap").cyl([0, t, n], o, 0.012).color(Le).sphere(o, 0.02), e.anchor("split", o, { doc: "where the strap splits" });
      for (const [r, a] of [["l", 1], ["r", -1]]) {
        const l = [a * 0.08, s, n];
        e.part("handle_" + r, { held: r }).color("strap").tube([[l[0] - 0.07, l[1] + 0.02, l[2]], [l[0], l[1] + 0.08, l[2]], [l[0] + 0.07, l[1] + 0.02, l[2]]], 8e-3).color(ve).cyl([l[0] - 0.065, l[1], l[2]], [l[0] + 0.065, l[1], l[2]], 0.017).color("strap").tube([[l[0] - 0.06, l[1], l[2]], [l[0] - 0.05, l[1] - 0.12, l[2]], [l[0] + 0.05, l[1] - 0.12, l[2]], [l[0] + 0.06, l[1], l[2]]], 0.01), e.anchor("grip_" + r, l, { axis: [1, 0, 0], radius: 0.017, palm: [0, 0, -1], doc: "handle" }), e.anchor("cradle_" + r, [l[0], l[1] - 0.11, l[2]], { normal: [0, 1, 0], doc: 'foot cradle under the handle (pin "foot" or "ankle")' }), e.anchor("attach_" + r, [l[0], l[1] + 0.08, l[2]], {});
      }
      e.part("strap_l", { cable: { from: "split", to: "attach_l", radius: 0.012, mat: "strap" } }), e.part("strap_r", { cable: { from: "split", to: "attach_r", radius: 0.012, mat: "strap" } }), e.grip("grip", 2, "a handle in each hand, each moving on its own");
    }
  },
  gymnastic_rings: {
    doc: 'Gymnastic rings hanging on two straps from points "height" up, "width" apart, above the origin.',
    use: 'Swinging with the hands (ring rows, push-ups, flyes, curls): "held_by": "hands", each ring follows its own hand. Support, dips, hangs, muscle-ups: leave them unheld, set "ring_height" and pin "hand" to "<id>.grip" with "anchor": true (the body hangs from or presses on them). The grip is neutral (palms facing each other); turn the hands out with forearm pronation as the movement needs.',
    params: { height: oe(2.8, [2.2, 3.5], "height of the strap anchors"), ring_height: oe(1.4, [0.1, 2.6], "height of the bottom of the rings when nobody holds them"), width: oe(0.5, [0.35, 0.7], "distance between the rings") },
    build(i, e) {
      const t = i.width / 2, n = i.height, o = i.ring_height, s = 0.09;
      e.part("beam").color(Q).box([0, n + 0.05, 0], [2 * t + 0.3, 0.08, 0.08]);
      for (const [r, a] of [["l", 1], ["r", -1]])
        e.color(Le).sphere([a * t, n, 0], 0.02), e.anchor("top_" + r, [a * t, n, 0], {});
      for (const [r, a] of [["l", 1], ["r", -1]]) {
        const l = [a * t, o + s, 0];
        e.part("ring_" + r, { held: r }).color(cs), rg(e, l, s, 0.014, "yz"), e.color("strap").box([l[0], l[1] + s + 0.04, 0], [0.04, 0.08, 8e-3]), e.anchor("grip_" + r, [l[0], o, 0], { axis: [0, 0, 1], radius: 0.014, palm: [0, 1, 0], doc: "bottom of the ring" }), e.anchor("attach_" + r, [l[0], l[1] + s + 0.08, 0], {});
      }
      e.part("strap_l", { cable: { from: "top_l", to: "attach_l", radius: 0.01, mat: "strap" } }), e.part("strap_r", { cable: { from: "top_r", to: "attach_r", radius: 0.01, mat: "strap" } }), e.grip("grip", 2, "a ring in each hand, each moving on its own");
    }
  },
  battle_rope: {
    doc: 'Battle rope looped round an anchor on the floor "anchor_distance" in front of the user; one end in each hand.',
    use: '"held_by": "hands": each rope end follows its own hand and the rope redraws from the anchor (waves, slams, alternating waves). One end only: "held_by": "hand_l" / "hand_r". The rope is drawn straight; its waves are not simulated.',
    params: { anchor_distance: oe(3, [1.5, 6], "distance from the user to the anchor") },
    build(i, e) {
      const t = i.anchor_distance;
      e.part("anchor").color(Q).box([0, 0.1, t], [0.1, 0.2, 0.1]).color(Le).cyl([-0.08, 0.15, t], [0.08, 0.15, t], 0.02), e.anchor("anchor_l", [0.04, 0.15, t], {}), e.anchor("anchor_r", [-0.04, 0.15, t], {});
      for (const [n, o] of [["l", 1], ["r", -1]]) {
        const s = [o * 0.22, 0.9, 0.3];
        e.part("end_" + n, { held: n }).color("rope").cyl([s[0], s[1], s[2] - 0.1], [s[0], s[1], s[2] + 0.2], 0.019).color(ve).cyl([s[0], s[1], s[2] - 0.1], [s[0], s[1], s[2] + 0.06], 0.021), e.anchor("grip_" + n, s, { axis: [0, 0, 1], radius: 0.021, palm: [o, 0, 0], doc: "taped end of the rope" }), e.anchor("attach_" + n, [s[0], s[1], s[2] + 0.2], {});
      }
      e.part("rope_l", { cable: { from: "anchor_l", to: "attach_l", radius: 0.019, mat: "rope" } }), e.part("rope_r", { cable: { from: "anchor_r", to: "attach_r", radius: 0.019, mat: "rope" } }), e.grip("grip", 2, "an end in each hand");
    }
  },
  landmine: {
    doc: 'Landmine: a barbell with one end in a pivot on the floor "pivot_distance" in front of the user; the other end, with the plates, is the part you hold. The bar is drawn from the pivot to the held end, so keep that end about 2 m from the pivot. "style": "floor" is a plain barbell with its empty end resting on the floor (in a corner) and the plates against the collar of the held end.',
    use: '"held_by": "hands" with "grip": "end" (both hands round the end: landmine squat, press, rotation, Meadows-style two-hand row); "held_by": "hand_l" / "hand_r" with "grip": "handle" (single-arm press); with "attachment": "v_handle", "held_by": "hands" and "grip": "v_handle" (T-bar row: stand astride the bar). One-arm barbell row: "style": "floor", "held_by": "hand_r", "grip": "shaft" (the hand round the bar just inside the plates), "yaw": 180 so the empty end lies on the floor BEHIND the user, "position": [-0.2, 0, 0] so the bar runs beside the right leg; hinge forward and row the loaded end up toward the hip.',
    params: {
      pivot_distance: oe(1.85, [1.2, 2.2], "distance from the origin to the pivot"),
      plates: oe(1, [0, 3], "20 kg plates on the end"),
      attachment: { default: "none", options: ["none", "v_handle"], doc: "a V-handle hooked under the bar near the plates (T-bar row)" },
      style: { default: "landmine", options: ["landmine", "floor"], doc: "landmine: the end sits in a pivot base; floor: the bare end of the barbell rests on the floor and the plates sit against the collar (one-arm barbell row)" }
    },
    // the bar is one rigid piece through the pivot: wherever the hands take its end, it points at the pivot
    aim: { anchor: "pivot" },
    build(i, e) {
      const t = i.style === "floor", n = i.pivot_distance, o = t ? [0, 0.025, n] : [0, 0.1, n];
      t ? e.part("base").color(Le).sphere(o, 0.025) : e.part("base").color(Q).box([0, 0.02, n], [0.4, 0.04, 0.4]).color(Le).cyl([0, 0.04, n], [0, 0.1, n], 0.04).sphere(o, 0.035), e.anchor("pivot", o, { doc: "the pivot the bar turns in" });
      const s = 2, r = [0, o[1] + s * 0.6, n - s * 0.8];
      e.part("end", { held: !0 }), e.push(r, [0, -90, -36.87]), e.color(Le).cyl([0, 0, 0], [0.42, 0, 0], 0.025, 20).cyl([0.42, 0, 0], [0.45, 0, 0], 0.04, 20).cyl([0.45, 0, 0], [0.6, 0, 0], 0.0145, 16);
      const a = Math.round(i.plates);
      Bt(e, t ? 0.416 - a * 0.049 : 0.17, a), e.anchor("attach", [0.6, 0, 0], {}), e.anchor("shaft", [0.5, 0, 0], { axis: [1, 0, 0], radius: 0.0145, palm: [0, -1, 0], doc: 'one hand round the bar just inside the collar and plates (one-arm barbell row, "style": "floor")' }), e.anchor("handle", [0.07, 0, 0], { axis: [1, 0, 0], radius: 0.025, palm: [0, -1, 0], doc: "one hand round the end of the sleeve" }), e.anchor("end_l", [0.06, 0, 0.03], { axis: [1, 0, 0], radius: 0.025, palm: [0, 0, 1], doc: "left hand round the end" }), e.anchor("end_r", [0.06, 0, -0.03], { axis: [1, 0, 0], radius: 0.025, palm: [0, 0, -1], doc: "right hand round the end" }), i.attachment === "v_handle" && (e.color(Le).tube([[0.48, 0.02, 0], [0.48, -0.12, 0]], 0.012).cyl([0.48, -0.12, 0.07], [0.48, -0.12, -0.07], 0.012).color(ve).cyl([0.4, -0.12, 0.07], [0.56, -0.12, 0.07], 0.017).cyl([0.4, -0.12, -0.07], [0.56, -0.12, -0.07], 0.017), e.anchor("v_handle_l", [0.48, -0.12, 0.07], { axis: [1, 0, 0], radius: 0.017, palm: [0, 0, 1], doc: "left V-handle" }), e.anchor("v_handle_r", [0.48, -0.12, -0.07], { axis: [1, 0, 0], radius: 0.017, palm: [0, 0, -1], doc: "right V-handle" }), e.grip("v_handle", 2, "both hands on the V-handle (T-bar row)")), e.pop(), e.part("shaft", { cable: { from: "pivot", to: "attach", radius: 0.0145, mat: Le } }), e.grip("end", 2, "both hands round the end").grip("handle", 1, "one hand round the end").grip("shaft", 1, "one hand round the bar just inside the plates");
    }
  },
  sled: {
    doc: 'Push / drag sled on two runners, with tall posts and low handles. Origin on the floor where the user stands; the sled is in front at +Z. The whole sled slides along Z with "travel".',
    use: 'Push: pin "hand" to "<id>.high" (upright push) or "<id>.low" (low drive), keyframe "travel" with the steps and move "root" forward the same amount. Drag backward: turn the user round ("yaw" 180 on the body) and pull on "<id>.high". Pins to the handles are reach pins; the feet carry the body.',
    params: { plates: oe(2, [0, 6], "20 kg plates on the post") },
    build(i, e) {
      e.dof("travel", [-5, 30], 0, "m", "how far the sled has been pushed forward"), e.part("sled", { joint: { type: "slide", axis: [0, 0, 1], dof: "travel" } }).color(Q).box([0, 0.06, 0.95], [0.62, 0.05, 0.9]);
      for (const t of [1, -1]) e.color(Le).tube([[t * 0.3, 0.06, 0.45], [t * 0.3, 0.015, 0.55], [t * 0.3, 0.015, 1.35], [t * 0.3, 0.06, 1.42]], 0.02);
      e.color(Le).cyl([0, 0.08, 1], [0, 0.5, 1], 0.025);
      for (let t = 0; t < Math.round(i.plates); t++) e.color(ve).lathe([0, 0.09 + t * 0.05, 1], [0, 0.135 + t * 0.05, 1], [[0, 0.03], [0, 0.22], [0.045, 0.22], [0.045, 0.03]], 32);
      for (const [t, n] of [["l", 1], ["r", -1]])
        e.color(Q).tube([[n * 0.25, 0.08, 0.6], [n * 0.25, 1.2, 0.5]], 0.022).tube([[n * 0.25, 0.45, 0.57], [n * 0.25, 0.45, 0.45]], 0.02).color(ve).cyl([n * 0.25, 0.9, 0.53], [n * 0.25, 1.18, 0.5], 0.025), e.anchor("high_" + t, [n * 0.25, 1.05, 0.515], { axis: [0, 1, -0.1], radius: 0.025, doc: "tall post, upper grip" }), e.anchor("low_" + t, [n * 0.25, 0.45, 0.46], { axis: [0, 0, 1], radius: 0.02, doc: "low handle" });
    }
  },
  preacher_bench: {
    doc: "Preacher curl bench: a seat and an arm pad that slopes down and away from the user. Origin on the floor under the seat; the user faces +Z. The top edge of the pad is under the armpits.",
    use: 'Pin "seat" to "<id>.seat", "chest" to "<id>.chest", "elbow" to "<id>.elbow" (upper arms on the pad). Hold an EZ bar, barbell or dumbbell as usual ("held_by"); the bar can rest on "<id>.rack".',
    params: { seat_height: oe(0.6, [0.45, 0.75], "seat height"), pad_angle: oe(45, [30, 90], "pad slope: 45 = standard, 90 = vertical pad (spider-style front)"), pad_top: oe(0.33, [0.25, 0.62], "height of the top edge of the pad above the seat (0.5 to 0.6 when the chest rests on the pad top and the upper arms lie down it)") },
    build(i, e) {
      const t = i.seat_height, n = t + i.pad_top, o = 0.24;
      e.part("frame").color(Q).box([0, 0.03, 0.15], [0.6, 0.06, 0.9]).box([0, (t - 0.09) / 2, 0], [0.08, t - 0.09, 0.08]).cyl([0, 0.06, 0.45], [0, n - 0.05, o + 0.12], 0.03).color(yt).box([0, t - 0.03, 0], [0.32, 0.06, 0.3]), e.anchor("seat", [0, t, -0.02], { normal: [0, 1, 0], doc: "seat pad" }), e.anchor("chest", [0, n - 0.04, o - 0.03], { normal: [0, 0, -1], slide: !0, doc: 'back face of the pad top, against the chest (pin "chest")' }), e.push([0, n, o], [i.pad_angle, 0, 0]), e.color(Q).box([0, -0.08, 0.2], [0.3, 0.04, 0.36]).color(yt).box([0, -0.03, 0.2], [0.56, 0.06, 0.42]);
      for (const [s, r] of [["l", 0.14], ["r", -0.14]]) e.anchor("elbow_" + s, [r, 0, 0.3], { normal: [0, 1, 0], slide: !0, doc: 'back of the upper arm on the pad, near its lower edge (pin "elbow")' });
      e.anchor("pad", [0, 0, 0.2], { normal: [0, 1, 0], slide: !0, doc: "pad face" }), e.color(Le).box([0.24, 0.05, 0.43], [0.04, 0.1, 0.03]).box([-0.24, 0.05, 0.43], [0.04, 0.1, 0.03]), e.anchor("rack", [0, 0.06, 0.43], { axis: [1, 0, 0], doc: "bar rest at the bottom of the pad" }), e.pop();
    }
  },
  hyperextension_bench: {
    doc: 'Back extension bench (45-degree hyperextension or, with "angle" 0, a horizontal roman chair). Origin on the floor under the foot plate; the legs run up (+Y) and forward (+Z) from it, face down, and the hip pad holds the front of the thighs.',
    use: 'Face down (back extension): pin "foot" to "<id>.foot" (orientation "flat", "anchor": true), "calf" to "<id>.roller", "pelvis" to "<id>.hips" at the top of the movement or leave it free, and let the trunk hinge over the pad. Set "pad_distance" so the top of the pad is just under the hip crease (about 0.8 to 0.9 for an adult). Root pitch about 45 + 90 (face down along the legs). Side handles: "<id>.grip". LYING ON ONE SIDE (side bend, side hyperextension, oblique work: the hip and side of the body on the pad, the chest facing sideways): root yaw 90 with roll 45 (right side down) or yaw -90 with roll -45 (left side down); pin one foot to "<id>.side_foot_a" and the other to "<id>.side_foot_b" ("anchor": true, no orientation): the feet are staggered, one in front of the other, under the ankle roller; author the legs drawn together with a small scissor (hip.abduction -8 on both, one hip.flexion 4 and the other -4) so the feet already stand one in front of the other and the hips stay square. Never "<id>.foot" (face down only: it twists the hips 45 degrees), and never stack the legs (the upper leg goes through the roller). Do not pin the hip or pelvis: the side of the hip rests on the pad. Hands behind the head: pin "hand" to "body.head_back". Bend with "spine.lateral" (lying on the right side, positive lifts the trunk toward the ceiling). Example: reference "45 degree side bend".',
    params: { angle: oe(45, [0, 60], "how steep the legs are: 45 = 45-degree bench, 0 = horizontal"), pad_distance: oe(0.85, [0.55, 1.1], "distance from the foot plate to the middle of the pad"), pad_length: oe(0.3, [0.2, 0.45], "length of the pad along the legs") },
    build(i, e) {
      jl(e, i, "front of the thighs on the pad (sliding surface)");
    }
  },
  glute_ham_raise: {
    doc: "Glute-ham developer: a near-horizontal bench with the feet against a plate under an ankle roller and the knees on a curved pad. Origin on the floor under the foot plate; the legs run forward (+Z), face down.",
    use: 'Kneel face down: pin "foot" to "<id>.foot" (orientation "flat", "anchor": true), "calf" to "<id>.roller", "knee" to "<id>.knee". The trunk and thighs then lower forward and curl back up from the knees. Root pitch about 90 to 100. "<id>.grip" are side handles.',
    params: { angle: oe(10, [0, 30], "tilt of the legs"), pad_distance: oe(0.47, [0.35, 0.6], "distance from the foot plate to the middle of the knee pad (about the lower leg length)"), pad_length: oe(0.22, [0.15, 0.3], "length of the pad") },
    build(i, e) {
      jl(e, i, "knees and lower thighs on the pad (sliding surface)");
    }
  },
  captains_chair: {
    doc: `Vertical knee raise station ("captain's chair"): a back pad, two forearm pads with handles and two foot steps. Origin on the floor under the user, who hangs with the back to the pad, facing +Z.`,
    use: 'Pin "upper_back" to "<id>.back", "elbow" to "<id>.elbow" (forearms on the pads), "hand" to "<id>.grip"; give the elbow pins "anchor": true (the body hangs on the forearms). Then raise the knees or straight legs. Feet start on "<id>.step".',
    params: { pad_height: oe(1.32, [1.15, 1.5], "height of the forearm pads") },
    build(i, e) {
      const t = i.pad_height;
      e.part("frame").color(Q);
      for (const n of [1, -1]) e.box([n * 0.36, 0.95, -0.27], [0.06, 1.9, 0.06]).box([n * 0.36, 0.03, 0.05], [0.07, 0.06, 0.75]).box([n * 0.36, t - 0.08, -0.06], [0.05, 0.05, 0.42]);
      e.box([0, 1.85, -0.27], [0.78, 0.06, 0.06]).box([0, 0.6, -0.27], [0.78, 0.06, 0.06]).color(yt).box([0, t - 0.05, -0.21], [0.36, 0.7, 0.07]), e.anchor("back", [0, t - 0.1, -0.17], { normal: [0, 0, 1], slide: !0, doc: 'back pad (pin "upper_back" or "lower_back")' });
      for (const [n, o] of [["l", 1], ["r", -1]])
        e.color(yt).box([o * 0.25, t - 0.03, 0.03], [0.1, 0.06, 0.38]).color(Q).box([o * 0.31, t - 0.06, 0.03], [0.14, 0.03, 0.08]).color(ve).cyl([o * 0.25, t - 0.02, 0.24], [o * 0.25, t + 0.12, 0.24], 0.02), e.anchor("elbow_" + n, [o * 0.25, t, -0.08], { normal: [0, 1, 0], slide: !0, doc: "forearm pad, elbow end" }), e.anchor("grip_" + n, [o * 0.25, t + 0.05, 0.24], { axis: [0, 1, 0], radius: 0.02, doc: "upright handle at the front of the pad" }), e.color(Q).box([o * 0.2, 0.3, -0.1], [0.14, 0.03, 0.12]), e.anchor("step_" + n, [o * 0.2, 0.315, -0.1], { normal: [0, 1, 0], doc: "foot step" });
    }
  },
  assisted_machine: {
    doc: "Assisted pull-up / dip machine: pull-up handles at the top, dip handles in the middle and a knee platform that pushes up (the assistance). Origin on the floor under the knee platform; the user faces +Z toward the column.",
    use: 'Pull-up: kneel on the platform (pin "knee" to "<id>.knee"), pin "hand" to "<id>.grip" (wide) or "<id>.neutral" with "anchor": true. Dip: pin "hand" to "<id>.dip" with "anchor": true. Add "mounted_on": "knee_l" to the equipment entry so the platform follows the knees ("height" is taken from the body); otherwise keyframe "height".',
    params: {},
    build(i, e) {
      e.part("frame").color(Q).box([0, 1.2, 0.55], [0.12, 2.4, 0.12]).box([0, 0.03, 0.25], [0.8, 0.06, 0.9]).box([0, 2.3, 0.35], [0.9, 0.08, 0.08]), pn(e, [0, 1.9, 0.78], { from: { dof: "height" }, factor: -0.6 });
      for (const [t, n] of [["l", 1], ["r", -1]])
        e.color(Q).box([n * 0.42, 2.25, 0.25], [0.06, 0.1, 0.2]).color(ve).cyl([n * 0.42, 2.18, 0.2], [n * 0.2, 2.18, 0.2], 0.018).cyl([n * 0.2, 2.15, 0.12], [n * 0.2, 2.15, 0.32], 0.018), e.anchor("grip_" + t, [n * 0.33, 2.18, 0.2], { axis: [1, 0, 0], radius: 0.018, doc: "wide pull-up handle" }), e.anchor("neutral_" + t, [n * 0.2, 2.15, 0.22], { axis: [0, 0, 1], radius: 0.018, doc: "parallel pull-up handle, palms facing each other" }), e.color(Q).tube([[n * 0.06, 1.3, 0.5], [n * 0.27, 1.3, 0.35], [n * 0.27, 1.3, 0]], 0.022).color(ve).cyl([n * 0.27, 1.3, 0.25], [n * 0.27, 1.3, -0.02], 0.02), e.anchor("dip_" + t, [n * 0.27, 1.3, 0.1], { axis: [0, 0, 1], radius: 0.02, doc: "dip handle" }), e.color(Q).box([n * 0.22, 0.4, 0.1], [0.14, 0.03, 0.12]), e.anchor("step_" + t, [n * 0.22, 0.415, 0.1], { normal: [0, 1, 0], doc: "step for getting on" });
      e.dof("height", [0.45, 1.4], 0.9, "m", 'height of the knee platform; set by the body when the piece has "mounted_on"'), e.part("platform", { joint: { type: "slide", axis: [0, 1, 0], dof: "height" } }).color(Q).box([0, -0.07, 0.3], [0.08, 0.06, 0.5]).color(yt).box([0, -0.03, 0], [0.42, 0.06, 0.28]);
      for (const [t, n] of [["l", 0.1], ["r", -0.1]]) e.anchor("knee_" + t, [n, 0, 0], { normal: [0, 1, 0], doc: 'knee on the platform (pin "knee")' });
      e.rider("height", "knee_l", -0.05);
    }
  },
  hack_squat: {
    doc: 'Hack squat machine: a back pad with shoulder pads on a carriage that runs on rails inclined "rail_angle" from the floor, and a foot platform. Origin on the floor under the middle of the foot platform; the user faces +Z, leaning back against the pad.',
    use: 'Keep root.yaw 0 and the yaw of this machine 0: the user already faces +Z with the back to the pad (turning either 180 puts the chest into the pad). Pin "foot" to "<id>.foot" (orientation "flat", "anchor": true), "upper_back" to "<id>.back", "hand" to "<id>.grip". Set "rail_angle" to the rails in the video; this machine only seats the body properly at "rail_angle" 60 to 65 (below that its foot platform is behind the pad and the legs pass between the rails): for a flatter sled, as most clips show, copy the reference "sled hack squat 0743", which builds the sled as a custom piece. Add "mounted_on": "bar_back" to the equipment entry: the carriage then rides with the shoulders ("travel" is taken from the body), so author the squat with the legs. Without it, keyframe "travel".',
    params: { rail_angle: oe(50, [40, 65], "angle of the rails from the floor"), stance_width: oe(0.3, [0.1, 0.6], "distance between the feet") },
    build(i, e) {
      const t = i.rail_angle * se, n = [0, Math.sin(t), -Math.cos(t)], o = [0, Math.cos(t), Math.sin(t)], s = [0, 0.85, -0.3], r = x.add(x.add(s, x.scale(n, -0.6)), x.scale(o, -0.14)), a = x.add(x.add(s, x.scale(n, 1.15)), x.scale(o, -0.14));
      e.part("frame").color(Q).box([0, 0.03, -0.3], [0.9, 0.06, 1.5]);
      for (const l of [1, -1])
        e.color(Le).cyl([l * 0.22, r[1], r[2]], [l * 0.22, a[1], a[2]], 0.022).color(Q).cyl([l * 0.22, 0.06, r[2]], [l * 0.22, r[1], r[2]], 0.03).cyl([l * 0.22, 0.06, a[2]], [l * 0.22, a[1], a[2]], 0.03);
      e.push([0, 0.16, 0.08], [-18, 0, 0]), e.color(Q).box([0, -0.06, 0], [0.8, 0.05, 0.5]).color(ve).box([0, -0.015, 0], [0.76, 0.03, 0.46]), e.anchor("foot_l", [i.stance_width / 2, 0, -0.02], { normal: [0, 1, 0], doc: "left foot on the platform" }), e.anchor("foot_r", [-i.stance_width / 2, 0, -0.02], { normal: [0, 1, 0], doc: "right foot on the platform" }), e.pop(), e.dof("travel", [0, 0.8], 0.55, "m", 'how far the carriage has risen along the rails from the bottom; set by the body when the piece has "mounted_on"'), e.part("carriage", { joint: { type: "slide", axis: n, dof: "travel" } }), e.push(s, [i.rail_angle, 0, 0]), e.color(Q).box([0, -0.1, 0.3], [0.5, 0.06, 0.6]).color(yt).box([0, -0.035, 0.32], [0.42, 0.07, 0.72]), e.anchor("back", [0, 0, 0.3], { normal: [0, 1, 0], slide: !0, doc: 'back pad (pin "upper_back")' });
      for (const [l, c] of [["l", 1], ["r", -1]])
        e.color(yt).box([c * 0.14, 0.09, -0.05], [0.12, 0.17, 0.09]).color(Q).tube([[c * 0.2, 0.02, 0], [c * 0.3, 0.13, 0]], 0.02).color(ve).cyl([c * 0.3, 0.06, 0], [c * 0.3, 0.2, 0], 0.02), e.anchor("pad_" + l, [c * 0.14, 0.05, 0], { normal: [0, 0, 1], doc: "underside of the shoulder pad" }), e.anchor("grip_" + l, [c * 0.3, 0.13, 0], { axis: [0, 1, 0], radius: 0.02, doc: "handle beside the shoulder pad" });
      e.rider("travel", "pad_l", 0.02), e.pop();
    }
  },
  hip_machine: {
    doc: "Seated hip abduction / adduction machine: two arms swing out from pivots under the hips and carry pads against the knees. Origin on the floor under the seat; the user faces +Z with the thighs forward and the feet on pegs.",
    use: '"mode": "abduction" (pads outside the knees, push them apart) or "adduction" (pads inside the knees, squeeze them together; start with "angle" about 35). Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "foot" to "<id>.foot", "hand" to "<id>.grip". Add "mounted_on": "knee_l" so the arms follow the knees ("angle" from the body), or keyframe "angle".',
    params: { mode: { default: "abduction", options: ["abduction", "adduction"], doc: "which way the pads push" }, seat_height: oe(0.5, [0.4, 0.6], "seat height"), arm_length: oe(0.43, [0.35, 0.5], "distance from the pivot to the knee pad (about the thigh length)") },
    build(i, e) {
      const t = i.seat_height, n = i.arm_length, o = i.mode === "adduction" ? -1 : 1;
      e.part("frame").color(Q).box([0, 1, -0.42], [0.1, 2, 0.1]).box([0, 0.03, -0.05], [0.7, 0.06, 1]).box([0, (t - 0.09) / 2, 0], [0.1, t - 0.09, 0.1]), pn(e, [0, 1.7, -0.6], { from: { dof: "angle" }, factor: o * 6e-3 }), hi(e, { seatH: t, backAngle: 72, backLen: 0.62, seatLen: 0.36 });
      for (const [s, r] of [["l", 1], ["r", -1]])
        e.color(ve).cyl([r * 0.27, t + 0.05, -0.05], [r * 0.27, t + 0.05, 0.12], 0.02), e.anchor("grip_" + s, [r * 0.27, t + 0.05, 0.04], { axis: [0, 0, 1], radius: 0.02, doc: "side handle" });
      e.dof("angle", [0, 50], i.mode === "adduction" ? 35 : 0, "deg", "how far each arm has swung out from straight ahead (the hip abduction)");
      for (const [s, r] of [["l", 1], ["r", -1]]) {
        const a = [r * 0.1, t - 0.06, 0.02], l = [r * (0.1 + o * 0.075), t + 0.08, n];
        e.part("arm_" + s, { joint: { type: "hinge", origin: a, axis: [0, 1, 0], dof: "angle", factor: r } }), e.color(Q).cyl(a, [a[0], a[1] - 0.04, a[2]], 0.035).tube([a, [r * 0.1, t - 0.06, n], [l[0], t - 0.06, n], [l[0], t, n]], 0.02).color(yt).cyl([l[0], t, n], [l[0], t + 0.18, n], 0.045), e.color(Q).tube([[r * 0.1, t - 0.06, n], [r * 0.1, 0.22, n + 0.08]], 0.018).color(ve).cyl([r * 0.04, 0.2, n + 0.1], [r * 0.16, 0.2, n + 0.1], 0.02), e.anchor("knee_" + s, [r * 0.1, t + 0.08, n], { doc: 'knee between the pads (pin "knee")' }), e.anchor("foot_" + s, [r * 0.1, 0.22, n + 0.1], { normal: [0, 1, 0], doc: "foot peg" });
      }
      e.rider("angle", "knee_l");
    }
  },
  bosu_ball: {
    doc: 'Balance trainer: a rubber half-dome on a flat platform. Origin on the floor under its centre. With "flipped": 1 it lies dome down, platform up.',
    use: 'Dome up: pin "foot" (orientation "flat") to "<id>.top" (or "<id>.top_l" / "top_r" for one foot each), or the knees, or "seat" for sitting. Flipped: hands on the edges for push-ups ("hand" to "<id>.edge", "anchor": true) or feet on the platform.',
    params: { flipped: oe(0, [0, 1], "1 = dome down, flat platform up") },
    build(i, e) {
      const o = [];
      for (let a = 0; a <= 10; a++) {
        const l = a / 10 * Math.PI / 2;
        o.push([0.035 + 0.21 * Math.sin(l), 0.31 * Math.cos(l)]);
      }
      const s = i.flipped < 0.5, r = s ? 0.035 + 0.21 : 0.245;
      e.part("bosu"), e.push(s ? [0, 0, 0] : [0, 0.245, 0], s ? [0, 0, 0] : [180, 0, 0]), e.color(ve).lathe([0, 0, 0], [0, 0.035, 0], [[0, 0], [0, 0.31 + 0.01], [0.035, 0.31 + 0.01], [0.035, 0]], 40), e.color("swiss").lathe([0, 0, 0], [0, 1, 0], [[0.035, 0.31], ...o.slice(1)], 40, !0), e.pop(), e.anchor("top", [0, r, 0], { normal: [0, 1, 0], doc: s ? "top of the dome" : "centre of the platform" }), e.anchor("top_l", [0.1, r - (s ? 0.02 : 0), 0], { normal: [0, 1, 0], doc: "left half of the top" }), e.anchor("top_r", [-0.1, r - (s ? 0.02 : 0), 0], { normal: [0, 1, 0], doc: "right half of the top" }), s || (e.anchor("edge_l", [0.29, r + 0.01, 0], { axis: [0, 0, 1], radius: 0.015, doc: "left edge of the platform" }), e.anchor("edge_r", [-0.29, r + 0.01, 0], { axis: [0, 0, 1], radius: 0.015, doc: "right edge of the platform" }));
    }
  },
  foam_roller: {
    doc: "Foam roller lying on the floor along X. Origin on the floor under its middle.",
    use: `Lie on it: pin the body part being rolled ("upper_back", "calf", "hip", "shin", ...) to "<id>.top" (a sliding surface) and keyframe "position" along Z to roll. Turn it with "yaw" 90 to roll along the body's length (spine, IT band).`,
    params: { length: oe(0.9, [0.3, 0.95], "length"), radius: oe(0.075, [0.05, 0.08], "radius") },
    build(i, e) {
      const t = i.radius, n = i.length / 2;
      e.part("roller").color("foam").cyl([-n, t, 0], [n, t, 0], t, 28), e.anchor("top", [0, 2 * t, 0], { normal: [0, 1, 0], slide: !0, doc: "top of the roller" }), e.anchor("top_l", [Math.min(0.12, n * 0.5), 2 * t, 0], { normal: [0, 1, 0], slide: !0, doc: "left half of the top" }), e.anchor("top_r", [-Math.min(0.12, n * 0.5), 2 * t, 0], { normal: [0, 1, 0], slide: !0, doc: "right half of the top" });
    }
  },
  massage_ball: {
    doc: "Massage (lacrosse) ball. Origin on the floor under it.",
    use: 'On the floor or against a "wall": pin the body part to "<id>.top" and move the body over it. In the hand: "held_by": "hand_l" / "hand_r" (grip "hold").',
    params: { radius: oe(0.032, [0.025, 0.06], "radius") },
    build(i, e) {
      const t = i.radius;
      e.part("ball", { held: !0 }).color("ball").sphere([0, t, 0], t, 18), e.anchor("top", [0, 2 * t, 0], { normal: [0, 1, 0], doc: "top of the ball" }), e.anchor("hold", [0, t, 0], { axis: [1, 0, 0], radius: t, palm: [0, 0, -1], doc: "ball in the hand" }), e.grip("hold", 1, "in one hand");
    }
  },
  sliders: {
    doc: "Gliding disc under a hand or foot. Origin on the floor at its centre.",
    use: `Pin "foot" (orientation "flat") or "hand" to "<id>.top" and keyframe the disc's "position" with the slide (mountain climbers, lunges, hamstring curls, pikes). One disc per hand or foot.`,
    params: {},
    build(i, e) {
      e.part("disc").color("swiss").lathe([0, 0, 0], [0, 0.012, 0], [[0, 0], [0, 0.085], [4e-3, 0.09], [0.012, 0.09], [0.012, 0]], 32), e.anchor("top", [0, 0.012, 0], { normal: [0, 1, 0], doc: "top of the disc" });
    }
  },
  chair: {
    doc: "Sturdy chair. Origin on the floor under the middle of the seat; the user sitting on it faces +Z, the backrest is at -Z.",
    use: 'Sitting: pin "seat" to "<id>.seat". Chair dips: stand in front with the back to it ("yaw" 180 on the chair, or place it behind) and pin "hand" to "<id>.edge" with "anchor": true. Step-ups or elevated feet: "<id>.seat". Balance: "hand" to "<id>.back_top".',
    params: { height: oe(0.45, [0.38, 0.52], "seat height") },
    build(i, e) {
      const t = i.height;
      e.part("chair").color(cs).box([0, t - 0.02, 0], [0.44, 0.04, 0.42]).box([0, t + 0.25, -0.2], [0.42, 0.38, 0.03]);
      for (const n of [-0.19, 0.19]) for (const o of [-0.19, 0.19]) e.box([n, (t - 0.04) / 2, o], [0.035, t - 0.04, 0.035]);
      for (const n of [-0.19, 0.19]) e.box([n, t + 0.2, -0.2], [0.035, 0.45, 0.035]);
      e.anchor("seat", [0, t, 0], { normal: [0, 1, 0], doc: "seat" }), e.anchor("edge_l", [0.15, t, 0.21], { axis: [1, 0, 0], radius: 0.02, doc: "front edge of the seat, left" }), e.anchor("edge_r", [-0.15, t, 0.21], { axis: [1, 0, 0], radius: 0.02, doc: "front edge of the seat, right" }), e.anchor("back_top_l", [0.15, t + 0.44, -0.2], { axis: [1, 0, 0], radius: 0.02, doc: "top of the backrest, left" }), e.anchor("back_top_r", [-0.15, t + 0.44, -0.2], { axis: [1, 0, 0], radius: 0.02, doc: "top of the backrest, right" });
    }
  },
  wall: {
    doc: "A section of wall. Origin on the floor at the wall face; the wall stands at +Z and its face looks toward -Z, at the user in front of it.",
    use: 'Facing it (wall push-up, calf stretch, handstand): place it in front ("position": [0, 0, d]) and pin "hand" to "<id>.hand" or "<id>.surface". Back to it (wall sit, wall angel): "yaw" 180 and place it behind ("position": [0, 0, -d]); pin "upper_back" / "lower_back" / "head_back" to "<id>.surface". Feet on it (wall handstand, legs-up): pin "foot" to "<id>.surface".',
    params: { width: oe(2.5, [1, 4], "width"), height: oe(2.6, [2, 3], "height") },
    build(i, e) {
      e.part("wall").color(Q).box([0, i.height / 2, 0.08], [i.width, i.height, 0.16]), e.anchor("surface", [0, 1.2, 0], { normal: [0, 0, -1], slide: !0, doc: "the wall face (sliding surface)" }), e.anchor("hand_l", [0.25, 1.35, 0], { normal: [0, 0, -1], doc: "left hand on the wall at shoulder height" }), e.anchor("hand_r", [-0.25, 1.35, 0], { normal: [0, 0, -1], doc: "right hand on the wall" }), e.anchor("base", [0, 0, 0], { normal: [0, 0, -1], doc: "foot of the wall" });
    }
  },
  arm_blaster: {
    doc: "Arm blaster: a curved plate across the front of the trunk at elbow level, hung from a strap round the neck, that keeps the elbows from moving back.",
    use: 'Add "mounted_on": "chest" (it is built round that point; nudge it with "offset"). Pin "elbow" to "<id>.elbow" so the elbows stay against the front of its wings, then curl as usual.',
    params: { width: oe(0.62, [0.5, 0.75], "width of the plate") },
    build(i, e) {
      const t = i.width / 2, n = -0.24, o = 0.08;
      e.part("blaster").color(Le).box([0, n, o], [0.3, 0.1, 0.012]);
      for (const s of [1, -1])
        e.push([s * 0.15, n, o], [0, s * -20, 0]).box([s * (t - 0.15) / 2, 0, -0], [t - 0.15, 0.1, 0.012]).pop(), e.color("belt").tube([[s * 0.12, n + 0.05, o], [s * 0.12, 0.05, 0.02], [s * 0.08, 0.17, -0.06]], 0.012).color(Le);
      e.color("belt").tube([[0.08, 0.17, -0.06], [0, 0.19, -0.11], [-0.08, 0.17, -0.06]], 0.012), e.anchor("elbow_l", [t - 0.06, n, o + 0.07], { normal: [0, 0, 1], slide: !0, doc: "left elbow against the front of the wing" }), e.anchor("elbow_r", [-t + 0.06, n, o + 0.07], { normal: [0, 0, 1], slide: !0, doc: "right elbow against the front of the wing" });
    }
  },
  weight_vest: {
    doc: "Weighted vest worn on the trunk.",
    use: 'Add "mounted_on": "chest" (built round that point; nudge with "offset" for a larger or smaller trunk). It is carried by the body and needs no pins.',
    params: { size: oe(1, [0.8, 1.3], "scale for the trunk size") },
    build(i, e) {
      const t = i.size;
      e.part("vest").color("belt").box([0, -0.12 * t, 0.04 * t], [0.32 * t, 0.3 * t, 0.05 * t]).box([0, -0.12 * t, -0.22 * t], [0.32 * t, 0.3 * t, 0.05 * t]);
      for (const n of [1, -1]) e.box([n * 0.11 * t, 0.07 * t, -0.09 * t], [0.06 * t, 0.03 * t, 0.27 * t]).box([n * 0.18 * t, -0.18 * t, -0.09 * t], [0.03 * t, 0.12 * t, 0.24 * t]);
      e.color(Zt).box([0, -0.05 * t, 0.067 * t], [0.12 * t, 0.03 * t, 5e-3]);
    }
  },
  dip_belt: {
    doc: "Dip belt round the hips with a plate hanging on a chain in front, between the thighs.",
    use: 'Add "mounted_on": "pelvis" (built round that point; nudge with "offset"). The plate hangs fixed to the hips, not swinging: fine for dips, pull-ups and hip belt squats.',
    params: { plates: oe(1, [1, 3], "plates on the chain") },
    build(i, e) {
      e.part("belt").color("belt").lathe([0, -0.04, 0], [0, 0.04, 0], [[0, 0.17], [0.08, 0.17]], 32), e.color(Le).tube([[0.13, -0.02, 0.1], [0.03, -0.3, 0.13]], 6e-3).tube([[-0.13, -0.02, 0.1], [-0.03, -0.3, 0.13]], 6e-3);
      for (let t = 0; t < Math.round(i.plates); t++) e.color(ve).lathe([0, -0.42, 0.12 + t * 0.035], [0, -0.42, 0.15 + t * 0.035], [[0, 0.03], [0, 0.13], [0.03, 0.13], [0.03, 0.03]], 32);
    }
  }
});
Object.assign(Bi, {
  sledgehammer: {
    doc: "Sledgehammer with a long handle along +Y, the head at the top. Origin at the bottom end of the handle.",
    use: '"held_by": "hands": the hands sit one above the other on the handle ("grip": "grip" = bottom hand at the end, top hand 0.3 higher; "choke" = both hands near the head). Swing it onto a "tire".',
    params: { length: oe(0.9, [0.6, 1], "handle length"), kg: oe(8, [4, 10], "head weight") },
    build(i, e) {
      const t = i.length, n = 0.12 + 6e-3 * i.kg;
      e.part("hammer", { held: !0 }).color(cs).cyl([0, 0, 0], [0, t, 0], 0.017).color(Q).box([0, t + 0.04, 0], [n, 0.075, 0.075], 0.01), e.anchor("grip_l", [0, 0.06, 0], { axis: [0, 1, 0], radius: 0.017, doc: "bottom hand at the end of the handle" }), e.anchor("grip_r", [0, 0.36, 0], { axis: [0, 1, 0], radius: 0.017, doc: "top hand" }), e.anchor("choke_l", [0, t - 0.25, 0], { axis: [0, 1, 0], radius: 0.017 }), e.anchor("choke_r", [0, t - 0.1, 0], { axis: [0, 1, 0], radius: 0.017 }), e.anchor("head", [0, t + 0.04, 0], { doc: "the head" }), e.grip("grip", 2, "hands one above the other, bottom hand at the end").grip("choke", 2, "both hands up near the head");
    }
  },
  macebell: {
    doc: "Macebell: a long steel handle along +Y with a heavy ball on top. Origin at the bottom end of the handle.",
    use: '"held_by": "hands" ("grip": "grip" = hands stacked at the bottom end for 360s and 10-to-2s; "split" = hands apart along the handle) or "hand_l" / "hand_r" ("grip": "handle").',
    params: { length: oe(1, [0.7, 1.2], "handle length"), kg: oe(10, [4, 20], "weight; sets the ball size") },
    build(i, e) {
      const t = i.length, n = 0.07 + 4e-3 * i.kg;
      e.part("mace", { held: !0 }).color("knurl").cyl([0, 0, 0], [0, t, 0], 0.016).color(Q).sphere([0, t + n * 0.8, 0], n, 24), e.anchor("grip_l", [0, 0.04, 0], { axis: [0, 1, 0], radius: 0.016, doc: "bottom hand" }), e.anchor("grip_r", [0, 0.13, 0], { axis: [0, 1, 0], radius: 0.016, doc: "second hand stacked above it" }), e.anchor("split_l", [0, 0.05, 0], { axis: [0, 1, 0], radius: 0.016 }), e.anchor("split_r", [0, t * 0.55, 0], { axis: [0, 1, 0], radius: 0.016 }), e.anchor("handle", [0, 0.08, 0], { axis: [0, 1, 0], radius: 0.016, palm: [0, 0, -1], doc: "one hand at the end" }), e.grip("grip", 2, "hands stacked at the end").grip("split", 2, "hands apart along the handle").grip("handle", 1, "one hand at the end");
    }
  },
  tire: {
    doc: "Large tractor tire lying flat. Origin on the floor under its centre; the user stands at -Z, facing it.",
    use: `Sledgehammer strikes: aim the hammer head at "<id>.top". Tire flip: pin "hand" to "<id>.bottom" (fingers under the near edge) and keyframe the tire's "rotation" [pitch, 0, 0] about its far edge, or "position" as it rises. Box jumps or step-ups: "foot" to "<id>.top".`,
    params: { radius: oe(0.65, [0.45, 0.9], "outer radius"), height: oe(0.3, [0.2, 0.45], "thickness lying flat") },
    build(i, e) {
      const t = i.radius, n = i.height;
      e.part("tire").color(ve).lathe([0, 0, 0], [0, n, 0], [[0, t * 0.55], [0, t - 0.05], [0.04, t], [n - 0.04, t], [n, t - 0.05], [n, t * 0.55], [n - 0.03, t * 0.5], [0.03, t * 0.5], [0, t * 0.55]], 48, !0), e.anchor("top", [0, n, -t * 0.75], { normal: [0, 1, 0], doc: "top of the near side of the tire" }), e.anchor("bottom_l", [0.18, 0.02, -t], { axis: [1, 0, 0], radius: 0.02, palm: [0, -1, 0], doc: "fingers under the near edge, left" }), e.anchor("bottom_r", [-0.18, 0.02, -t], { axis: [1, 0, 0], radius: 0.02, palm: [0, -1, 0], doc: "fingers under the near edge, right" });
    }
  },
  vertical_pole: {
    doc: "Floor-to-ceiling pole (or the upright of a rack). Origin on the floor at the pole.",
    use: 'Pin "hand" to "<id>.low", "<id>.mid" or "<id>.high" (grips round the pole; "anchor": true when the body hangs from it, as in a human flag). Stretches: hold it for balance.',
    params: { height: oe(2.6, [2.2, 3.2], "height") },
    build(i, e) {
      e.part("pole").color(Le).cyl([0, 0, 0], [0, i.height, 0], 0.025).color(Q).cyl([0, 0, 0], [0, 0.02, 0], 0.12);
      for (const [t, n] of [["low", 0.9], ["mid", 1.3], ["high", 1.9]]) e.anchor(t, [0, n, 0], { axis: [0, 1, 0], radius: 0.025, doc: `grip round the pole at ${n} m` });
    }
  },
  elliptical: {
    doc: "Elliptical trainer. Origin on the floor under the middle of the pedals; the user faces +Z. The pedals ride on a crank and stay level; the handlebars are fixed.",
    use: 'Pin "foot" (orientation "flat") to "<id>.pedal", "hand" to "<id>.grip" (moving-arm handles drawn fixed) or "<id>.rail". Keyframe "crank" (360 per stride) with ease "linear".',
    params: {},
    build(i, e) {
      e.part("frame").color(Q).box([0, 0.04, 0.3], [0.55, 0.08, 1.6]).tube([[0, 0.08, 0.75 + 0.1], [0, 1.25, 0.95]], 0.035).color("screen").box([0, 1.3, 0.95], [0.3, 0.2, 0.05]).color(Q).cyl([-0.06, 0.42, 0.75], [0.06, 0.42, 0.75], 0.17, 28);
      for (const [o, s] of [["l", 1], ["r", -1]])
        e.color(Q).tube([[s * 0.08, 1.05, 0.92], [s * 0.24, 1.1, 0.75], [s * 0.26, 1.5, 0.62]], 0.022).color(ve).cyl([s * 0.26, 1.2, 0.68], [s * 0.26, 1.45, 0.63], 0.026), e.anchor("grip_" + o, [s * 0.26, 1.3, 0.66], { axis: [0, 0.98, -0.2], radius: 0.026, doc: "arm handle" }), e.anchor("rail_" + o, [s * 0.16, 1.07, 0.85], { axis: [1, 0, 0], radius: 0.022, doc: "fixed handlebar" });
      e.dof("crank", [-36e3, 36e3], 0, "deg", "crank rotation; 360 per stride"), e.part("crank", { joint: { type: "hinge", origin: [0, 0.42, 0.75], axis: [1, 0, 0], dof: "crank", factor: 1 } }).color(Le).tube([[0.1, 0.42, 0.75], [0.1, 0.42 + 0.12, 0.75]], 0.015).tube([[-0.1, 0.42, 0.75], [-0.1, 0.42 - 0.12, 0.75]], 0.015);
      for (const [o, s, r] of [["l", 1, 0.12], ["r", -1, -0.12]]) {
        const a = [s * 0.13, 0.42 + r, 0.75];
        e.part("pedal_" + o, { parent: "crank", joint: { type: "hinge", origin: a, axis: [1, 0, 0], dof: "crank", factor: -1 } }).color(Q).tube([a, [a[0], a[1] - 0.2, a[2] - 0.5]], 0.02).color(ve).box([a[0], a[1] - 0.2, a[2] - 0.62], [0.14, 0.03, 0.34]), e.anchor("pedal_" + o, [a[0], a[1] - 0.18, a[2] - 0.6], { normal: [0, 1, 0], doc: "foot pedal, stays level" });
      }
    }
  },
  stepmill: {
    doc: "Stepmill (stair climber): a short revolving staircase with handrails. Origin on the floor in front of the bottom step; the user faces +Z, climbing.",
    use: 'Climb in place: alternate "foot" pins (orientation "flat") between "<id>.step_low" and "<id>.step_high" over the stride and keep "root" at the same height; "hand" to "<id>.rail". The steps are drawn still.',
    params: { step_height: oe(0.2, [0.15, 0.25], "rise of a step") },
    build(i, e) {
      const t = i.step_height;
      e.part("frame").color(Q).box([0, 0.06, 0.55], [0.8, 0.12, 1.3]);
      for (let n = 0; n < 4; n++) e.color(ve).box([0, 0.12 + t * (n + 1) - 0.02, 0.1 + n * 0.26], [0.6, 0.04, 0.26]).color(Q).box([0, 0.12 + t * (n + 0.5), 0.1 + n * 0.26 - 0.12], [0.6, t, 0.02]);
      for (const [n, o] of [["l", 1], ["r", -1]])
        e.color(Q).tube([[o * 0.38, 0.12, 1.1], [o * 0.38, 1.25, 0.9], [o * 0.38, 1.25, 0.1]], 0.022), e.anchor("rail_" + n, [o * 0.38, 1.25, 0.45], { axis: [0, 0, 1], radius: 0.022, doc: "side handrail" });
      e.anchor("step_low", [0, 0.12 + t, 0.12], { normal: [0, 1, 0], doc: "the step the trailing foot is on" }), e.anchor("step_high", [0, 0.12 + 2 * t, 0.36], { normal: [0, 1, 0], doc: "the step the leading foot lands on" });
    }
  },
  ski_erg: {
    doc: "Ski ergometer: a tall column with two handles on cords from the top and a floor platform. Origin on the platform where the user stands, facing +Z.",
    use: '"held_by": "hands": each handle follows its own hand and its cord redraws from the top (double-pole pulls: hip hinge and arms drive down together).',
    params: { height: oe(2.1, [1.9, 2.3], "height of the pulleys") },
    build(i, e) {
      const t = i.height;
      e.part("frame").color(Q).box([0, 0.03, 0.15], [0.7, 0.06, 0.9]).box([0, t / 2, 0.5], [0.12, t, 0.1]).lathe([-0.1, t - 0.4, 0.42], [0.1, t - 0.4, 0.42], [[0, 0.02], [0, 0.17], [0.2, 0.17], [0.2, 0.02]], 32);
      for (const [n, o] of [["l", 1], ["r", -1]])
        e.color(Le).sphere([o * 0.12, t, 0.45], 0.025), e.anchor("pulley_" + n, [o * 0.12, t, 0.45], {});
      for (const [n, o] of [["l", 1], ["r", -1]]) {
        const s = [o * 0.15, t - 0.45, 0.35];
        e.part("handle_" + n, { held: n }).color(ve).cyl([s[0], s[1] - 0.08, s[2]], [s[0], s[1] + 0.08, s[2]], 0.018), e.anchor("grip_" + n, s, { axis: [0, 1, 0], radius: 0.018, palm: [0, 0, -1], doc: "upright handle" }), e.anchor("attach_" + n, [s[0], s[1] + 0.08, s[2]], {});
      }
      e.part("cord_l", { cable: { from: "pulley_l", to: "attach_l", radius: 4e-3 } }), e.part("cord_r", { cable: { from: "pulley_r", to: "attach_r", radius: 4e-3 } }), e.grip("grip", 2, "a handle in each hand");
    }
  },
  upper_body_ergometer: {
    doc: 'Upper body ergometer (arm bike): a hand crank at chest height on a column. Origin on the floor where the user stands (or sits on a "chair"), facing +Z.',
    use: 'Pin "hand" to "<id>.handle" and keyframe "crank" (360 per turn, ease "linear"); the handles turn with the crank. Seated: add a "chair" behind and lower "height".',
    params: { height: oe(1.15, [0.8, 1.4], "height of the crank axle"), distance: oe(0.55, [0.4, 0.8], "how far in front of the user the axle is") },
    build(i, e) {
      const t = i.height, n = i.distance;
      e.part("frame").color(Q).box([0, 0.03, n + 0.15], [0.6, 0.06, 0.6]).box([0, t / 2, n + 0.2], [0.1, t, 0.1]).box([0, t, n + 0.1], [0.24, 0.24, 0.2]), e.dof("crank", [-36e3, 36e3], 0, "deg", "crank rotation"), e.part("crank", { joint: { type: "hinge", origin: [0, t, n], axis: [1, 0, 0], dof: "crank", factor: 1 } }).color(Le).cyl([-0.2, t, n], [0.2, t, n], 0.015).tube([[0.2, t, n], [0.2, t + 0.17, n]], 0.014).tube([[-0.2, t, n], [-0.2, t - 0.17, n]], 0.014);
      for (const [o, s, r] of [["l", 1, 0.17], ["r", -1, -0.17]]) {
        const a = [s * 0.24, t + r, n];
        e.part("handle_" + o, { parent: "crank", joint: { type: "hinge", origin: a, axis: [1, 0, 0], dof: "crank", factor: -1 } }).color(ve).cyl([s * 0.2, a[1], n], [s * 0.3, a[1], n], 0.02), e.anchor("handle_" + o, a, { axis: [1, 0, 0], radius: 0.02, doc: "crank handle, stays level" });
      }
    }
  }
});
const Bl = (i) => L.mul(L.mul(L.rotY((i?.[1] ?? 0) * se), L.rotX((i?.[0] ?? 0) * se)), L.rotZ((i?.[2] ?? 0) * se));
Object.assign(Bi, {
  clubbell: {
    doc: "Clubbell (Indian club): a long narrow handle along +Y swelling to a heavy head at the top. Origin at the bottom of the handle.",
    use: '"held_by": "hand_l" / "hand_r" ("grip": "handle", a hand at the knob end: mills, swings, arm casts) or "hands" ("grip": "grip", hands stacked: two-hand swings, shield casts).',
    params: { kg: oe(10, [4, 20], "weight; sets the head size"), length: oe(0.6, [0.45, 0.75], "length") },
    build(i, e) {
      const t = i.length, n = 0.045 + 3e-3 * i.kg, o = [[0, 0.022], [0.012, 0.03], [0.02, 0.019], [0.2, 0.021], [t * 0.5, n * 0.7], [t * 0.8, n], [t * 0.95, n * 0.75], [t, 0.02], [t, 0]];
      e.part("club", { held: !0 }).color(Q).lathe([0, 0, 0], [0, 1, 0], o, 28, !0).color(Zt).lathe([0, t * 0.3, 0], [0, 1, 0], [[0, n * 0.45 + 1e-3], [0.01, n * 0.47 + 1e-3]], 28), e.anchor("handle", [0, 0.06, 0], { axis: [0, 1, 0], radius: 0.02, palm: [0, 0, -1], doc: "one hand just above the knob" }), e.anchor("grip_l", [0, 0.05, 0], { axis: [0, 1, 0], radius: 0.02, doc: "bottom hand" }), e.anchor("grip_r", [0, 0.13, 0], { axis: [0, 1, 0], radius: 0.02, doc: "top hand" }), e.grip("handle", 1, "one hand at the knob end").grip("grip", 2, "hands stacked on the handle");
    }
  },
  jump_rope: {
    doc: 'Jump rope: a handle in each hand and the rope looping round the body; "turn" swings the loop round the hands (0 = the rope on the floor in front of the feet).',
    use: '"held_by": "hands" (each handle follows its own hand). Keyframe "turn" 360 per jump with ease "linear", the feet leaving the floor as the rope passes under them (turn about 330 to 30).',
    params: { length: oe(1, [0.8, 1.3], "how far the loop reaches from the hands") },
    build(i, e) {
      for (const [o, s] of [["l", 1], ["r", -1]]) {
        const r = [s * 0.28, 0.95, 0.12];
        e.part("handle_" + o, { held: o }).color(ve).cyl([r[0], r[1] - 0.08, r[2]], [r[0], r[1] + 0.08, r[2]], 0.016).color(Zt).cyl([r[0], r[1] - 0.085, r[2]], [r[0], r[1] - 0.08, r[2]], 0.018), e.anchor("grip_" + o, r, { axis: [0, 1, 0], radius: 0.016, palm: [0, 0, -1], doc: "handle" }), e.anchor("attach_" + o, [r[0], r[1] - 0.09, r[2]], {});
      }
      e.dof("turn", [-36e3, 36e3], 0, "deg", "how far the rope has turned round; 360 per jump"), e.part("loop", { joint: { type: "hinge", origin: [0, 0.95, 0.05], axis: [1, 0, 0], dof: "turn", factor: -1 } });
      const t = 0.95 - i.length * 0.93, n = 0.05 + i.length * 0.25;
      e.color("rope").cyl([0.12, t, n], [-0.12, t, n], 4e-3, 8);
      for (const [o, s] of [["l", 0.12], ["m", 0], ["r", -0.12]]) e.anchor("bottom_" + o, [s, t, n], {});
      e.part("rope_1", { cable: { from: "attach_l", to: "bottom_l", radius: 4e-3, mat: "rope" } }), e.part("rope_3", { cable: { from: "bottom_r", to: "attach_r", radius: 4e-3, mat: "rope" } }), e.grip("grip", 2, "a handle in each hand");
    }
  },
  loop_band: {
    doc: "Loop (mini) band: a short flat band loop stretched between two body parts or two hands. Its two ends each follow their own side.",
    use: 'Round the knees or ankles (lateral band walks, clamshells, glute bridges with abduction): "held_by": "knees" or "ankles"; the band stretches between them. Between the hands (pull-aparts, presses): "held_by": "hands". Tension is not simulated.',
    params: {},
    build(i, e) {
      for (const [t, n] of [["l", 1], ["r", -1]]) {
        const o = [n * 0.12, 0.45, 0];
        e.part("end_" + t, { held: t }).color("band");
        for (let s = 0; s < 10; s++) {
          const r = -Math.PI / 2 + (s + 0.5) * Math.PI / 10;
          e.push(o, [0, n > 0 ? 90 - r * 180 / Math.PI : -90 + r * 180 / Math.PI, 0]).box([0, 0, 0.062], [0.021, 0.05, 6e-3], 2e-3).pop();
        }
        e.anchor("grip_" + t, o, { axis: [0, 1, 0], palm: [-n, 0, 0], follow: "position", doc: "this side of the loop" }), e.anchor("front_" + t, [o[0], o[1], o[2] + 0.062], {}), e.anchor("back_" + t, [o[0], o[1], o[2] - 0.062], {});
      }
      e.part("strand_front", { cable: { from: "front_l", to: "front_r", radius: 8e-3, mat: "band" } }), e.part("strand_back", { cable: { from: "back_l", to: "back_r", radius: 8e-3, mat: "band" } }), e.grip("grip", 2, "a side of the loop on each hand, knee or ankle");
    }
  },
  leverage_machine: {
    doc: 'Plate-loaded lever machine (iso-lateral style): a seat, a back pad and two lever arms with handles that swing forward from a pivot behind the user. Stands for the many "leverage machine" exercises whose own machine the engine does not draw: press, row (with "pull": 1) and the like.',
    use: 'Pin "seat" to "<id>.seat", "upper_back" to "<id>.back", "hand" to "<id>.grip". Keyframe "angle", or add "mounted_on": "hand_l" so the arms follow the hands. For a seated row set "pull": 1 (the user faces the chest pad, the handles come toward the body).',
    params: { seat_height: oe(0.46, [0.36, 0.56], "seat height"), handle_height: oe(0.5, [0.3, 0.9], "height of the handles above the seat"), pull: oe(0, [0, 1], "1 = row: chest pad instead of back pad, the handles pulled toward the body") },
    build(i, e) {
      const t = i.seat_height, n = i.pull >= 0.5, o = t + i.handle_height;
      e.part("frame").color(Q).box([0, 0.03, 0.1], [0.9, 0.06, 1.3]).box([0, (t - 0.09) / 2, 0], [0.1, t - 0.09, 0.1]).box([0, 1, -0.45], [0.1, 2, 0.1]).box([0, 1.95, -0.1], [0.08, 0.08, 0.8]), n ? (e.color(yt).box([0, t - 0.03, 0], [0.34, 0.06, 0.32]).box([0, t + 0.42, 0.3], [0.34, 0.42, 0.07]), e.anchor("seat", [0, t, -0.02], { normal: [0, 1, 0], doc: "seat" }), e.anchor("chest", [0, t + 0.42, 0.26], { normal: [0, 0, -1], slide: !0, doc: 'chest pad (pin "chest")' })) : hi(e, { seatH: t, backAngle: 84, backLen: 0.72 }), e.dof("angle", [0, 70], 0, "deg", "how far the levers have swung from the start");
      const s = [0, 1.9, n ? 0.75 : -0.35];
      for (const [r, a] of [["l", 1], ["r", -1]]) {
        const l = [a * 0.3, o, n ? 0.62 : 0.2];
        e.part("arm_" + r, { joint: { type: "hinge", origin: s, axis: [1, 0, 0], dof: "angle", factor: n ? 1 : -1 } }), e.color(Q).tube([[a * 0.1, s[1], s[2]], [a * 0.3, s[1] - 0.05, s[2]], [l[0], l[1] + 0.05, l[2]]], 0.025).color(Le).cyl([a * 0.42, s[1] - 0.4, (s[2] + l[2]) / 2], [a * 0.6, s[1] - 0.4, (s[2] + l[2]) / 2], 0.025), Bt(e, a * 0.44, 1, 0.2), e.color(ve).cyl([l[0], l[1] - 0.08, l[2]], [l[0], l[1] + 0.08, l[2]], 0.02), e.anchor("grip_" + r, l, { axis: [0, 1, 0], radius: 0.02, doc: "vertical handle on the lever" });
      }
      e.rider("angle", "grip_l");
    }
  }
});
const Oi = { hands: ["hand_l", "hand_r"], knees: ["knee_l", "knee_r"], ankles: ["ankle_l", "ankle_r"], feet: ["foot_l", "foot_r"] };
class Zc {
  constructor(e, t = [], n = "equipment") {
    this.id = e.id, this.type = e.type, this.spec = e;
    const o = new Bc();
    if (e.type === "custom") {
      const { spec: r, error: a } = Km(e.params?.spec), l = a ? [a] : Jm(r, pi);
      if (l.length) {
        for (const c of l) t.push(`${n} (custom equipment): ${c}`);
        this.ok = !1;
        return;
      }
      this.params = { spec: typeof e.params.spec == "string" ? e.params.spec : r.name ?? "inline" }, this.customDoc = r.doc ?? "", Qm(r, o, pn);
    } else {
      const r = Bi[e.type];
      if (!r) {
        t.push(`${n}: unknown equipment type "${e.type}" (valid: ${Object.keys(Bi).join(", ")}, or "custom" with "params": { "spec": ... })`), this.ok = !1;
        return;
      }
      this.params = {};
      for (const [a, l] of Object.entries(r.params)) this.params[a] = l.default;
      for (const [a, l] of Object.entries(e.params || {})) {
        const c = r.params[a];
        if (!c) {
          t.push(`${n}: "${e.type}" has no parameter "${a}" (valid: ${Object.keys(r.params).join(", ") || "none"})`);
          continue;
        }
        if (c.options ? !c.options.includes(l) : typeof l != "number") {
          t.push(`${n}: parameter "${a}" must be ${c.options ? "one of " + c.options.join(", ") : "a number"}`);
          continue;
        }
        this.params[a] = c.options ? l : Math.min(c.range[1], Math.max(c.range[0], l));
      }
      r.build(this.params, o);
    }
    sg(o), this.couplings = o.couplings ?? null, this.coupleRest = null, this.coupleOff = /* @__PURE__ */ new Set(), this.parts = o.parts.map((r) => ({ ...Kc(r), name: r.name, joint: r.joint, held: r.held, cable: r.cable, parent: r.parent, parentIndex: r.parent ? o.parts.findIndex((a) => a.name === r.parent) : -1 })), this.cableParts = [];
    for (let r = 0, a = this.parts.length; r < a; r++) {
      const l = this.parts[r].cable;
      if (!l || !ag.has(l.mat ?? ci)) continue;
      const c = [];
      for (let h = 1; h < lg; h++)
        c.push(this.parts.length), this.parts.push({ ...this.parts[r], name: `${this.parts[r].name}~${h}`, cable: { ...l, extraOf: r }, parent: null, parentIndex: -1, joint: null, held: !1 });
      this.cableParts.push({ part: r, extras: c });
    }
    this.anchors = o.anchors, this.dofs = o.dofs, this.ok = !0, this.aim = (e.type === "custom" ? null : Bi[e.type].aim) ?? null, this.ride = o.ride ?? null, this.riding = this.ride ? this.parts.map((r) => {
      for (let a = r; a; a = this.parts[a.parentIndex]) if (a.joint?.dof === this.ride.dof) return !0;
      return !1;
    }) : null, this.heldPart = this.parts.findIndex((r) => r.held), this.split = this.parts.some((r) => r.held === "l") && this.parts.some((r) => r.held === "r"), this.gripModes = o.grips, this.heldBy = e.held_by ?? null, this.mount = e.mounted_on ? typeof e.mounted_on == "string" ? { effector: e.mounted_on } : e.mounted_on : null, this.grip = null, this.gripPair = null, this.gripOne = null, this.driven = /* @__PURE__ */ new Set();
    const s = this.gripOptions();
    if (e.grip !== void 0 && !this.heldBy && t.push(`${n}: "grip" only applies to a piece that is held ("held_by")`), this.heldBy && this.heldPart < 0) t.push(`${n}: "${e.type}" cannot be held (no hand-held part); place it with "position" instead`);
    else if (Oi[this.heldBy]) {
      const r = e.grip ?? (s.two.includes("grip") ? "grip" : s.two[0]);
      if (this.heldBy !== "hands" && !this.split && t.push(`${n}: "held_by": "${this.heldBy}" needs a piece with a part for each side (a loop band); hold this one with "hands" or one body part`), !r || !s.two.includes(r)) t.push(`${n}: "${e.type}" has no two-handed grip ${r ? `"${r}"` : ""} (two-handed: ${s.two.join(", ") || "none"}; one-handed: ${s.one.join(", ") || "none"})`);
      else {
        this.grip = r, this.gripPair = [r + "_l", r + "_r"];
        for (const a of this.gripPair) this.driven.add(this.anchors[a].part);
      }
    } else if (this.heldBy) {
      const r = this.heldBy.match(/_([lr])$/)?.[1], a = e.grip ?? (s.one.includes("handle") ? "handle" : s.one.includes("grip") ? "grip" : s.one[0]), l = a ? this.anchors[a] && this.parts[this.anchors[a].part].held ? a : r && this.anchors[`${a}_${r}`] ? `${a}_${r}` : this.anchors[a + "_l"] && !this.split ? a + "_l" : null : null;
      !l || !this.parts[this.anchors[l].part].held ? t.push(`${n}: "${e.type}" has no one-handed grip ${a ? `"${a}"` : ""} for ${this.heldBy} (one-handed: ${s.one.join(", ") || "none"}; two-handed: ${s.two.join(", ") || "none"})`) : (this.grip = a, this.gripOne = l, this.driven.add(this.anchors[l].part));
    }
  }
  /**
   * Held in both hands with the palms facing each other (trap bar handles, kettlebell horns, the rim of a plate, a
   * V-bar): the palms' average direction says nothing about how the piece is turned, so it keeps its own up (the +Y of
   * the piece as built) pointing up, turned only about the line between the hands.
   */
  neutralGrip() {
    if (!this.gripPair) return !1;
    const e = this.anchors[this.gripPair[0]], t = this.anchors[this.gripPair[1]];
    return !!e.palm && Math.abs(x.dot(x.norm(e.palm), x.norm(x.sub(e.pos, t.pos)))) > 0.7;
  }
  /** The ways this piece can be held: names usable as "grip" with "held_by": "hands" (two) or a single body part (one). */
  gripOptions() {
    const e = (s) => {
      const r = this.anchors[s];
      return !!r && !!this.parts[r.part].held && (!!r.axis || !!r.palm);
    }, t = (s) => e(s + "_l") && e(s + "_r"), n = /* @__PURE__ */ new Set(), o = /* @__PURE__ */ new Set();
    for (const s of Object.keys(this.anchors)) {
      const r = s.replace(/_[lr]$/, "");
      r !== s && t(r) ? (n.add(r), this.split && o.add(r)) : r === s && e(s) && o.add(s);
    }
    for (const [s, r] of Object.entries(this.gripModes))
      (r.hands === 2 ? this.anchors[s + "_l"] && this.anchors[s + "_r"] : this.anchors[s] || this.anchors[s + "_l"]) && (r.hands === 2 ? n : o).add(s);
    return { two: [...n], one: [...o] };
  }
  /** Is this anchor moved by the body (held or body-mounted)? Pins to such anchors are solved after the body is placed. */
  bodyDriven(e) {
    const t = this.anchors[e];
    return this.mount && this.ride ? !!t && this.riding[t.part] : !!this.mount || !!this.heldBy && !!t && this.driven.has(t.part);
  }
  baseState() {
    const e = { position: (this.spec.position ?? [0, 0, 0]).slice(), rotation: this.spec.rotation ? this.spec.rotation.slice() : [0, this.spec.yaw ?? 0, 0], dofs: {} };
    for (const [t, n] of Object.entries(this.dofs)) e.dofs[t] = this.spec.dofs?.[t] ?? n.default;
    return e;
  }
  /**
   * World transforms of all parts and world anchors.
   * st: { position, rotation:[x,y,z] deg, dofs }.  holders: { hands:[L,R] | hand: eff, mount: eff } with eff = { pos, R } from rig.effector, or null.
   */
  evaluate(e, t = null) {
    const n = this._eval(e, t);
    if (!this.couplings || (n.src = this.couplings.map((a) => {
      if (a.from.cable) {
        const l = this.parts.find((d) => d.name === a.from.cable)?.cable, c = l && n.anchors[l.from]?.pos, h = l && n.anchors[l.to]?.pos;
        return c && h ? x.len(x.sub(h, c)) : 0;
      }
      return n.dofs[a.from.dof] ?? 0;
    }), !this.coupleRest)) return n;
    const o = { ...n.dofs };
    let s = !1;
    if (this.couplings.forEach((a, l) => {
      if (this.coupleOff.has(a.dof)) return;
      const c = this.dofs[a.dof];
      o[a.dof] = Math.min(c.range[1], Math.max(c.range[0], (n.src[l] - this.coupleRest[l]) * a.factor)), s = !0;
    }), !s) return n;
    const r = this._eval({ ...e, dofs: o }, t);
    return r.src = n.src, r;
  }
  _eval(e, t) {
    let n = Bl(e.rotation), o = e.position;
    if (t?.mount && this.ride) {
      const h = t.mount, d = this.anchors[this.ride.anchor], u = this.parts[d.part].joint, m = this.dofs[this.ride.dof], _ = L.vec(L.T(n), x.sub(x.add(h.pos, L.vec(h.R, this.mount.offset ?? [0, 0, 0])), o));
      let g;
      if (u.type === "slide") g = x.dot(x.sub(_, d.pos), u.axis);
      else {
        const p = (v) => {
          const b = x.sub(v, u.origin);
          return x.sub(b, x.scale(u.axis, x.dot(b, u.axis)));
        }, f = p(d.pos), y = p(_);
        if (g = Math.atan2(x.dot(x.cross(f, y), u.axis), x.dot(f, y)) / se, this.ride.along) {
          const v = this.ride.along, b = x.dot(f, v), A = x.dot(x.cross(u.axis, f), v), E = Math.hypot(b, A);
          if (E > 1e-9) {
            const T = Math.atan2(A, b) / se, C = Math.acos(Math.min(1, Math.max(-1, x.dot(x.sub(_, u.origin), v) / E))) / se;
            g = Math.abs(T + C - g) < Math.abs(T - C - g) ? T + C : T - C;
          }
        }
      }
      g = (g + this.ride.offset) / (u.factor ?? 1), e = { ...e, dofs: { ...e.dofs, [this.ride.dof]: Math.min(m.range[1], Math.max(m.range[0], g)) } };
    } else if (t?.mount) {
      const h = t.mount, d = this.mount.offset ?? [0, 0, 0];
      n = L.mul(h.R, Bl(this.mount.rotation)), o = x.add(h.pos, L.vec(h.R, d));
    }
    const s = [], r = this.parts.length;
    for (let h = 0; h < r; h++) {
      const d = this.parts[h];
      let u = { M: L.I(), t: [0, 0, 0] };
      if (d.joint) {
        const g = (e.dofs[d.joint.dof] ?? 0) * (d.joint.factor ?? 1);
        d.joint.type === "slide" ? u.t = x.scale(d.joint.axis, g) : (u.M = L.axisAngle(d.joint.axis, g * se), u.t = x.sub(d.joint.origin, L.vec(u.M, d.joint.origin)));
      }
      const m = d.parentIndex >= 0 ? s[d.parentIndex].local : { M: L.I(), t: [0, 0, 0] }, _ = { M: L.mul(m.M, u.M), t: x.add(L.vec(m.M, u.t), m.t) };
      s.push({ local: _, M: L.mul(n, _.M), t: x.add(L.vec(n, _.t), o) });
    }
    const a = (h, d) => {
      if (d.positionOnly) {
        const f = s[d.part];
        f.M = n, f.t = x.sub(h.pos, L.vec(n, d.pos));
        return;
      }
      const u = s[d.part], m = d.axis ?? [1, 0, 0], _ = x.scale(d.palm ?? [0, 0, -1], -1);
      let g = x.sub(_, x.scale(m, x.dot(_, m)));
      g = x.len(g) > 1e-6 ? x.norm(g) : x.norm(x.cross(m, Math.abs(m[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
      const p = L.fromCols(m, x.cross(g, m), g);
      u.M = L.mul(h.R, L.T(p)), u.t = x.sub(x.add(h.pos, x.scale(L.col(h.R, 2), d.radius)), L.vec(u.M, d.pos));
    };
    if (t && this.heldPart >= 0 && t.hands && this.gripPair && this.split)
      a(t.hands[0], this.anchors[this.gripPair[0]]), a(t.hands[1], this.anchors[this.gripPair[1]]);
    else if (t && this.heldPart >= 0 && t.hand && this.gripOne) a(t.hand, this.anchors[this.gripOne]);
    else if (t && this.heldPart >= 0 && t.hands && this.gripPair) {
      const h = this.anchors[this.gripPair[0]], d = this.anchors[this.gripPair[1]], u = s[h.part];
      {
        const [m, _] = t.hands, g = x.add(m.pos, x.scale(L.col(m.R, 2), h.radius)), p = x.add(_.pos, x.scale(L.col(_.R, 2), d.radius)), f = h.up ?? (this.neutralGrip() ? [0, 1, 0] : null), y = x.norm(x.sub(g, p)), v = f ? [0, 1, 0] : x.add(L.col(m.R, 2), L.col(_.R, 2));
        let b = x.sub(v, x.scale(y, x.dot(v, y)));
        b = x.len(b) > 1e-6 ? x.norm(b) : x.norm(x.cross(y, [0, 1, 0]));
        const A = x.norm(x.sub(h.pos, d.pos)), E = f ?? x.scale(h.palm ?? [0, 0, 1], -1);
        let T = x.sub(E, x.scale(A, x.dot(E, A)));
        T = x.len(T) > 1e-6 ? x.norm(T) : [0, 1, 0];
        let C = L.fromCols(y, x.cross(b, y), b), S = L.fromCols(A, x.cross(T, A), T);
        const M = this.parts.find((D) => D.cable && D.cable.extraOf == null && this.anchors[D.cable.to]?.part === h.part);
        if (M) {
          const D = this.anchors[M.cable.from], W = s[D.part], k = x.add(L.vec(W.M, D.pos), W.t), q = (F, ie) => x.sub(F, x.scale(ie, x.dot(F, ie))), ne = q(x.sub(this.anchors[M.cable.to].pos, x.lerp(h.pos, d.pos, 0.5)), A), O = q(x.sub(k, x.lerp(g, p, 0.5)), y);
          let $ = O;
          if (h.axis && Math.abs(x.dot(x.norm(h.axis), A)) < 0.7) {
            const F = L.col(m.R, 0), ie = L.col(_.R, 0), pe = x.dot(F, ie) < 0 ? x.scale(ie, -1) : ie, ee = q(x.add(F, pe), y);
            x.len(ee) > 0.3 && (this._ropeSide ??= x.dot(ee, O) < 0 ? -1 : 1, $ = x.scale(ee, this._ropeSide));
          }
          if (x.len(ne) > 1e-3 && x.len($) > 1e-3) {
            const F = x.norm(ne), ie = x.norm($);
            C = L.fromCols(y, ie, x.cross(y, ie)), S = L.fromCols(A, F, x.cross(A, F));
          }
        }
        u.M = L.mul(C, L.T(S)), u.t = x.sub(x.lerp(g, p, 0.5), L.vec(u.M, x.lerp(h.pos, d.pos, 0.5)));
      }
    }
    if (t && this.aim && this.heldPart >= 0 && (t.hand || t.hands) && (this.gripOne || this.gripPair)) {
      const h = s[this.heldPart], d = this.anchors[this.aim.anchor], u = s[d.part], m = this.gripOne ? this.anchors[this.gripOne].pos : x.lerp(this.anchors[this.gripPair[0]].pos, this.anchors[this.gripPair[1]].pos, 0.5), _ = x.add(L.vec(h.M, m), h.t), g = x.add(L.vec(u.M, d.pos), u.t), p = this.anchors[this.gripOne ?? this.gripPair[0]].axis ?? this.aim.axis, f = x.norm(L.vec(h.M, p)), y = x.sub(g, _), v = x.len(y);
      if (v > 1e-6) {
        const b = x.scale(y, 1 / v), A = x.cross(f, b), E = x.len(A), T = x.dot(f, b);
        if (E > 1e-9 || T < 0) {
          const C = E > 1e-9 ? L.axisAngle(x.scale(A, 1 / E), Math.atan2(E, T)) : L.axisAngle(x.norm(x.cross(f, Math.abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), Math.PI);
          h.M = L.mul(C, h.M), h.t = x.sub(_, L.vec(h.M, m));
        }
      }
    }
    const l = {};
    for (const [h, d] of Object.entries(this.anchors)) {
      const u = s[d.part], m = { pos: x.add(L.vec(u.M, d.pos), u.t), radius: d.radius };
      d.axis && (m.axis = L.vec(u.M, d.axis)), d.normal && (m.normal = L.vec(u.M, d.normal)), d.slide && (m.slide = !0), l[h] = m;
    }
    const c = [];
    for (let h = 0; h < r; h++) {
      const d = this.parts[h].cable;
      if (!d || d.extraOf != null) continue;
      const u = l[d.from].pos, m = l[d.to].pos, _ = this.cableParts.find((p) => p.part === h), g = { part: h, extras: _?.extras ?? [], a: u, b: m, radius: d.radius, bend: 0, around: null };
      Jc(s, g, [u, m]), _ && c.push(g);
    }
    return { mats: s, anchors: l, dofs: e.dofs, cables: c };
  }
}
function Kc(i) {
  const e = new Uint8Array(i.mats), t = new Float32Array(i.mats.length * 3);
  return i.mats.forEach((n, o) => t.set(pi[pa[n]].color, o * 3)), { positions: new Float32Array(i.pos), normals: new Float32Array(i.nrm), indices: new Uint32Array(i.idx), triMats: e, triColors: t, ...i.held ? { collision: new Float32Array(i.col) } : {} };
}
const ag = /* @__PURE__ */ new Set([ci, "band", "rope", "strap"]), lg = 6;
function Jc(i, e, t) {
  const n = [e.part, ...e.extras], o = e.radius, s = t[t.length - 1];
  for (let r = 0; r < n.length; r++) {
    const a = r + 1 < t.length ? t[r] : s, l = r + 1 < t.length ? r === n.length - 1 ? s : t[r + 1] : s;
    let c = x.sub(l, a), h = x.len(c);
    h < 1e-6 && (c = [0, 1e-6, 0], h = 1e-6);
    const d = x.scale(c, 1 / h), u = x.norm(x.cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), m = x.cross(u, d);
    i[n[r]].M = L.fromCols(x.scale(u, o), c, x.scale(m, o)), i[n[r]].t = a;
  }
}
const ir = {};
function Qc(i = ci) {
  if (!ir[i]) {
    const e = new Bc();
    e.part("c").color(i).cyl([0, 0, 0], [0, 1, 0], 1, i === ci ? 6 : 10), ir[i] = Kc(e.parts[0]);
  }
  return ir[i];
}
Zc.cableGeometry = Qc();
function So(i) {
  return i.cable ? Qc(i.cable.mat) : i;
}
function Gi(i, e, t) {
  const n = So(i), o = n.positions, s = e.M, r = e.t, a = o.length;
  t = t ?? new Float32Array(a);
  for (let l = 0; l < a; l += 3) {
    const c = o[l], h = o[l + 1], d = o[l + 2];
    t[l] = s[0] * c + s[1] * h + s[2] * d + r[0], t[l + 1] = s[3] * c + s[4] * h + s[5] * d + r[1], t[l + 2] = s[6] * c + s[7] * h + s[8] * d + r[2];
  }
  return t;
}
const Et = 0.03, e0 = (i, e, t) => (Math.floor(i / Et) + 512) * 1048576 + (Math.floor(e / Et) + 512) * 1024 + (Math.floor(t / Et) + 512);
function or(i, e = () => !0) {
  const t = [], n = /* @__PURE__ */ new Map();
  return i.eq.parts.forEach((o, s) => {
    if (!e(o)) return;
    const r = So(o), a = Gi(o, i.mats[s]), l = r.indices;
    for (let c = 0; c < l.length; c += 3) {
      const h = [a[l[c] * 3], a[l[c] * 3 + 1], a[l[c] * 3 + 2]], d = [a[l[c + 1] * 3], a[l[c + 1] * 3 + 1], a[l[c + 1] * 3 + 2]], u = [a[l[c + 2] * 3], a[l[c + 2] * 3 + 1], a[l[c + 2] * 3 + 2]], m = [d[0] - h[0], d[1] - h[1], d[2] - h[2]], _ = [u[0] - h[0], u[1] - h[1], u[2] - h[2]], g = [m[1] * _[2] - m[2] * _[1], m[2] * _[0] - m[0] * _[2], m[0] * _[1] - m[1] * _[0]], p = Math.hypot(...g);
      if (p < 1e-12) continue;
      const f = t.length;
      t.push({ a: h, b: d, c: u, n: g.map((b) => b / p), part: o.name ?? s });
      const y = [0, 1, 2].map((b) => Math.min(h[b], d[b], u[b])), v = [0, 1, 2].map((b) => Math.max(h[b], d[b], u[b]));
      for (let b = Math.floor(y[0] / Et); b <= Math.floor(v[0] / Et); b++) for (let A = Math.floor(y[1] / Et); A <= Math.floor(v[1] / Et); A++) for (let E = Math.floor(y[2] / Et); E <= Math.floor(v[2] / Et); E++) {
        const T = e0(b * Et, A * Et, E * Et);
        let C = n.get(T);
        C || n.set(T, C = []), C.push(f);
      }
    }
  }), { tris: t, grid: n, id: i.eq.id, type: i.eq.type };
}
function cg(i, e, t, n) {
  const o = (T, C) => [T[0] - C[0], T[1] - C[1], T[2] - C[2]], s = (T, C) => T[0] * C[0] + T[1] * C[1] + T[2] * C[2], r = o(t, e), a = o(n, e), l = o(i, e), c = s(r, l), h = s(a, l);
  if (c <= 0 && h <= 0) return e;
  const d = o(i, t), u = s(r, d), m = s(a, d);
  if (u >= 0 && m <= u) return t;
  const _ = c * m - u * h;
  if (_ <= 0 && c >= 0 && u <= 0) {
    const T = c / (c - u);
    return [e[0] + r[0] * T, e[1] + r[1] * T, e[2] + r[2] * T];
  }
  const g = o(i, n), p = s(r, g), f = s(a, g);
  if (f >= 0 && p <= f) return n;
  const y = p * h - c * f;
  if (y <= 0 && h >= 0 && f <= 0) {
    const T = h / (h - f);
    return [e[0] + a[0] * T, e[1] + a[1] * T, e[2] + a[2] * T];
  }
  const v = u * f - p * m;
  if (v <= 0 && m - u >= 0 && p - f >= 0) {
    const T = (m - u) / (m - u + (p - f));
    return [t[0] + (n[0] - t[0]) * T, t[1] + (n[1] - t[1]) * T, t[2] + (n[2] - t[2]) * T];
  }
  const b = 1 / (v + y + _), A = y * b, E = _ * b;
  return [e[0] + r[0] * A + a[0] * E, e[1] + r[1] * A + a[1] * E, e[2] + r[2] * A + a[2] * E];
}
function Jr(i, e) {
  let t = 1 / 0, n = null, o = null;
  const s = Math.floor(e[0] / Et), r = Math.floor(e[1] / Et), a = Math.floor(e[2] / Et);
  for (let c = 1; c <= 5; c++) {
    for (let h = -c; h <= c; h++) for (let d = -c; d <= c; d++) for (let u = -c; u <= c; u++) {
      if (c > 1 && Math.max(Math.abs(h), Math.abs(d), Math.abs(u)) < c) continue;
      const m = i.grid.get(e0((s + h) * Et, (r + d) * Et, (a + u) * Et));
      if (m)
        for (const _ of m) {
          const g = i.tris[_], p = cg(e, g.a, g.b, g.c), f = Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]);
          f < t && (t = f, n = g, o = p);
        }
    }
    if (t <= (c - 0.5) * Et) break;
  }
  return n ? (e[0] - o[0]) * n.n[0] + (e[1] - o[1]) * n.n[1] + (e[2] - o[2]) * n.n[2] < 0 ? { d: t, n: n.n, part: n.part, at: o } : { d: 0, n: null } : { d: 0, n: null };
}
function hg(i) {
  const e = /^(barbell|ez_bar|trap_bar)$/.test(i.eq.type), t = [], n = i.eq.driven?.size ? [...i.eq.driven] : i.eq.parts.map((o, s) => s);
  for (const o of n) {
    const s = i.eq.parts[o];
    s._clashLocal ??= (() => {
      const a = s.collision ?? So(s).positions;
      let l = 1 / 0, c = -1 / 0;
      for (let d = 0; d < a.length; d += 3)
        l = Math.min(l, a[d]), c = Math.max(c, a[d]);
      const h = Array.from(a);
      if (e && c - l > 0.4) for (let d = l; d <= c; d += 0.01) h.push(d, 0, 0);
      return Float32Array.from(h);
    })();
    const r = Gi({ positions: s._clashLocal }, i.mats[o]);
    for (let a = 0; a < r.length; a += 3) t.push([r[a], r[a + 1], r[a + 2]]);
  }
  return t;
}
function Yl(i, e = 0.015) {
  if (i.vox) return i.vox;
  const t = [1 / 0, 1 / 0, 1 / 0], n = [-1 / 0, -1 / 0, -1 / 0];
  for (const g of i.tris) for (const p of [g.a, g.b, g.c]) for (let f = 0; f < 3; f++)
    t[f] = Math.min(t[f], p[f]), n[f] = Math.max(n[f], p[f]);
  const o = t.map((g) => g - 2 * e), s = n.map((g, p) => Math.ceil((g - o[p]) / e) + 3), r = s[0] * s[1] * s[2];
  if (!Number.isFinite(r) || r > 6e6) return i.vox = null;
  const a = (g, p, f) => (f * s[1] + p) * s[0] + g, l = (g) => [0, 1, 2].map((p) => Math.floor((g[p] - o[p]) / e)), c = new Uint8Array(r);
  for (const g of i.tris) {
    const p = [0, 1, 2].map((v) => g.b[v] - g.a[v]), f = [0, 1, 2].map((v) => g.c[v] - g.a[v]), y = Math.ceil(Math.max(Math.hypot(...p), Math.hypot(...f)) / (e * 0.5)) + 1;
    for (let v = 0; v <= y; v++) for (let b = 0; v + b <= y; b++) {
      const A = v / y, E = b / y, T = l([g.a[0] + p[0] * A + f[0] * E, g.a[1] + p[1] * A + f[1] * E, g.a[2] + p[2] * A + f[2] * E]);
      c[a(T[0], T[1], T[2])] = 1;
    }
  }
  const h = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], d = [], u = (g, p, f) => {
    if (g < 0 || p < 0 || f < 0 || g >= s[0] || p >= s[1] || f >= s[2]) return;
    const y = a(g, p, f);
    c[y] || (c[y] = 2, d.push(g, p, f));
  };
  for (u(0, 0, 0); d.length; ) {
    const g = d.pop(), p = d.pop(), f = d.pop();
    for (const [y, v, b] of h) u(f + y, p + v, g + b);
  }
  const m = new Uint8Array(r), _ = [];
  for (let g = 0; g < r; g++) c[g] === 0 && (c[g] = 3);
  for (let g = 0; g < s[2]; g++) for (let p = 0; p < s[1]; p++) for (let f = 0; f < s[0]; f++) c[a(f, p, g)] === 1 && _.push(f, p, g);
  for (let g = 0; g < _.length; g += 3) {
    const p = _[g], f = _[g + 1], y = _[g + 2], v = m[a(p, f, y)];
    for (const [b, A, E] of h) {
      const T = p + b, C = f + A, S = y + E;
      if (T < 0 || C < 0 || S < 0 || T >= s[0] || C >= s[1] || S >= s[2]) continue;
      const M = a(T, C, S);
      c[M] === 3 && !m[M] && (m[M] = Math.min(255, v + 1), _.push(T, C, S));
    }
  }
  return i.vox = { o, n: s, size: e, S: c, D: m, at: a };
}
function dg(i, e) {
  const t = i.vox;
  if (!t) {
    const c = Jr(i, e);
    return c.d ? c : null;
  }
  const n = Math.floor((e[0] - t.o[0]) / t.size), o = Math.floor((e[1] - t.o[1]) / t.size), s = Math.floor((e[2] - t.o[2]) / t.size);
  if (n < 0 || o < 0 || s < 0 || n >= t.n[0] || o >= t.n[1] || s >= t.n[2]) return null;
  const r = t.at(n, o, s);
  if (t.S[r] === 2) return null;
  t.push ??= /* @__PURE__ */ new Map();
  let l = t.push.get(r);
  if (l === void 0) {
    const c = [t.o[0] + (n + 0.5) * t.size, t.o[1] + (o + 0.5) * t.size, t.o[2] + (s + 0.5) * t.size], h = Jr(i, c);
    l = h.d ? { d: h.d, n: h.n } : null, t.push.set(r, l);
  }
  return l;
}
const ug = 1e4, fg = 1, pg = 2e-3;
function mg(i, e) {
  for (const t of ["l", "r"]) {
    if (i.byName["hand_" + t].subtree.includes(e) || e === i.byName["ulna_" + t].index || e === i.byName["radius_" + t].index)
      return { upper: i.byName["humerus_" + t].index, lower: i.byName["ulna_" + t].index, end: i.byName["hand_" + t].index, twist: i.byName["radius_" + t], flexSign: -1, maxFlex: 150 };
    if (i.byName["foot_" + t].subtree.includes(e) || e === i.byName["tibia_" + t].index)
      return { upper: i.byName["femur_" + t].index, lower: i.byName["tibia_" + t].index, end: i.byName["foot_" + t].index, twist: null, flexSign: 1, maxFlex: 155 };
  }
  return null;
}
function t0(i, e, t) {
  const n = i.segments[t.lower], o = L.mul(L.mul(L.mul(n.Ft, L.mul(L.T(e.R[n.op]), e.R[n.index])), n.F), L.T(n.ArestT));
  return t.flexSign * L.toEulerXZY(o)[0];
}
const gg = /^(foot|toes|heel|ball)_/;
function Jt(i, e, t) {
  const n = t.effector === "seat" ? t.ground && !t.eq ? [0, 1, 0] : null : yg.test(t.effector) ? t.plane || t.surface || (t.ground ? [0, 1, 0] : null) : null, o = n ? Math.min(i0(i, e, t.effector, n), t.effector === "seat" ? 0.06 : 0.2) : 0;
  if (t.plane) {
    const h = i.effector(e, t.effector).pos, d = x.dot(x.sub(h, t.position), t.plane);
    return { pos: x.sub(h, x.scale(t.plane, d - o)), R: null };
  }
  if (!t.axis && !t.normal) return { pos: o ? x.add(t.position, x.scale(n, o)) : t.position, R: t.R };
  const s = i.effectors[t.effector], r = L.mul(e.R[s.segment], s.W);
  if (t.axis) {
    const h = L.col(r, 0), d = x.dot(h, t.axis) < 0 ? x.scale(t.axis, -1) : t.axis;
    let u = L.mul(L.between(x.norm(h), x.norm(d)), r);
    const m = /_([lr])$/.exec(t.effector)?.[1], _ = m && i.byName["ulna_" + m];
    if (_ && /^hand_/.test(t.effector)) {
      const g = x.norm(d), p = (v) => {
        const b = x.sub(v, x.scale(g, x.dot(v, g))), A = x.len(b);
        return A > 1e-9 ? x.scale(b, 1 / A) : null;
      }, f = p(L.col(u, 1)), y = p(x.sub(e.p[_.index], e.p[i.byName["hand_" + m].index]));
      if (f && y) {
        const v = Math.atan2(x.dot(x.cross(f, y), g), x.dot(f, y)), b = 75 * se;
        Math.abs(v) > b && (u = L.mul(L.axisAngle(g, v - Math.sign(v) * b), u));
      }
    }
    return { pos: x.sub(t.position, x.scale(L.col(u, 2), t.radius || 0)), R: u };
  }
  const a = gg.test(t.effector), l = L.col(r, a ? 1 : 2), c = a ? t.normal : x.scale(t.normal, -1);
  return { pos: t.position, R: L.mul(L.between(x.norm(l), x.norm(c)), r) };
}
function mi(i, e, t, n) {
  const o = i.effectors[n.effector], s = L.mul(e.R[o.segment], o.W), r = Jt(i, e, n).R;
  if (i.rotateSubtree(e, t.end, L.mul(r, L.T(s))), t.twist) {
    const a = L.mul(L.T(e.R[t.lower]), e.R[t.end]), l = t.twist.unwrapTwist(L.twistAbout(a, t.twist.twistAxis));
    e.R[t.twist.index] = L.mul(e.R[t.lower], L.axisAngle(t.twist.twistAxis, l));
  }
  i.positions(e);
}
const _g = (i, e, t) => {
  const n = Math.min(1, Math.max(0, (t - i) / (e - i)));
  return n * n * (3 - 2 * n);
};
function Zl(i, e, t, n, o) {
  const s = i.effectors[n.effector], r = !!(n.R || n.axis || n.normal);
  for (let a = 0; a < 5; a++) {
    r && mi(i, e, t, n);
    const l = x.sub(i.pointOn(e, s.segment, s.position), e.p[t.end]), c = Jt(i, e, n).pos, h = x.sub(c, l);
    let d = e.p[t.upper], u = e.p[t.lower], m = e.p[t.end];
    const _ = x.dist(d, u), g = x.dist(u, m), p = x.dist(d, m), f = Math.min(Math.max(x.dist(d, h), Math.abs(_ - g) + 1e-4), (_ + g) * (1 - 1e-6)), y = i.segments[t.upper], v = L.vec(e.R[t.upper], L.col(y.W, 0)), b = t0(i, e, t), A = x.sub(m, u), E = (W) => x.dist(d, x.add(u, L.vec(L.axisAngle(v, t.flexSign * (W - b)), A)));
    let T = 0, C = t.maxFlex * se, S;
    if (f >= E(T)) S = T;
    else if (f <= E(C)) S = C;
    else {
      for (let W = 0; W < 40; W++) {
        const k = 0.5 * (T + C);
        E(k) > f ? T = k : C = k;
      }
      S = 0.5 * (T + C);
    }
    o && (S = b + (S - b) * _g(3e-3, 0.015, Math.abs(f - p))), i.rotateSubtree(e, t.lower, L.axisAngle(v, t.flexSign * (S - b))), i.positions(e), d = e.p[t.upper], u = e.p[t.lower], m = e.p[t.end];
    const M = x.sub(h, d), D = x.sub(m, d);
    if (x.len(M) > 1e-9 && x.len(D) > 1e-9) {
      const W = L.vec(e.R[t.upper], L.col(y.W, 0)), k = x.scale(x.cross(W, x.sub(m, u)), -t.flexSign), q = x.norm(D), ne = x.norm(M);
      let O = x.sub(k, x.scale(q, x.dot(k, q))), $ = x.sub(k, x.scale(ne, x.dot(k, ne)));
      if (n.pole) {
        const F = L.vec(e.R[i.byName[n.pole.segment].index], n.pole.dir), ie = x.sub(u, d), pe = x.sub(ie, x.scale(q, x.dot(ie, q))), ee = x.sub(F, x.scale(ne, x.dot(F, ne)));
        x.len(pe) > 1e-6 && x.len(ee) > 1e-6 && (O = pe, $ = ee);
      }
      if (x.len(O) > 1e-9 && x.len($) > 1e-9) {
        const F = L.fromCols(q, x.norm(O), x.cross(q, x.norm(O))), ie = L.fromCols(ne, x.norm($), x.cross(ne, x.norm($)));
        i.rotateSubtree(e, t.upper, L.mul(ie, L.T(F)));
      } else i.rotateSubtree(e, t.upper, L.between(q, ne));
      i.positions(e);
    }
    if (!r && x.dist(i.pointOn(e, s.segment, s.position), n.position) < 1e-5) break;
  }
  r && mi(i, e, t, n), r && t.twist && vg(i, e, t, n);
}
function xg(i, e, t, n, o) {
  const s = i.effectors[n.effector], r = i.effectors[o.effector], a = i.segments[t.upper], l = !!(o.R || o.axis || o.normal), c = t.maxFlex * se;
  for (let h = 0; h < 4; h++) {
    const d = e.p[t.upper], u = i.pointOn(e, s.segment, s.position), m = Jt(i, e, n).pos, _ = x.sub(u, d), g = x.sub(m, d);
    x.len(_) > 1e-6 && x.len(g) > 1e-6 && (i.rotateSubtree(e, t.upper, L.between(x.norm(_), x.norm(g))), i.positions(e)), l && mi(i, e, t, o);
    const p = L.vec(e.R[t.upper], L.col(a.W, 0)), f = t0(i, e, t), y = Jt(i, e, o).pos, v = e.p[t.lower], b = x.sub(i.pointOn(e, r.segment, r.position), v), A = (C) => x.dist(x.add(v, L.vec(L.axisAngle(p, t.flexSign * (C - f)), b)), y) + 1e-4 * Math.abs(C - f);
    let E = Math.min(Math.max(f, 0), c), T = A(E);
    for (let C = 0; C <= c + 1e-9; C += se) {
      const S = A(C);
      S < T && (T = S, E = C);
    }
    for (const C of [0.5, 0.25, 0.1, 0.05].map((S) => S * se)) for (const S of [E - C, E + C]) {
      if (S < 0 || S > c) continue;
      const M = A(S);
      M < T && (T = M, E = S);
    }
    if (i.rotateSubtree(e, t.lower, L.axisAngle(p, t.flexSign * (E - f))), i.positions(e), r.segment !== t.lower && !l) {
      const C = e.p[t.end], S = x.sub(i.pointOn(e, r.segment, r.position), C), M = x.sub(Jt(i, e, o).pos, C);
      x.len(S) > 1e-6 && x.len(M) > 1e-6 && (i.rotateSubtree(e, t.end, L.between(x.norm(S), x.norm(M))), i.positions(e));
    }
  }
  l && mi(i, e, t, o);
}
const bg = (i, e) => qn[i][e].range;
function vg(i, e, t, n) {
  const o = i.segments[t.upper].name.slice(-1), s = [["forearm", "pronation"], ["wrist", "flexion"], ["wrist", "deviation"], ["shoulder", "rotation"]].map(([g, p]) => [`${g}_${o}.${p}`, bg(g, p)]), r = () => {
    const g = i.solvedAngles(e);
    let p = 0;
    for (const [f, [y, v]] of s) {
      const b = g[f];
      b < y ? p += (y - b) ** 2 : b > v && (p += (b - v) ** 2);
    }
    return p;
  }, a = r();
  if (a < 1) return;
  const l = i.segments[t.upper].subtree, c = l.map((g) => e.R[g]), h = () => {
    l.forEach((g, p) => {
      e.R[g] = c[p];
    }), i.positions(e);
  }, d = x.norm(x.sub(e.p[t.end], e.p[t.upper])), u = (g) => {
    i.rotateSubtree(e, t.upper, L.axisAngle(d, g * se)), i.positions(e), mi(i, e, t, n);
    const p = r() + 0.02 * g * g;
    return h(), p;
  };
  let m = 0, _ = a;
  for (const g of [20, 10, 5, 2.5, 1.25]) for (let p = !0, f = 0; p && f < 12; f++) {
    p = !1;
    for (const y of [m - g, m + g]) {
      if (Math.abs(y) > 150) continue;
      const v = u(y);
      if (v < _ - 1e-6) {
        _ = v, m = y, p = !0;
        break;
      }
    }
  }
  m !== 0 && (i.rotateSubtree(e, t.upper, L.axisAngle(d, m * se)), i.positions(e), mi(i, e, t, n));
}
function n0(i, e, t) {
  i._floorProbes ??= [...i.surfaceProbes || [], ...(i.surfaceSamples || []).filter((o, s) => s % 10 === 0).map((o) => ({ segment: o.segment, p: o.p }))];
  const n = i._floorProbes;
  if (n.length)
    for (let o = 0; o < 2; o++) {
      let s = null;
      for (const g of n) {
        const p = i.pointOn(e, g.segment, g.p);
        (!s || p[1] < s[1]) && (s = p);
      }
      if (!s || s[1] > -1e-3) return;
      const r = t.filter((g) => g.anchor).map((g) => Jt(i, e, g).pos);
      if (!r.length) {
        e.rootPos = x.add(e.rootPos, [0, -s[1], 0]), i.positions(e);
        continue;
      }
      const a = r.reduce((g, p) => x.add(g, p), [0, 0, 0]).map((g) => g / r.length), l = [s[0] - a[0], 0, s[2] - a[2]], c = Math.hypot(l[0], l[2]);
      if (c < 0.15) {
        e.rootPos = x.add(e.rootPos, [0, -s[1], 0]), i.positions(e);
        continue;
      }
      const h = x.norm(x.cross([l[0] / c, 0, l[2] / c], [0, 1, 0])), d = Math.atan2(-s[1], c) - Math.atan2(0, c), u = L.axisAngle(h, -d), _ = x.add(a, L.vec(u, x.sub(s, a)))[1] > s[1] ? u : L.axisAngle(h, d);
      for (let g = 0; g < i.n; g++) e.R[g] = L.mul(_, e.R[g]);
      e.rootPos = x.add(a, L.vec(_, x.sub(e.rootPos, a))), i.positions(e);
    }
}
const yg = /^(pelvis|hip_[lr]|shoulder_[lr]|head|seat)$/, Mg = { pelvis: /^(pelvis|l5|l4|femur_[lr])$/, hip: /^(pelvis|femur_[lr])$/ };
function i0(i, e, t, n) {
  if (t === "head") return 0.1;
  if (/^shoulder_/.test(t)) return 0.06;
  const o = i.surfaceSamples;
  if (!o?.length) return 0.1;
  const s = t === "pelvis" ? "pelvis" : "hip";
  i._thickSegs ??= {};
  const r = i._thickSegs[s] ??= i.segments.map((c) => Mg[s].test(c.name)), a = i.effector(e, t).pos;
  let l = 0;
  for (let c = 0; c < o.length; c += 2) {
    const h = o[c];
    if (!r[h.segment]) continue;
    const d = i.pointOn(e, h.segment, h.p), u = [a[0] - d[0], a[1] - d[1], a[2] - d[2]], m = u[0] * n[0] + u[1] * n[1] + u[2] * n[2];
    m <= l || u[0] * u[0] + u[1] * u[1] + u[2] * u[2] - m * m < 0.0144 && (l = m);
  }
  return Math.min(l, 0.2);
}
const Kl = /^(chest|upper_back)$/;
function Sg(i, e, t) {
  if (t.some((f) => f.anchor && !Kl.test(f.effector)) || t.some((f) => /^(pelvis|sacrum|seat|lower_back)$/.test(f.effector))) return;
  const n = t.filter((f) => Kl.test(f.effector) && f.surface);
  if (n.length !== 1) return;
  const o = n[0], s = x.norm(o.surface), r = Jt(i, e, o).pos, a = x.sub(i.effector(e, "pelvis").pos, r), l = x.dot(a, s), c = x.sub(a, x.scale(s, l)), h = x.len(c), d = x.len(a);
  if (h < 0.05) return;
  const u = i0(i, e, "pelvis", s), m = Math.atan2(u, Math.sqrt(Math.max(d * d - u * u, 1e-6))), _ = Math.atan2(l, h), g = m - _;
  if (Math.abs(g) < 1 * se || Math.abs(g) > 40 * se) return;
  const p = L.axisAngle(x.norm(x.cross(c, s)), g);
  for (let f = 0; f < i.n; f++) e.R[f] = L.mul(p, e.R[f]);
  e.rootPos = x.add(r, L.vec(p, x.sub(e.rootPos, r))), i.positions(e);
}
function Ni(i, e, t, { fitRoot: n = !0, ik: o = !0 } = {}) {
  if (!t.length) return [];
  const s = t.map((r) => ({ pin: r, chain: mg(i, i.effectors[r.effector].segment) })).filter((r) => r.chain);
  if (n)
    for (let r = 0; r < 3; r++) {
      for (const { pin: u, chain: m } of s) (u.R || u.axis || u.normal) && mi(i, e, m, u);
      const a = [], l = [], c = [];
      for (const u of t)
        a.push(i.effector(e, u.effector).pos), l.push(Jt(i, e, u).pos), c.push(u.anchor ? ug : fg);
      const { R: h, t: d } = Wm(a, l, c, pg);
      for (let u = 0; u < i.n; u++) e.R[u] = L.mul(h, e.R[u]);
      e.rootPos = x.add(L.vec(h, e.rootPos), d), i.positions(e);
    }
  if (n && (Sg(i, e, t), n0(i, e, t)), o) {
    const r = /* @__PURE__ */ new Map();
    for (const l of s)
      r.has(l.chain.lower) || r.set(l.chain.lower, []), r.get(l.chain.lower).push(l);
    const a = () => {
      for (const l of r.values()) {
        const c = l[0].chain, h = (m) => i.effectors[m.pin.effector].segment, d = c.flexSign === 1 ? l.find((m) => h(m) === c.lower) : null, u = d && l.find((m) => m !== d && i.segments[c.end].subtree.includes(h(m)));
        if (d && u) {
          xg(i, e, c, d.pin, u.pin);
          for (const m of l) m !== d && m !== u && Zl(i, e, m.chain, m.pin, !!m.pin.anchor);
        } else for (const m of l) Zl(i, e, m.chain, m.pin, !!m.pin.anchor && m.chain.flexSign === 1);
      }
    };
    if (a(), n) for (let l = 0; l < 2; l++) {
      const c = t.filter((m) => m.anchor);
      if (!c.length) break;
      const h = c.map((m) => x.sub(Jt(i, e, m).pos, i.effector(e, m.effector).pos)), d = h.reduce((m, _) => x.add(m, _), [0, 0, 0]).map((m) => m / h.length), u = x.len(d);
      if (u < 3e-3 || h.some((m) => x.dot(m, d) < 0.6 * u * u || x.len(x.sub(m, d)) > 0.5 * u)) break;
      e.rootPos = x.add(e.rootPos, d), i.positions(e), a();
    }
  }
  return t.map((r) => x.dist(i.effector(e, r.effector).pos, Jt(i, e, r).pos));
}
const o0 = 5;
function wg(i, e) {
  const t = i._segIdx ??= Object.fromEntries(i.segments.map((b, A) => [b.name, A])), n = (b) => e.p[t[b]], o = (b) => L.col(e.R[t[b]], 2), s = (b, A) => x.add(n(b), x.scale(o(b), A)), r = (b, A, E) => x.lerp(b, A, E), a = i.body?.height && i.baseHeight ? i.body.height / i.baseHeight : 1, l = [], c = (b, A, E, T) => l.push({ name: b, a: A, b: E, r: T * a }), h = n("femur_l"), d = n("femur_r"), u = n("humerus_l"), m = n("humerus_r"), _ = n("c7"), g = n("head"), p = r(h, d, 0.5), f = s("thorax", 0.035), y = x.add(p, x.scale(o("pelvis"), 0.01));
  c("trunk", y, r(f, _, 0.75), 0.09), c("trunk", x.add(r(h, p, 0.25), x.scale(o("pelvis"), 0.01)), r(r(u, _, 0.42), f, 0.25), 0.075), c("trunk", x.add(r(d, p, 0.25), x.scale(o("pelvis"), 0.01)), r(r(m, _, 0.42), f, 0.25), 0.075), c("shoulder", u, u, 0.055), c("shoulder", m, m, 0.055);
  const v = x.norm(x.sub(g, _));
  c("neck", _, g, 0.046), c("head", x.add(g, x.scale(v, 0.085)), x.add(x.add(g, x.scale(v, 0.105)), x.scale(o("head"), 0.02)), 0.088);
  for (const b of ["l", "r"]) {
    const A = n("femur_" + b), E = n("tibia_" + b), T = n("foot_" + b);
    c("thigh", A, r(A, E, 0.55), 0.064), c("thigh", r(A, E, 0.5), E, 0.05), c("shin", E, T, 0.041);
  }
  return l;
}
function Jl(i, e, t, n) {
  const o = x.sub(e, i), s = x.sub(n, t), r = x.sub(i, t), a = x.dot(o, o), l = x.dot(s, s), c = x.dot(s, r);
  let h, d;
  if (a <= 1e-12 && l <= 1e-12)
    h = 0, d = 0;
  else if (a <= 1e-12)
    h = 0, d = Math.max(0, Math.min(1, c / l));
  else {
    const u = x.dot(o, r);
    if (l <= 1e-12)
      d = 0, h = Math.max(0, Math.min(1, -u / a));
    else {
      const m = x.dot(o, s), _ = a * l - m * m;
      h = _ > 1e-12 ? Math.max(0, Math.min(1, (m * c - u * l) / _)) : 0, d = (m * h + c) / l, d < 0 ? (d = 0, h = Math.max(0, Math.min(1, -u / a))) : d > 1 && (d = 1, h = Math.max(0, Math.min(1, (m - u) / a)));
    }
  }
  return [x.add(i, x.scale(o, h)), x.add(t, x.scale(s, d))];
}
function Eg(i, e, t, n = 4e-3, o = 0.1) {
  const s = [i, e], r = n + 8e-3;
  let a = null;
  for (let d = 0; d < o0; d++) {
    let u = null;
    for (let v = 0; v + 1 < s.length; v++) for (const b of t) {
      const [A, E] = Jl(s[v], s[v + 1], b.a, b.b), T = x.len(x.sub(A, E)), C = b.r + r - T;
      C < 3e-3 || x.len(x.sub(A, e)) < o || x.len(x.sub(A, i)) < 0.03 || (!u || C > u.pen) && (u = { pen: C, k: v, ps: A, pc: E, d: T, c: b });
    }
    if (!u) break;
    const { k: m, ps: _, pc: g, d: p, c: f } = u;
    let y = p > 1e-5 ? x.scale(x.sub(_, g), 1 / p) : null;
    if (!y) {
      const v = x.sub(f.b, f.a), b = x.sub(s[m + 1], s[m]);
      let A = x.cross(b, x.len(v) > 1e-6 ? v : [0, 1, 0]);
      x.len(A) < 1e-6 && (A = x.cross(b, [1, 0, 0])), y = x.norm(A);
    }
    s.splice(m + 1, 0, x.add(g, x.scale(y, f.r + r))), a ??= f.name;
  }
  for (let d = 0; d < 2; d++) for (let u = 1; u + 1 < s.length; u++) for (const m of t) {
    const [, _] = Jl(s[u], s[u], m.a, m.b), g = x.len(x.sub(s[u], _));
    g < m.r + r && g > 1e-5 && (s[u] = x.add(_, x.scale(x.sub(s[u], _), (m.r + r) / g)));
  }
  let l = 0;
  const c = x.sub(e, i), h = x.dot(c, c) || 1e-9;
  for (let d = 1; d + 1 < s.length; d++) {
    const u = Math.max(0, Math.min(1, x.dot(x.sub(s[d], i), c) / h));
    l = Math.max(l, x.len(x.sub(s[d], x.add(i, x.scale(c, u)))));
  }
  return { points: s, bend: l, around: a };
}
const Tg = ["anatomy", "skin", "clothed"], mo = (i) => {
  const e = parseInt(i.replace("#", ""), 16);
  return [(e >> 16 & 255) / 255, (e >> 8 & 255) / 255, (e & 255) / 255];
}, Ql = (i) => typeof i == "string" && /^#[0-9a-f]{6}$/i.test(i), s0 = {
  light: { tex: "light", tint: "#ffffff", swatch: "#e7bfa5" },
  medium: { tex: "medium", tint: "#ffffff", swatch: "#d2a47f" },
  tan: { tex: "medium", tint: "#e2c2ae", swatch: "#b98862" },
  brown: { tex: "dark", tint: "#ffffff", swatch: "#8a5a3c" },
  dark: { tex: "dark", tint: "#b8a59c", swatch: "#5d3b29" }
}, r0 = {
  short: "hair_short02",
  crop: "hair_short04",
  textured: "hair_short01",
  ponytail: "hair_ponytail01",
  bob: "hair_bob01",
  long: "hair_long01",
  braid: "hair_braid01",
  afro: "hair_afro01",
  none: null
}, Qr = { black: "#2a2523", dark_brown: "#4a3528", brown: "#7a573c", blonde: "#d9b877", red: "#a5522c", grey: "#b9b4ae" }, Ag = ["brown", "blue", "green"], _s = {
  gym: { label: "Loose T-shirt & shorts", top: "tee", bottom: "shorts", shoes: "trainers", colors: { top: "#c9cbd0", bottom: "#27313f" } },
  gym_fitted: { label: "Sleeveless top & shorts", top: "tank", bottom: "shorts", shoes: "trainers", colors: { top: "#3d5f8f", bottom: "#2b2e35" } },
  compression: { label: "Sleeveless top & tights", top: "tank", bottom: "tights", shoes: "trainers", colors: { top: "#2f3138", bottom: "#23262d" } },
  sport: { label: "Sports bra & tights", top: "sports_bra", bottom: "tights", shoes: "trainers", colors: { top: "#c9566a", bottom: "#2c2d36" } },
  sport_shorts: { label: "Crop top & shorts", top: "crop_top", bottom: "hot_pants", shoes: "trainers", colors: { top: "#3f8f9b", bottom: "#2c2d36" } },
  tee_leggings: { label: "T-shirt & leggings", top: "tee_women", bottom: "leggings", shoes: "trainers", colors: { top: "#e3e3e6", bottom: "#2c2d36" } },
  shorts: { label: "Shorts only", top: null, bottom: "shorts", shoes: "trainers", colors: { top: "#000000", bottom: "#2f4059" } },
  casual: { label: "T-shirt & jeans", top: "tee_fitted", bottom: "jeans", shoes: "trainers_blue", colors: { top: "#e8e8ea", bottom: null } }
}, Rg = { male: "gym_fitted", female: "sport" }, Cg = { male: "crop", female: "ponytail" }, sr = { view: "anatomy", skin_tone: "light", hair: null, hair_color: "dark_brown", eyes: "brown", outfit: null, colors: {}, shoes: !0, underwear: !0 };
function ea(i = {}, e = "male") {
  const t = { ...sr, ...i, colors: { ...i.colors || {} }, sex: e }, n = [], o = (s, r, a, l) => {
    r.includes(t[s]) || l && Ql(t[s]) || (n.push(`look.${s} must be one of ${r.join(", ")}${l ? ' or "#rrggbb"' : ""}`), t[s] = a);
  };
  for (const s of Object.keys(i)) s in sr || n.push(`look: unknown setting "${s}" (valid: ${Object.keys(sr).join(", ")})`);
  t.outfit = t.outfit ?? Rg[e] ?? "gym", t.hair = t.hair ?? Cg[e] ?? "short", o("view", Tg, "anatomy"), o("skin_tone", Object.keys(s0), "light"), o("hair", Object.keys(r0), "short"), o("hair_color", Object.keys(Qr), "dark_brown", !0), o("eyes", Ag, "brown"), o("outfit", Object.keys(_s), "gym");
  for (const [s, r] of Object.entries(t.colors)) (!["top", "bottom", "underwear"].includes(s) || !Ql(r)) && n.push(`look.colors.${s} must be "#rrggbb" for top, bottom or underwear`);
  return { look: t, errors: n };
}
function a0(i, e) {
  if (e.view === "anatomy" || i.sex && i.sex !== (e.sex === "female" ? "female" : "male")) return !1;
  const t = i.wear ?? i.id;
  switch (i.slot) {
    case "skin":
    case "eyes":
    case "brows":
    case "lashes":
      return !0;
    case "hair":
      return r0[e.hair] === t;
    case "under_bottom":
    case "under_top":
      return e.view === "skin" && e.underwear !== !1;
  }
  if (e.view !== "clothed") return !1;
  const n = _s[e.outfit];
  return i.slot === "shoes" ? e.shoes !== !1 && n.shoes === t : (n[i.slot] === "sports_bra" && e.sex !== "female" ? "tank" : n[i.slot]) === t;
}
function Pg(i, e) {
  const t = _s[e.outfit];
  switch (i.slot) {
    case "skin": {
      const n = s0[e.skin_tone];
      return { tex: `skin_${n.tex}_${e.sex === "female" ? "female" : "male"}`, tint: mo(n.tint) };
    }
    case "eyes":
      return { tex: `eye_${e.eyes}`, tint: e.eyes === "brown" ? [0.8, 0.7, 0.64] : [0.94, 0.94, 0.94] };
    // the source brown is rather red
    case "brows":
    case "lashes":
      return { tex: i.tex, tint: mo(Qr[e.hair_color] ?? e.hair_color).map((n) => n * 0.55) };
    case "hair":
      return { tex: i.tex, tint: mo(Qr[e.hair_color] ?? e.hair_color) };
    case "under_bottom":
    case "under_top":
      return { tex: null, tint: mo(e.colors.underwear ?? "#3a3f4a") };
    case "top":
    case "bottom": {
      const n = e.colors[i.slot] ?? t.colors[i.slot];
      return { tex: i.tex, tint: n ? mo(n) : [1, 1, 1] };
    }
    default:
      return { tex: i.tex, tint: [1, 1, 1] };
  }
}
function Lg(i, e) {
  let t = 0;
  for (const n of i.parts) n.bit >= 0 && a0(n, e) && (t |= 1 << n.bit);
  return t >>> 0;
}
function Dg(i) {
  return i.view === "clothed" && i.shoes !== !1 && !!_s[i.outfit].shoes;
}
function Ig(i, e, { muscles: t = !0, bones: n = !0 } = {}) {
  return e.view !== "anatomy" ? !1 : i.kind === "muscle" ? t : i.kind === "bone" ? n : ["skin", "eye", "hair"].includes(i.kind);
}
const ec = {
  bone: [0.62, 0, 0],
  muscle: [0.42, 0.06, 0],
  skin: [0.55, 0.25, 0.5],
  eye: [0.08, 0, 0],
  brow: [0.8, 0, 0],
  lash: [0.8, 0, 0],
  hair: [0.6, 0.12, 0],
  cloth: [0.85, 0.2, 0]
}, Yo = {
  linear: (i) => i,
  inOut: (i) => i * i * (3 - 2 * i),
  in: (i) => i * i,
  out: (i) => 1 - (1 - i) * (1 - i),
  hold: (i) => i < 1 ? 0 : 1
}, Ug = /^(hand|foot|toes|heel|ball|fingertips|knee|elbow|seat)_?/, rr = /^(foot|toes|heel|ball)_/, Ng = { "hand>head_back": [0.045, 0, -0.03], "hand>hip": [0.07, 0.11, 0], "hand>chest": [0.06, 0, 0.05] }, l0 = { bar_front: [0, 0.04, 0.03], bar_back: [0, 0, 0] }, Og = { bar_front: { segment: "thorax", dir: [0, 0.1, 1] } }, tc = (i) => {
  const e = typeof i.mounted_on == "string" ? { effector: i.mounted_on } : i.mounted_on;
  if (!e || !l0[e.effector] || !/^(barbell|ez_bar)$/.test(i.type)) return null;
  const t = e.offset ?? [0, 0, 0];
  return Math.abs(t[1] ?? 0) < 0.1 && Math.abs(t[2] ?? 0) < 0.1 ? e.effector : null;
}, kg = {
  bar_front: { "shoulder.plane": 90, "shoulder.elevation": 100, "shoulder.rotation": -90, "elbow.flexion": 120, "forearm.pronation": 0, "wrist.flexion": -70, "wrist.deviation": 0 },
  bar_back: { "shoulder.plane": -45, "shoulder.elevation": 48, "shoulder.rotation": -62, "elbow.flexion": 120, "forearm.pronation": 70, "wrist.flexion": -20, "wrist.deviation": 0 }
}, nc = {
  head_back: { "shoulder.plane": 17, "shoulder.elevation": 105, "shoulder.rotation": -112, "elbow.flexion": 120, "forearm.pronation": 0, "wrist.flexion": 0, "wrist.deviation": 0 },
  hip: { "shoulder.plane": -10, "shoulder.elevation": 35, "shoulder.rotation": 20, "elbow.flexion": 95, "forearm.pronation": 0, "wrist.flexion": 0, "wrist.deviation": 0 },
  chest: { "shoulder.plane": 90, "shoulder.elevation": 45, "shoulder.rotation": 30, "elbow.flexion": 130, "forearm.pronation": 80, "wrist.flexion": 0, "wrist.deviation": 0 }
}, Fg = { head_back: [0, 0, -1], head: [0, 0, -1], hip: [1, 0, 0], chest: [0, 0, 1] }, ic = /^(hand|wrist|fingertips|elbow|foot|toes|heel|ball|ankle|shin|calf|knee)_/, ar = (i, e, t) => i + (e - i) * t;
class zg {
  constructor(e, t) {
    this.rig = e, this.doc = t, this.errors = [], this.warnings = [];
    const n = this.errors;
    (!t || typeof t != "object") && (n.push("animation must be a JSON object"), t = {}), this.name = t.name || "untitled", this.loop = t.loop !== !1, this.crossArms = t.cross_arms === !0, t.look !== void 0 && (typeof t.look != "object" || !t.look ? n.push('"look" must be an object') : n.push(...ea(t.look, e.body.sex).errors));
    const o = e.neutralValues(), s = Ll(t.base_pose, o, n, "base_pose");
    this.equipment = [], this.equipmentById = {}, t.equipment !== void 0 && !Array.isArray(t.equipment) && n.push('"equipment" must be an array'), (Array.isArray(t.equipment) ? t.equipment : []).forEach((c, h) => {
      const d = `equipment[${h}]`;
      if (!c || typeof c.id != "string" || !/^[a-z0-9_]+$/i.test(c.id)) {
        n.push(`${d}: needs an "id" (letters, digits, underscore)`);
        return;
      }
      if (this.equipmentById[c.id]) {
        n.push(`${d}: duplicate id "${c.id}"`);
        return;
      }
      const u = tc(c), m = c.params?.grip_width, _ = u === "bar_front" ? 0.7 : u === "bar_back" ? Math.max(0.85, typeof m == "number" ? m : 0) : null;
      c.type === "pull_up_bar" && c.params?.neutral_handles === void 0 && JSON.stringify(t).includes(`"${c.id}.neutral`) && (c = { ...c, params: { ...c.params, neutral_handles: 1 } });
      const g = new Zc(_ ? { ...c, params: { ...c.params, grip_width: _ } } : c, n, d);
      if (tc(c) && (g.mount = { ...g.mount, offset: l0[g.mount.effector] }, g.onShoulders = !0), !!g.ok) {
        g.heldBy && !Oi[g.heldBy] && !e.effectors[g.heldBy] && n.push(`${d}: held_by must be "hands", "knees", "ankles", "feet" or an effector ("hand_l", "hand_r", "ankle_l", ...)`), g.mount && !e.effectors[g.mount.effector] && n.push(`${d}: mounted_on effector "${g.mount.effector}" does not exist`);
        for (const p of Object.keys(c.dofs || {})) g.dofs[p] || n.push(`${d}: "${c.type}" has no moving part "${p}" (valid: ${Object.keys(g.dofs).join(", ") || "none"})`);
        g.index = this.equipment.length, g.base = g.baseState();
        for (const p of Object.keys(c.dofs || {})) g.coupleOff?.add(p);
        this.equipment.push(g), this.equipmentById[c.id] = g;
      }
    });
    const r = Array.isArray(t.keyframes) ? t.keyframes : [];
    r.length || n.push('animation needs a non-empty "keyframes" array'), this.keys = [];
    let a = {};
    r.forEach((c, h) => {
      const d = `keyframes[${h}]`;
      if (typeof c.time != "number" || c.time < 0) {
        n.push(`${d}: "time" (seconds, >= 0) is required`);
        return;
      }
      if (this.keys.length && c.time <= this.keys[this.keys.length - 1].time) {
        n.push(`${d}: times must be strictly increasing`);
        return;
      }
      c.ease !== void 0 && !Yo[c.ease] && n.push(`${d}: unknown ease "${c.ease}" (valid: ${Object.keys(Yo).join(", ")})`);
      const u = { ...a };
      for (const [_, g] of Object.entries(c.activation || {})) {
        if (typeof g != "number" || g < 0 || g > 1) {
          n.push(`${d}: activation "${_}" must be a number 0..1`);
          continue;
        }
        u[_] = g;
      }
      a = u;
      const m = this.equipment.map((_) => ({ position: _.base.position.slice(), rotation: _.base.rotation.slice(), dofs: { ..._.base.dofs } }));
      for (const [_, g] of Object.entries(c.equipment || {})) {
        const p = this.equipmentById[_];
        if (!p) {
          n.push(`${d}.equipment: no equipment with id "${_}"`);
          continue;
        }
        for (const [f, y] of Object.entries(g || {})) {
          const v = m[p.index];
          f === "position" || f === "rotation" ? Array.isArray(y) && y.length === 3 && y.every((b) => typeof b == "number") ? v[f] = y.slice() : n.push(`${d}.equipment.${_}.${f} must be [x, y, z]`) : f === "yaw" && typeof y == "number" ? v.rotation[1] = y : p.dofs[f] && typeof y == "number" ? (v.dofs[f] = y, p.coupleOff?.add(f)) : n.push(`${d}.equipment.${_}: unknown setting "${f}" (valid: position, rotation, yaw${Object.keys(p.dofs).map((b) => ", " + b).join("")})`);
        }
      }
      this.keys.push({ time: c.time, values: Ll(c.pose, s, n, `${d}.pose`), ease: Yo[c.ease] || Yo.inOut, activation: u, label: c.label || "", equipment: m });
    }), this.keys.length && this.keys[0].time !== 0 && n.push("the first keyframe must have time 0");
    const l = this.keys.length ? this.keys[this.keys.length - 1].time : 0;
    this.duration = typeof t.duration == "number" ? t.duration : l, this.duration < l && (n.push(`"duration" (${this.duration}) is shorter than the last keyframe time (${l})`), this.duration = l), this.duration <= 0 && (this.duration = 1), this.dofKeys = Xc(), this.activationKeys = [...new Set(this.keys.flatMap((c) => Object.keys(c.activation)))], this.roles = {};
    for (const c of ["primary", "secondary", "stabilizers"]) {
      const h = t.muscles?.[c] ?? [];
      if (!Array.isArray(h)) {
        n.push(`muscles.${c} must be an array of muscle selectors`);
        continue;
      }
      this.roles[c] = h;
    }
    if (this._compilePins(t.pins || []), n.length || this._placeProps(), this.pins.some((c) => c.anchor && !ic.test(c.effector))) for (const c of this.pins) ic.test(c.effector) && c.spec.anchor === void 0 && (c.anchor = !1);
    for (const c of this.equipment) if (c.heldBy === "hands" && c.gripPair && !c.split && (c.anchors[c.gripPair[0]].axis || c.anchors[c.gripPair[0]].normal)) for (const [h, d] of ["l", "r"].entries())
      this.pins.some((u) => u.effector === "hand_" + d && u.eq === c) || this.pins.push({
        effector: "hand_" + d,
        from: 0,
        to: this.duration,
        anchor: !1,
        position: [0, 0, 0],
        R: null,
        spec: {},
        auto: !1,
        ground: !1,
        implicit: !0,
        eq: c,
        anchorName: c.gripPair[h],
        late: !0,
        useAxis: !!c.anchors[c.gripPair[h]].axis,
        useNormal: !c.anchors[c.gripPair[h]].axis,
        usePlane: !1
      });
    for (const c of this.equipment) c._ropeSide = null;
    if (!n.length && this.equipment.some((c) => c.cableParts?.length && c.heldBy))
      try {
        this.evaluate(0);
      } catch {
      }
  }
  _compilePins(e) {
    const t = this.errors, n = this.rig;
    if (this.pins = [], !Array.isArray(e)) {
      t.push('"pins" must be an array');
      return;
    }
    e.forEach((s, r) => {
      const a = `pins[${r}]`, l = n.effectors[s.effector] ? [s.effector] : ["l", "r"].map((u) => `${s.effector}_${u}`).filter((u) => n.effectors[u]);
      if (!l.length) {
        t.push(`${a}: unknown effector "${s.effector}" (valid: ${Object.keys(n.effectors).join(", ")})`);
        return;
      }
      if (l.length > 1 && Array.isArray(s.position)) {
        t.push(`${a}: an explicit position needs a sided effector (e.g. "${s.effector}_l")`);
        return;
      }
      let c = null, h = null, d = null;
      if (s.to !== void 0 && typeof s.to != "number") {
        const u = typeof s.to == "string" && s.to.match(/^([a-z0-9_]+)\.([a-z0-9_]+)$/i);
        if (u && u[1] === "body" && !this.equipmentById.body) {
          if (d = u[2], !n.effectors[d] && !n.effectors[`${d}_l`]) {
            t.push(`${a}: "body.${d}" is not a point on the body (valid: ${Object.keys(n.effectors).join(", ")})`);
            return;
          }
          if (s.offset !== void 0 && !(Array.isArray(s.offset) && s.offset.length === 3 && s.offset.every((m) => typeof m == "number"))) {
            t.push(`${a}: offset must be [x, y, z] in metres`);
            return;
          }
        }
        if (c = !d && u && this.equipmentById[u[1]], !d && !c) {
          t.push(`${a}: "to" must be "<equipment id>.<anchor>" naming equipment in this animation, or "body.<point>" (got ${JSON.stringify(s.to)})`);
          return;
        }
        c ? h = u[2] : c = null;
      }
      for (const u of l) {
        const m = s.from ?? 0, _ = (typeof s.to == "number" ? s.to : s.until) ?? this.duration;
        if (d) {
          const v = u.match(/_([lr])$/)?.[1], b = v && n.effectors[`${d}_${v}`] ? `${d}_${v}` : d;
          if (!n.effectors[b] || n.effectors[b].segment === n.effectors[u].segment) {
            t.push(`${a}: "${u}" cannot be pinned to "body.${d}"`);
            continue;
          }
          const A = v === "r" ? -1 : 1, E = Ng[`${u.replace(/_[lr]$/, "")}>${d}`] ?? [0, 0, 0], T = s.offset ?? E, C = Fg[d], S = /^hand_/.test(u) && v && nc[d] && s.arm !== "keep" ? Object.fromEntries(Object.entries(nc[d]).map(([M, D]) => [M.replace(".", `_${v}.`), D])) : null;
          this.pins.push({
            effector: u,
            from: m,
            to: _,
            anchor: !1,
            position: [0, 0, 0],
            R: null,
            spec: s,
            auto: !1,
            ground: !1,
            body: b,
            seed: S,
            offset: [T[0] * A, T[1], T[2]],
            bodyNormal: /^hand_/.test(u) && C && s.orientation === "flat" ? [C[0] * A, C[1], C[2]] : null,
            late: !0
          });
          continue;
        }
        if (c) {
          const v = u.match(/_([lr])$/)?.[1], b = v && c.anchors[`${h}_${v}`] ? `${h}_${v}` : h, A = c.anchors[b];
          if (!A) {
            t.push(`${a}: "${c.id}" (${c.type}) has no anchor "${h}" (valid: ${[...new Set(Object.keys(c.anchors).map((D) => D.replace(/_[lr]$/, "")))].join(", ")})`);
            continue;
          }
          const E = /^hand_/.test(u), T = rr.test(u), C = s.orientation === "free", S = E && v && c.onShoulders && kg[c.mount.effector], M = S && s.arm !== "keep" ? Object.fromEntries(Object.entries(S).map(([D, W]) => [D.replace(".", `_${v}.`), W])) : null;
          this.pins.push({
            effector: u,
            from: m,
            to: _,
            anchor: s.anchor ?? !/^(hand|wrist|fingertips)_/.test(u),
            position: [0, 0, 0],
            R: null,
            spec: s,
            auto: !1,
            ground: !1,
            eq: c,
            anchorName: b,
            late: c.bodyDriven(b),
            seed: M,
            onTop: s.orientation === "on_top" && E,
            pole: S && s.arm !== "keep" ? Og[c.mount.effector] ?? null : null,
            useAxis: !C && s.orientation !== "on_top" && !!A.axis && E,
            useNormal: !C && !A.axis && !!A.normal && (E || T),
            usePlane: (s.slide ?? !!A.slide) && !!A.normal && !E && !T
          });
          continue;
        }
        const g = { effector: u, from: m, to: _, anchor: s.anchor ?? rr.test(u), position: null, R: null, spec: s, auto: !1, ground: !1 }, p = this.rig.fk(this.sampleValues(m)), f = n.effector(p, u);
        if (Array.isArray(s.position)) {
          if (s.position.length !== 3 || s.position.some((v) => typeof v != "number")) {
            t.push(`${a}: position must be [x, y, z]`);
            continue;
          }
          g.position = s.position.slice();
        } else if (s.position === void 0 || s.position === "auto")
          g.position = f.pos.slice(), g.auto = !0, g.ground = s.ground ?? Ug.test(u), g.ground && (g.position[1] = this._groundAt(g.position[0], g.position[2], m));
        else {
          t.push(`${a}: position must be [x, y, z] or "auto"`);
          continue;
        }
        const y = s.orientation;
        if (y === "flat" || y === "keep") {
          let v = f.R;
          if (y === "flat") {
            const b = rr.test(u), A = L.col(v, b ? 1 : 2), E = b ? [0, 1, 0] : [0, -1, 0];
            if (v = L.mul(L.between(x.norm(A), E), v), typeof s.heading == "number") {
              const T = b ? L.col(v, 2) : x.scale(L.col(v, 1), -1), C = Math.atan2(T[0], T[2]);
              v = L.mul(L.rotY(s.heading * Math.PI / 180 - C), v);
            }
          }
          g.R = v;
        } else y != null && y !== "free" && t.push(`${a}: orientation must be "flat", "keep" or "free"`);
        this.pins.push(g);
      }
    });
    const o = this.doc.root_fit !== !1;
    for (const s of [...new Set(this.pins.filter((r) => r.auto).map((r) => r.from))]) {
      const a = this.pins.filter((l) => l.from <= s + 1e-9 && l.to >= s - 1e-9).filter((l) => !l.late);
      this._aim(a, this.equipment.map((l, c) => l.evaluate(this.sampleEquipment(s)[c], null)));
      for (let l = 0; l < 6 && o; l++) {
        const c = n.fk(this.sampleValues(s));
        Ni(n, c, a, { fitRoot: !0, ik: !1 });
        for (const h of a) if (h.auto && h.from === s) {
          const d = n.effector(c, h.effector).pos;
          h.position = [d[0], h.ground ? this._groundAt(d[0], d[2], s) : d[1], d[2]];
        }
      }
    }
  }
  /**
   * Height of what a grounded contact stands on at (x, z): the floor, or the top of a low part of standing equipment
   * under it (a preacher bench's base plate, a platform). Feet pinned to the floor sank into base plates (2026-11-15).
   * Only surfaces up to 15 cm count: a seat or a box is stood on with a pin to its anchor, never by accident.
   */
  _groundAt(e, t, n) {
    this._groundSolids ??= /* @__PURE__ */ new Map();
    let o = this._groundSolids.get(n);
    if (!o) {
      const r = this.sampleEquipment(n);
      o = this.equipment.map((a, l) => !a.heldBy && !a.mount ? or({ eq: a, mats: a.evaluate(r[l], null).mats }, (c) => !c.joint) : null).filter((a) => a?.tris.length), this._groundSolids.set(n, o);
    }
    let s = 0;
    for (const r of o) for (const a of r.tris) {
      if (a.n[1] < 0.7) continue;
      const { a: l, b: c, c: h } = a, d = (c[2] - h[2]) * (l[0] - h[0]) + (h[0] - c[0]) * (l[2] - h[2]);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((c[2] - h[2]) * (e - h[0]) + (h[0] - c[0]) * (t - h[2])) / d, m = ((h[2] - l[2]) * (e - h[0]) + (l[0] - h[0]) * (t - h[2])) / d, _ = 1 - u - m;
      if (u < 0 || m < 0 || _ < 0) continue;
      const g = u * l[1] + m * c[1] + _ * h[1];
      g > s && g <= 0.15 && (s = g);
    }
    return s;
  }
  _segment(e) {
    const t = this.keys, n = t.length;
    if (n === 1) return [t[0], t[0], 0];
    this.loop ? e = (e % this.duration + this.duration) % this.duration : e = Math.min(Math.max(e, 0), this.duration);
    for (let s = 0; s < n - 1; s++) if (e <= t[s + 1].time) return [t[s], t[s + 1], (e - t[s].time) / (t[s + 1].time - t[s].time)];
    const o = this.duration - t[n - 1].time;
    return this.loop && o > 1e-9 ? [t[n - 1], t[0], (e - t[n - 1].time) / o] : [t[n - 1], t[n - 1], 0];
  }
  /** Interpolated canonical DOF values at time t (no pin solving). */
  sampleValues(e) {
    const [t, n, o] = this._segment(e), s = n.ease(Math.min(1, Math.max(0, o))), r = {};
    for (const a of this.dofKeys) r[a] = t.values[a] + (n.values[a] - t.values[a]) * s;
    for (const a of ["l", "r"]) {
      const l = (u) => `shoulder_${a}.${u}`, c = { plane: t.values[l("plane")], elevation: t.values[l("elevation")], rotation: t.values[l("rotation")] }, h = { plane: n.values[l("plane")], elevation: n.values[l("elevation")], rotation: n.values[l("rotation")] };
      if (c.plane == null || h.plane == null || Math.max(c.elevation, h.elevation) < 150 && Math.abs(c.plane - h.plane) <= 90) continue;
      const d = Ym(c, h, s, a);
      r[l("plane")] = d.plane, r[l("elevation")] = d.elevation, r[l("rotation")] = d.rotation;
    }
    return this.rig.adaptValues(r);
  }
  /** Interpolated muscle activation { selector: 0..1 } at time t. */
  sampleActivation(e) {
    const [t, n, o] = this._segment(e), s = n.ease(Math.min(1, Math.max(0, o))), r = {};
    for (const a of this.activationKeys) {
      const l = t.activation[a] ?? 0, c = n.activation[a] ?? 0;
      r[a] = l + (c - l) * s;
    }
    return r;
  }
  /** Interpolated equipment states [{position, rotation, dofs}] at time t. */
  sampleEquipment(e) {
    const [t, n, o] = this._segment(e), s = n.ease(Math.min(1, Math.max(0, o)));
    return this.equipment.map((r, a) => {
      const l = t.equipment[a], c = n.equipment[a], h = {};
      for (const d of Object.keys(l.dofs)) h[d] = ar(l.dofs[d], c.dofs[d], s);
      return { position: l.position.map((d, u) => ar(d, c.position[u], s)), rotation: l.rotation.map((d, u) => ar(d, c.rotation[u], s)), dofs: h };
    });
  }
  /**
   * Light props lie where the body uses them (2026-11-16, a tier-1 pilot): a medicine ball sat half in the floor, and a
   * back extension's pelvis missed the top of its exercise ball by 14 cm on every attempt because the ball stayed where
   * the animation put it. A ball, box, mat or roller is set on the floor (never in it), and one a body part rests on from
   * the start is moved, along the floor, to where that part is. Machines and benches are left where they are.
   */
  _placeProps() {
    const e = this.equipment.filter((o) => !o.heldBy && !o.mount && Vg.test(o.type));
    if (!e.length) return;
    const t = (o, s) => {
      o.base.position = o.base.position.map((r, a) => r + s[a]);
      for (const r of this.keys) r.equipment[o.index].position = r.equipment[o.index].position.map((a, l) => a + s[l]);
      this._solids = this._bodySolids = null, this._groundSolids = null;
    };
    for (const o of e) {
      const s = o.evaluate(this.keys[0].equipment[o.index], null);
      let r = 1 / 0;
      o.parts.forEach((a, l) => {
        const c = Gi(a, s.mats[l]);
        for (let h = 1; h < c.length; h += 3) r = Math.min(r, c[h]);
      }), Number.isFinite(r) && r < -2e-3 && (t(o, [0, -r, 0]), o.placed = { floor: +(-r).toFixed(3) });
    }
    const n = this.rig;
    for (let o = 0; o < 3; o++) for (const s of e) {
      const r = this.pins.filter((c) => c.eq === s && c.from <= 1e-9);
      if (!r.length) continue;
      const a = this.evaluate(0), l = [0, 0, 0];
      for (const c of r) {
        const h = n.effector(a.state, c.effector).pos, d = Jt(n, a.state, c).pos;
        l[0] += (h[0] - d[0]) / r.length, l[2] += (h[2] - d[2]) / r.length;
      }
      Math.hypot(l[0], l[2]) < 0.01 || (t(s, l), s.placed = { ...s.placed || {}, moved: +((s.placed?.moved || 0) + Math.hypot(l[0], l[2])).toFixed(3) });
    }
  }
  /** Point equipment pins at the current world position of their anchors. */
  _aim(e, t) {
    for (const n of e) {
      if (n.body) {
        this._aimBody(n);
        continue;
      }
      if (!n.eq) continue;
      const o = t[n.eq.index].anchors[n.anchorName];
      if (n.position = o.pos, n.radius = o.radius, n.axis = n.useAxis ? o.axis : null, n.normal = n.useNormal ? o.normal : null, n.plane = n.usePlane ? o.normal : null, n.onTop && o.axis) {
        const s = x.norm(o.axis), r = x.sub([0, 1, 0], x.scale(s, s[1])), a = x.len(r) > 1e-6 ? x.norm(r) : [0, 1, 0];
        n.normal = a, n.axis = null, n.position = x.add(o.pos, x.scale(a, (o.radius || 0.015) + 0.012));
      }
      n.surface = o.normal || null;
    }
  }
  /**
   * Toes bend up to lie on the floor rather than go through it: on the ball of the foot (a lunge's back foot, a calf
   * raise, a sprint start) a straight toe went 3 cm into the floor (a reviewer approved one anyway, 2026-11-15).
   * The tip of the big toe is kept at the floor by turning the toes about their own joint, within their range.
   */
  _toesOnFloor(e) {
    const t = this.rig;
    for (const n of ["l", "r"]) {
      const o = t.byName["toes_" + n], s = t.effectors["toes_" + n];
      if (!o || !s) continue;
      const r = x.add(s.position, [n === "r" ? 0.021 : -0.021, -15e-4, 0.0525]), a = () => t.pointOn(e, o.index, r)[1], l = a();
      if (l >= 3e-3) continue;
      const c = L.vec(e.R[o.index], L.col(o.W, 0)), h = (g) => {
        t.rotateSubtree(e, o.index, L.axisAngle(c, g)), t.positions(e);
      };
      h(0.05);
      const d = a() > l ? 1 : -1;
      h(-0.05);
      let u = 0, m = 74 * Math.PI / 180, _ = 0;
      if (h(d * m), !(a() < 3e-3)) {
        h(-d * m);
        for (let g = 0; g < 20; g++) {
          const p = (u + m) / 2;
          h(d * (p - _)), _ = p, a() < 3e-3 ? u = p : m = p;
        }
        h(d * (m - _));
      }
    }
  }
  /** A pin to a point on the body follows that point (solved after the trunk is placed, so it moves with it). */
  _aimBody(e) {
    const t = this._state;
    if (!t) return;
    const n = this.rig.effector(t, e.body);
    e.position = x.add(n.pos, L.vec(n.R, e.offset)), e.normal = e.bodyNormal ? x.norm(L.vec(n.R, e.bodyNormal)) : null;
  }
  _holders(e, t) {
    const n = {};
    return e.mount && (n.mount = this.rig.effector(t, e.mount.effector)), Oi[e.heldBy] ? n.hands = Oi[e.heldBy].map((o) => this.rig.effector(t, o)) : e.heldBy && (n.hand = this.rig.effector(t, e.heldBy)), n;
  }
  /**
   * Full evaluation at time t: FK, contacts, equipment.
   * Order: equipment that stands on its own is placed first and the body is fitted to it and to the floor;
   * then held / body-mounted equipment follows the body; finally limbs pinned to that equipment are solved.
   * Returns { state, values, time, residuals:[{effector, error}], equipment:[{ eq, mats, anchors }] }.
   */
  /**
   * Where each machine-driven DOF rests (a weight stack on its pile): the extreme of what drives it over the repetition
   * (the shortest cable, the lever at its start), so the stack sits down at one end of the rep and rises from there.
   */
  _coupleRests() {
    this._restPending = !1;
    const e = this.equipment.filter((s) => s.couplings?.some((r) => !s.coupleOff.has(r.dof)));
    if (!e.length) return;
    const t = new Map(e.map((s) => [s, s.couplings.map(() => 1 / 0)])), n = new Map(e.map((s) => [s, s.couplings.map(() => -1 / 0)])), o = 12;
    for (let s = 0; s <= o; s++) {
      const r = this.evaluate(Math.min(this.duration - 1e-6, s / o * this.duration));
      for (const a of r.equipment) t.has(a.eq) && a.src && a.src.forEach((l, c) => {
        t.get(a.eq)[c] = Math.min(t.get(a.eq)[c], l), n.get(a.eq)[c] = Math.max(n.get(a.eq)[c], l);
      });
    }
    for (const s of e) s.coupleRest = s.couplings.map((r, a) => r.factor >= 0 ? t.get(s)[a] : n.get(s)[a]);
  }
  evaluate(e) {
    (this._restPending ?? (this._restPending = this.equipment.some((b) => b.couplings?.some((A) => !b.coupleOff.has(A.dof))))) && this._coupleRests();
    const t = this.loop ? (e % this.duration + this.duration) % this.duration : Math.min(Math.max(e, 0), this.duration), n = this.sampleValues(t), o = this.rig;
    for (const b of this.pins) b.seed && t >= b.from - 1e-9 && t <= b.to + 1e-9 && Object.assign(n, b.seed);
    const s = o.fk(n), r = this.sampleEquipment(t);
    let a = this.equipment.map((b, A) => b.evaluate(r[A], null));
    const l = this.pins.filter((b) => t >= b.from - 1e-9 && t <= b.to + 1e-9), c = l.filter((b) => !b.late), h = l.filter((b) => b.late);
    this._aim(c, a), Ni(o, s, c, { fitRoot: this.doc.root_fit !== !1 }), c.length || n0(o, s, []);
    const d = () => {
      a = this.equipment.map((b, A) => b.heldBy || b.mount ? b.evaluate(r[A], this._holders(b, s)) : a[A]);
    };
    d(), h.length && (this._state = s, this._aim(h, a), this._state = null, Ni(o, s, h, { fitRoot: !1 }));
    const u = o.heldSamples ?? o.surfaceSamples;
    let m = null;
    const _ = /^(weight_plate|dumbbell|kettlebell|medicine_ball|sandbag|barbell|ez_bar|trap_bar)$/, g = (b) => b.mount && !b.heldBy && !b.onShoulders && _.test(b.type);
    if (u?.length && this.equipment.some((b) => b.heldBy || g(b))) {
      const b = u.length, A = new Float64Array(b * 3), E = new Float64Array(b * 3), T = new Float64Array(o.n * 12), C = new Float64Array(o.n * 9), S = () => {
        for (let ee = 0; ee < o.n; ee++) {
          const ue = o.segments[ee], _e = s.R[ee], G = L.mul(_e, ue.SB), N = ue.center, Y = s.p[ee];
          for (let Z = 0; Z < 9; Z++)
            T[ee * 12 + Z] = G[Z], C[ee * 9 + Z] = _e[Z];
          T[ee * 12 + 9] = Y[0] - (G[0] * N[0] + G[1] * N[1] + G[2] * N[2]), T[ee * 12 + 10] = Y[1] - (G[3] * N[0] + G[4] * N[1] + G[5] * N[2]), T[ee * 12 + 11] = Y[2] - (G[6] * N[0] + G[7] * N[1] + G[8] * N[2]);
        }
        for (let ee = 0; ee < b; ee++) {
          const ue = u[ee], _e = ue.segment * 12, G = ue.segment * 9, N = ue.p[0], Y = ue.p[1], Z = ue.p[2], de = ue.n[0], we = ue.n[1], Me = ue.n[2];
          A[ee * 3] = T[_e] * N + T[_e + 1] * Y + T[_e + 2] * Z + T[_e + 9], A[ee * 3 + 1] = T[_e + 3] * N + T[_e + 4] * Y + T[_e + 5] * Z + T[_e + 10], A[ee * 3 + 2] = T[_e + 6] * N + T[_e + 7] * Y + T[_e + 8] * Z + T[_e + 11], E[ee * 3] = C[G] * de + C[G + 1] * we + C[G + 2] * Me, E[ee * 3 + 1] = C[G + 3] * de + C[G + 4] * we + C[G + 5] * Me, E[ee * 3 + 2] = C[G + 6] * de + C[G + 7] * we + C[G + 8] * Me;
        }
      }, M = 0.05, D = 0.018 * 0.018, W = (ee) => Math.floor(ee / M) + 512, k = /* @__PURE__ */ new Map(), q = (ee, ue, _e) => ee * 1048576 + ue * 1024 + _e, ne = () => {
        k.clear();
        for (let ee = 0; ee < b; ee++) {
          const ue = q(W(A[ee * 3]), W(A[ee * 3 + 1]), W(A[ee * 3 + 2]));
          let _e = k.get(ue);
          _e || k.set(ue, _e = []), _e.push(ee);
        }
      }, O = (ee, ue, _e) => {
        let G = 0, N = 0, Y = 0, Z = 0, de = 0;
        const we = W(ee), Me = W(ue), Se = W(_e);
        for (let Je = -1; Je <= 1; Je++) for (let U = -1; U <= 1; U++) for (let gt = -1; gt <= 1; gt++) {
          const je = k.get(q(we + Je, Me + U, Se + gt));
          if (je)
            for (const Ne of je) {
              const le = ee - A[Ne * 3], tt = ue - A[Ne * 3 + 1], De = _e - A[Ne * 3 + 2], P = le * le + tt * tt + De * De;
              if (P > M * M) continue;
              const w = Math.exp(-P / D) + 1e-9;
              G += w, N += w * (le * E[Ne * 3] + tt * E[Ne * 3 + 1] + De * E[Ne * 3 + 2]), Y += w * E[Ne * 3], Z += w * E[Ne * 3 + 1], de += w * E[Ne * 3 + 2];
            }
        }
        if (G < 1e-6) return null;
        const Te = Math.hypot(Y, Z, de) || 1;
        return { d: N / G, n: [Y / Te, Z / Te, de / Te] };
      }, $ = (ee, ue) => {
        let _e = 0, G = null;
        for (let N = 0; N < ee.length; N += 3) {
          const Y = O(ee[N], ee[N + 1], ee[N + 2]);
          Y && ue - Y.d > _e && (_e = ue - Y.d, G = Y.n);
        }
        return { depth: Math.min(_e, 0.06), dir: G };
      }, F = S, ie = (ee) => {
        if (ee._probe) return ee._probe;
        const ue = ee.collision ?? So(ee).positions, _e = /* @__PURE__ */ new Set(), G = [];
        for (let N = 0; N < ue.length; N += 3) {
          const Y = `${Math.round(ue[N] / 0.025)},${Math.round(ue[N + 1] / 0.025)},${Math.round(ue[N + 2] / 0.025)}`;
          _e.has(Y) || (_e.add(Y), G.push(ue[N], ue[N + 1], ue[N + 2]));
        }
        return ee._probe = new Float32Array(G);
      }, pe = () => {
        F(), ne();
      };
      for (let ee = 0; ee < this.equipment.length; ee++) {
        const ue = this.equipment[ee];
        if (!ue.heldBy || ue.heldPart < 0 || !(ue.gripPair || ue.gripOne)) continue;
        const _e = ue.heldBy === "hands" && !ue.split && !ue.neutralGrip(), G = () => {
          let Y = { depth: 0, dir: null };
          if (_e) {
            const Z = a[ee].anchors[ue.gripPair[0]], de = a[ee].anchors[ue.gripPair[1]], we = [];
            for (let Me = -0.15; Me <= 1.1501; Me += 0.05) we.push(Z.pos[0] + (de.pos[0] - Z.pos[0]) * Me, Z.pos[1] + (de.pos[1] - Z.pos[1]) * Me, Z.pos[2] + (de.pos[2] - Z.pos[2]) * Me);
            Y = $(we, (Z.radius || 0.015) + 2e-3);
            for (const Me of ue.driven) {
              const Se = Gi({ positions: ie(ue.parts[Me]) }, a[ee].mats[Me]), Te = [];
              for (let U = 0; U < Se.length; U += 3) Math.hypot(Se[U] - Z.pos[0], Se[U + 1] - Z.pos[1], Se[U + 2] - Z.pos[2]) > 0.1 && Math.hypot(Se[U] - de.pos[0], Se[U + 1] - de.pos[1], Se[U + 2] - de.pos[2]) > 0.1 && Te.push(Se[U], Se[U + 1], Se[U + 2]);
              const Je = $(Te, 2e-3);
              Je.dir && Je.depth > Y.depth && (Y = Je);
            }
          } else
            for (const Z of ue.driven) {
              const de = $(Gi({ positions: ie(ue.parts[Z]) }, a[ee].mats[Z]), 2e-3);
              de.dir && de.depth > Y.depth && (Y = de);
            }
          return Y;
        };
        for (let Y = 0; Y < 5; Y++) {
          pe();
          const Z = G();
          if (!Z.dir || Z.depth < 1e-3) break;
          const de = x.scale(Z.dir, Z.depth), we = Oi[ue.heldBy] ?? [ue.heldBy];
          Ni(o, s, we.map((Me) => ({ effector: Me, position: x.add(o.effector(s, Me).pos, de) })), { fitRoot: !1 }), d(), h.length && this._aim(h, a);
        }
        pe();
        const N = G();
        N.dir && N.depth > (m?.depth ?? 0) && (m = { id: ue.id, depth: N.depth });
      }
      if (this.equipment.some(g)) {
        pe();
        for (let ee = 0; ee < this.equipment.length; ee++) {
          const ue = this.equipment[ee];
          if (g(ue))
            for (let _e = 0; _e < ue.parts.length; _e++) {
              const G = $(Gi({ positions: ie(ue.parts[_e]) }, a[ee].mats[_e]), 0);
              G.dir && G.depth > (m?.depth ?? 0) && (m = { id: ue.id, depth: G.depth });
            }
        }
      }
    }
    const p = this.equipment.map((b, A) => [b, A]).filter(([b]) => b.heldBy && b.heldPart >= 0 && (b.gripPair || b.gripOne));
    if (p.length) {
      this._solids ??= this.equipment.map((b, A) => !b.heldBy && !b.mount ? or({ eq: b, mats: a[A].mats }, (E) => !E.joint) : null).filter((b) => b?.tris.length);
      for (const b of this._solids) b.vox === void 0 && Yl(b);
      for (const [b, A] of p) for (let E = 0; E < 4; E++) {
        const T = hg({ eq: b, mats: a[A].mats });
        let C = 0;
        const S = [0, 0, 0];
        for (const ne of T) {
          ne[1] < 0 && (C = Math.max(C, -ne[1]), S[1] += -ne[1]);
          for (const O of this._solids) {
            const $ = O.vox, F = $ && Math.floor((ne[0] - $.o[0]) / $.size), ie = $ && Math.floor((ne[1] - $.o[1]) / $.size), pe = $ && Math.floor((ne[2] - $.o[2]) / $.size);
            if ($ && (F < 0 || ie < 0 || pe < 0 || F >= $.n[0] || ie >= $.n[1] || pe >= $.n[2] || $.S[$.at(F, ie, pe)] !== 3)) continue;
            const ee = Jr(O, ne);
            if (!ee.d) continue;
            const ue = ee.d * (ee.n[1] < -0.3 ? 0.2 : 1);
            C = Math.max(C, ee.d);
            for (let _e = 0; _e < 3; _e++) S[_e] += ue * ee.n[_e];
          }
        }
        const M = Math.hypot(...S), D = M > 1e-9 ? S.map((ne) => ne / M) : null, W = C - 8e-3;
        if (!D || W < 1e-3) break;
        const k = x.scale(D, W), q = Oi[b.heldBy] ?? [b.heldBy];
        Ni(o, s, q.map((ne) => ({ effector: ne, position: x.add(o.effector(s, ne).pos, k) })), { fitRoot: !1 }), d(), h.length && this._aim(h, a);
      }
    }
    const f = o.surfaceSamples;
    if (f?.length && this.equipment.some((b) => !b.heldBy && !b.mount)) {
      if (!this._bodySolids) {
        this._bodySolids = this.equipment.map((E, T) => !E.heldBy && !E.mount ? or({ eq: E, mats: a[T].mats }, (C) => !C.joint) : null).filter((E) => E?.tris.length);
        for (const E of this._bodySolids)
          Yl(E), E.box = E.tris.reduce((T, C) => {
            for (const S of [C.a, C.b, C.c]) for (let M = 0; M < 3; M++)
              T[0][M] = Math.min(T[0][M], S[M]), T[1][M] = Math.max(T[1][M], S[M]);
            return T;
          }, [[1 / 0, 1 / 0, 1 / 0], [-1 / 0, -1 / 0, -1 / 0]]);
      }
      const b = 0.015, A = l.filter((E) => E.eq && !E.eq.heldBy).map((E) => Jt(o, s, E).pos);
      for (let E = 0; E < 4 && this._bodySolids.length; E++) {
        let T = 0;
        const C = [0, 0, 0];
        for (let D = 0; D < f.length; D += 2) {
          const W = f[D], k = o.pointOn(s, W.segment, W.p);
          if (!A.some((q) => (k[0] - q[0]) ** 2 + (k[1] - q[1]) ** 2 + (k[2] - q[2]) ** 2 < 0.01))
            for (const q of this._bodySolids) {
              const ne = q.box;
              if (k[0] < ne[0][0] || k[1] < ne[0][1] || k[2] < ne[0][2] || k[0] > ne[1][0] || k[1] > ne[1][1] || k[2] > ne[1][2]) continue;
              const O = dg(q, k);
              if (O) {
                T = Math.max(T, O.d);
                for (let $ = 0; $ < 3; $++) C[$] += O.d * O.n[$];
              }
            }
        }
        const S = Math.hypot(...C), M = T - b;
        if (S < 1e-9 || M < 2e-3) break;
        s.rootPos = x.add(s.rootPos, x.scale(C.map((D) => D / S), M)), o.positions(s), this._state = s, this._aim(l, a), this._state = null, Ni(o, s, l, { fitRoot: !1 }), d();
      }
    }
    const y = l.map((b) => ({ effector: b.effector, to: b.eq ? `${b.eq.id}.${b.anchorName}` : b.body ? `body.${b.body}` : null, error: Math.max(0, Hg(o, s, b) - (b.implicit ? 0.025 : 0)) }));
    this._toesOnFloor(s);
    let v = null;
    for (const b of a) for (const A of b.cables || []) {
      v ??= wg(o, s);
      const E = Eg(A.a, A.b, v, A.radius);
      E.points.length > 2 && Jc(b.mats, A, E.points.slice(0, o0 + 2)), A.bend = E.bend, A.around = E.around;
    }
    return { state: s, values: n, time: t, residuals: y, inside: m, equipment: this.equipment.map((b, A) => ({ eq: b, mats: a[A].mats, anchors: a[A].anchors, dofs: a[A].dofs, src: a[A].src, cables: a[A].cables })) };
  }
}
function Hg(i, e, t) {
  return x.dist(i.effector(e, t.effector).pos, Jt(i, e, t).pos);
}
const Vg = /^(stability_ball|bosu_ball|medicine_ball|plyo_box|foam_roller|massage_ball|mat|weight_plate|sandbag|kettlebell|dumbbell|sliders|ab_wheel)$/;
function Gg(i, e) {
  const { nv: t, nt: n } = i;
  let o = 0;
  const s = new Float32Array(e, o, t * 3);
  o += t * 12;
  const r = new Uint8Array(e, o, t * 4);
  o += t * 4;
  const a = new Uint8Array(e, o, t * 4);
  o += t * 4;
  const l = new Uint16Array(e, o, t);
  o += t * 2, o += (4 - o % 4) % 4;
  const c = new Uint32Array(e, o, n * 3);
  return { nv: t, nt: n, positions: s, bones: r, weights: a, partIndex: l, indices: c, parts: i.parts.map(([h, d, u, m]) => ({ v0: h, vn: d, t0: u, tn: m })) };
}
const c0 = /* @__PURE__ */ new Set(["muscle", "skin", "cloth"]);
function Wg(i, e, t, n, o = new Float32Array(i.nv * 3)) {
  const { positions: s, bones: r, weights: a, partIndex: l, nv: c } = i;
  for (let h = 0; h < c; h++) {
    const d = n[l[h]] ? t : e, u = s[h * 3], m = s[h * 3 + 1], _ = s[h * 3 + 2];
    let g = 0, p = 0, f = 0;
    for (let y = 0; y < 4; y++) {
      const v = a[h * 4 + y];
      if (!v) continue;
      const b = r[h * 4 + y] * 12, A = v / 255;
      g += A * (d[b] * u + d[b + 1] * m + d[b + 2] * _ + d[b + 3]), p += A * (d[b + 4] * u + d[b + 5] * m + d[b + 6] * _ + d[b + 7]), f += A * (d[b + 8] * u + d[b + 9] * m + d[b + 10] * _ + d[b + 11]);
    }
    o[h * 3] = g, o[h * 3 + 1] = p, o[h * 3 + 2] = f;
  }
  return o;
}
const An = {
  bone: [0.93, 0.9, 0.82],
  muscle: [0.88, 0.87, 0.84],
  active: [0.86, 0.06, 0.03],
  mid: [1, 0.45, 0.06],
  selected: [0.2, 0.75, 1],
  skin: [0.8, 0.6, 0.5],
  hair: [0.12, 0.08, 0.06],
  sclera: [0.92, 0.91, 0.88],
  iris: [0.28, 0.16, 0.08]
};
function Xg(i, e = [0, 0, 0]) {
  const t = An.muscle, n = An.mid, o = An.active;
  if (i <= 0)
    return e[0] = t[0], e[1] = t[1], e[2] = t[2], e;
  const s = Math.min(1, i);
  for (let r = 0; r < 3; r++) e[r] = s < 0.5 ? t[r] + (n[r] - t[r]) * (s / 0.5) : n[r] + (o[r] - n[r]) * ((s - 0.5) / 0.5);
  return e;
}
const qg = {
  chest: ["pectoralis_major"],
  pecs: ["pectoralis_major"],
  upper_chest: ["clavicular_head_of_pectoralis_major"],
  lower_chest: ["abdominal_part_of_pectoralis_major", "sternocostal_head_of_pectoralis_major"],
  // The source model has its 'ascending' and 'descending' trapezius labels swapped (its 'ascending' part is the one on
  // the neck), so the aliases point at the mesh that is actually there.
  lats: ["latissimus_dorsi"],
  traps: ["trapezius"],
  upper_traps: ["ascending_part_of_trapezius"],
  mid_traps: ["transverse_part_of_trapezius"],
  lower_traps: ["descending_part_of_trapezius"],
  rhomboids: ["rhomboid_major", "rhomboid_minor"],
  delts: ["deltoid"],
  shoulders: ["deltoid"],
  front_delts: ["clavicular_part_of_deltoid"],
  anterior_deltoid: ["clavicular_part_of_deltoid"],
  side_delts: ["acromial_part_of_deltoid"],
  lateral_deltoid: ["acromial_part_of_deltoid"],
  middle_deltoid: ["acromial_part_of_deltoid"],
  rear_delts: ["scapular_spinal_part_of_deltoid"],
  posterior_deltoid: ["scapular_spinal_part_of_deltoid"],
  rotator_cuff: ["supraspinatus", "infraspinatus", "teres_minor", "subscapularis"],
  biceps: ["biceps_brachii"],
  triceps: ["triceps_brachii"],
  brachialis: ["brachialis"],
  forearms: ["anterior_compartment_of_forearm", "posterior_compartment_of_forearm"],
  forearm_flexors: ["anterior_compartment_of_forearm"],
  forearm_extensors: ["posterior_compartment_of_forearm"],
  abs: ["rectus_abdominis"],
  obliques: ["external_abdominal_oblique", "internal_abdominal_oblique"],
  core: ["rectus_abdominis", "external_abdominal_oblique", "internal_abdominal_oblique", "transversus_abdominis"],
  serratus: ["serratus_anterior"],
  erectors: ["erector_spinae"],
  lower_back: ["erector_spinae", "multifidus_lumborum", "quadratus_lumborum"],
  spinal_erectors: ["erector_spinae"],
  glutes: ["gluteus_maximus", "gluteus_medius", "gluteus_minimus"],
  quads: ["rectus_femoris", "vastus_lateralis", "vastus_medialis", "vastus_intermedius"],
  quadriceps: ["rectus_femoris", "vastus_lateralis", "vastus_medialis", "vastus_intermedius"],
  hamstrings: ["long_head_of_biceps_femoris", "short_head_of_biceps_femoris", "semitendinosus", "semimembranosus"],
  biceps_femoris: ["long_head_of_biceps_femoris", "short_head_of_biceps_femoris"],
  adductors: ["adductor_brevis", "adductor_longus", "adductor_magnus", "adductor_minimus", "gracilis", "pectineus"],
  abductors: ["gluteus_medius", "gluteus_minimus"],
  hip_flexors: ["iliacus", "psoas_major", "rectus_femoris"],
  iliopsoas: ["iliacus", "psoas_major"],
  calves: ["lateral_head_of_gastrocnemius", "medial_head_of_gastrocnemius", "soleus"],
  gastrocnemius: ["lateral_head_of_gastrocnemius", "medial_head_of_gastrocnemius"],
  shins: ["tibialis_anterior"],
  neck: ["sternocleidomastoid", "splenius_capitis", "scalenus_anterior", "scalenus_medius"]
}, $g = (i) => String(i).toLowerCase().replace(/\bmuscles?\b/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
class jg {
  constructor(e) {
    this.parts = e, this.muscles = e.map((t, n) => ({ ...t, index: n, base: t.side ? t.id.slice(0, -2) : t.id })).filter((t) => t.kind === "muscle");
  }
  /** Resolve a selector to part indices. Accepts ids ("triceps_brachii"), a side suffix ("_l"/"_r"), group names and gym aliases. */
  resolve(e) {
    let t = $g(e), n = "";
    const o = t.match(/^(.*)_(l|r|left|right)$/);
    o && !this.muscles.some((a) => a.id === t) && (t = o[1], n = o[2][0]);
    const s = qg[t] || [t], r = /* @__PURE__ */ new Set();
    for (const a of s) {
      let l = this.muscles.filter((c) => c.base === a || c.id === a || c.groups.includes(a));
      l.length || (l = this.muscles.filter((c) => ("_" + c.base + "_").includes("_" + a + "_")));
      for (const c of l) (!n || c.side === n || !c.side) && r.add(c.index);
    }
    return [...r];
  }
  /** Unique muscle names (without side), for listings. */
  names() {
    return [...new Set(this.muscles.map((e) => e.base))].sort();
  }
}
function h0(i, e, t = new Float32Array(i.parts.length), n = /* @__PURE__ */ new Map()) {
  t.fill(0);
  for (const [o, s] of Object.entries(e)) {
    if (!(s > 0)) continue;
    let r = n.get(o);
    r || (r = i.resolve(o), n.set(o, r));
    for (const a of r) s > t[a] && (t[a] = s);
  }
  return t;
}
const Bg = { primary: 1, secondary: 0.6, stabilizers: 0.3 };
function Yg(i, e, t, n = null, o = new Float32Array(i.length * 3), s = /* @__PURE__ */ new Map()) {
  const r = h0(e, t, void 0, s);
  Object.values(t).some((l) => l > 0);
  const a = [0, 0, 0];
  for (let l = 0; l < i.length; l++) {
    if (n && n.has(l)) {
      o.set(An.selected, l * 3);
      continue;
    }
    const c = i[l].kind;
    if (c !== "muscle") {
      o.set(c === "skin" ? An.skin : c === "hair" ? An.hair : c === "eye" ? /^iris/.test(i[l].id) ? An.iris : An.sclera : An.bone, l * 3);
      continue;
    }
    Xg(r[l], a), o.set(a, l * 3);
  }
  return o;
}
function Zg(i, e) {
  const t = {};
  for (const [n, o] of Object.entries(i.roles)) for (const s of o) t[s] = Bg[n];
  if (i.activationKeys.length) {
    for (const n of Object.keys(t)) t[n] = 0;
    Object.assign(t, i.sampleActivation(e));
  }
  return t;
}
function Kg(i, e) {
  const { nv: t, nt: n } = i;
  let o = 0;
  const s = (f, y) => {
    const v = new f(e, o, y);
    return o += v.byteLength, v;
  }, r = s(Float32Array, t * 3), a = s(Float32Array, t * 2), l = s(Uint8Array, t * 4), c = s(Uint8Array, t * 4), h = s(Uint32Array, t), d = s(Uint16Array, t);
  o += (4 - o % 4) % 4;
  const u = s(Uint32Array, n * 3), m = s(Int16Array, i.morphs.length * t * 3), _ = i.parts.map((f, y) => ({ ...f, index: y })), g = Object.fromEntries(_.map((f) => [f.id, f])), p = new Uint8Array(t);
  for (const f of _) p.fill(f.index, f.v0, f.v0 + f.vn);
  return { sole: i.sole ?? 0, nv: t, nt: n, positions: r, uv: a, bones: l, weights: c, cover: h, map: d, indices: u, morphs: m, morphNames: i.morphs, morphScale: i.morph_scale, parts: _, byId: g, partOfVertex: p, skins: i.skins, matrices: i.matrices, effectorMorphs: i.effector_morphs || {} };
}
function d0(i, e) {
  const t = e.sex === "female" ? 1 : 0, n = Math.max(0, Math.min(1, e.body_fat ?? 0.25)), o = Math.max(0, Math.min(1, (n - 0.5) / 0.15)), s = Math.max(0, (n - 0.65) / 0.35), r = Math.max(0, (0.5 - n) / 0.5) * 0.7, a = Math.max(0, Math.min(1.35, (t ? 0.68 : 0.82) + (e.muscle * (0.5 * e.muscle_arms + 0.5 * e.muscle_torso) - 1) * 1.1)) * (1 - 0.3 * o - 0.2 * s), l = { female: t, muscle_m: a * (1 - t), muscle_f: a * t, fat_m: o * (1 - t), fat_f: o * t, lean_m: r * (1 - t), lean_f: r * t, obese_m: s * (1 - t), obese_f: s * t };
  return i.morphNames.map((c) => l[c] ?? 0);
}
function u0(i, e, t = new Float32Array(i.nv * 3)) {
  t.set(i.positions);
  const n = i.nv * 3, o = i.morphs;
  return e.forEach((s, r) => {
    if (!s) return;
    const a = s * i.morphScale, l = r * n;
    for (let c = 0; c < n; c++) t[c] += o[l + c] * a;
  }), t;
}
function Jg(i, e, t, n = new Float32Array(i.nv * 3)) {
  const { bones: o, weights: s, nv: r } = i;
  for (let a = 0; a < r; a++) {
    const l = e[a * 3], c = e[a * 3 + 1], h = e[a * 3 + 2];
    let d = 0, u = 0, m = 0;
    for (let _ = 0; _ < 4; _++) {
      const g = s[a * 4 + _];
      if (!g) continue;
      const p = o[a * 4 + _] * 12, f = g / 255;
      d += f * (t[p] * l + t[p + 1] * c + t[p + 2] * h + t[p + 3]), u += f * (t[p + 4] * l + t[p + 5] * c + t[p + 6] * h + t[p + 7]), m += f * (t[p + 8] * l + t[p + 9] * c + t[p + 10] * h + t[p + 11]);
    }
    n[a * 3] = d, n[a * 3 + 1] = u, n[a * 3 + 2] = m;
  }
  return n;
}
function Qg(i, e, t = i.body) {
  const n = d0(e, t), o = n.length;
  i.effectorOffsets = {};
  for (const [O, $] of Object.entries(e.effectorMorphs || {})) {
    const F = [0, 0, 0];
    for (let ie = 0; ie < o; ie++) if (n[ie]) for (let pe = 0; pe < 3; pe++) F[pe] += n[ie] * $[ie][pe];
    i.effectorOffsets[O] = F;
  }
  i.clearance = null;
  const s = i.fk(i.neutralValues()), r = e.parts[0], a = r.v0, l = r.v0 + r.vn, c = u0(e, n), h = Jg(e, c, i.personaMatrices(s)), d = i.matrixNames, u = d.map((O) => /^(pelvis|l\d|thorax)$/.test(O) ? 1 : /^(humerus|ulna|radius|forearm_tw\d|hand|thumb\d|finger\d+)_l$/.test(O) ? 2 : /^femur_l$/.test(O) ? 3 : /^tibia_l$/.test(O) ? 4 : 0), m = s.p[i.byName.humerus_l.index], _ = s.p[i.byName.femur_l.index], g = 0.02, p = -0.2, f = 130, y = new Float32Array(f).fill(-1), v = [], b = [];
  for (let O = a; O < l; O++) {
    const $ = u[e.bones[O * 4]], F = h[O * 3], ie = h[O * 3 + 1];
    if ($ === 1 && F > 0 && ie < m[1] - 0.09 || $ === 3) {
      const pe = Math.floor((ie - p) / g);
      pe >= 0 && pe < f && F > y[pe] && (y[pe] = F);
    }
    $ === 2 && Math.hypot(F - m[0], ie - m[1]) > 0.14 && v.push(F - m[0], ie - m[1]), ($ === 3 || $ === 4) && _[1] - ie > 0.09 && b.push(F - _[0], ie - _[1]);
  }
  const A = (O, $, F) => {
    for (let ie = 0; ie <= F; ie += 0.5) {
      const pe = Math.cos(ie * Math.PI / 180), ee = Math.sin(ie * Math.PI / 180);
      let ue = 0;
      for (let _e = 0; _e < O.length; _e += 2) $(O[_e] * pe - O[_e + 1] * ee, O[_e] * ee + O[_e + 1] * pe) && ue++;
      if (ue * 2 <= 0.01 * O.length) return ie;
    }
    return F;
  }, E = A(v, (O, $) => {
    const F = Math.floor((m[1] + $ - p) / g);
    return F >= 0 && F < f && y[F] - (m[0] + O) > 0.015;
  }, 14), T = A(b, (O) => _[0] + O < -0.02, 7);
  i.clearance = { arm: E, hip: T };
  const C = i.byName.pelvis.center[1] - 0.12, S = i.byName.thorax.center[1] + 0.3, M = 9, D = new Array(M).fill(-1), W = new Array(M).fill(-1);
  for (let O = a; O < l; O++) {
    if (u[e.bones[O * 4]] !== 1) continue;
    const $ = Math.floor((c[O * 3 + 1] - C) / (S - C) * M);
    $ < 0 || $ >= M || ((D[$] < 0 || c[O * 3 + 2] > c[D[$] * 3 + 2]) && (D[$] = O), (W[$] < 0 || c[O * 3 + 2] < c[W[$] * 3 + 2]) && (W[$] = O));
  }
  const k = new Float32Array((l - a) * 3), q = e.indices;
  for (let O = r.t0 * 3; O < (r.t0 + r.tn) * 3; O += 3) {
    const $ = q[O], F = q[O + 1], ie = q[O + 2], pe = c[F * 3] - c[$ * 3], ee = c[F * 3 + 1] - c[$ * 3 + 1], ue = c[F * 3 + 2] - c[$ * 3 + 2], _e = c[ie * 3] - c[$ * 3], G = c[ie * 3 + 1] - c[$ * 3 + 1], N = c[ie * 3 + 2] - c[$ * 3 + 2], Y = ee * N - ue * G, Z = ue * _e - pe * N, de = pe * G - ee * _e;
    for (const we of [$, F, ie]) {
      const Me = (we - a) * 3;
      k[Me] += Y, k[Me + 1] += Z, k[Me + 2] += de;
    }
  }
  const ne = d.map((O) => /^(pelvis|l\d|thorax|femur_[lr])$/.test(O));
  i.surfaceSamples = [], i._floorProbes = null;
  for (let O = a, $ = 0; O < l; O++) {
    if (!ne[e.bones[O * 4]] || $++ % 4) continue;
    const F = (O - a) * 3, ie = Math.hypot(k[F], k[F + 1], k[F + 2]) || 1;
    i.surfaceSamples.push({ segment: e.bones[O * 4], p: [c[O * 3], c[O * 3 + 1], c[O * 3 + 2]], n: [k[F] / ie, k[F + 1] / ie, k[F + 2] / ie] });
  }
  return i.surfaceProbes = [...D, ...W].filter((O) => O >= 0).map((O) => ({ segment: e.bones[O * 4], p: [c[O * 3], c[O * 3 + 1], c[O * 3 + 2]] })), i.clearance;
}
const e_ = /* @__PURE__ */ new Set(["muscle", "skin"]);
function t_(i, e, t = i.parts) {
  const n = t.map((N) => c0.has(N.kind)), o = t.map((N) => e_.has(N.kind));
  i.effectorOffsets = {}, i.clearance = null;
  const s = i.fk(i.neutralValues()), r = Wg(e, i.skinMatrices(s, "bone"), i.skinMatrices(s, "muscle"), n), { positions: a, bones: l, partIndex: c, indices: h, nv: d } = e, u = i.skinNames ?? i.segments.map((N) => N.name), m = u.map((N) => /^(pelvis|l\d|thorax)$/.test(N) ? 1 : /^(humerus|ulna|radius|forearm_q\d|hand|thumb\d|finger\d+)_l$/.test(N) ? 2 : /^femur_l$/.test(N) ? 3 : /^tibia_l$/.test(N) ? 4 : 0), _ = s.p[i.byName.humerus_l.index], g = s.p[i.byName.femur_l.index], p = 0.02, f = -0.2, y = 130, v = new Float32Array(y).fill(-1), b = [], A = [];
  for (let N = 0; N < d; N++) {
    if (!o[c[N]]) continue;
    const Y = m[l[N * 4]], Z = r[N * 3], de = r[N * 3 + 1];
    if (Y === 1 && Z > 0 && de < _[1] - 0.09 || Y === 3) {
      const we = Math.floor((de - f) / p);
      we >= 0 && we < y && Z > v[we] && (v[we] = Z);
    }
    Y === 2 && Math.hypot(Z - _[0], de - _[1]) > 0.14 && b.push(Z - _[0], de - _[1]), (Y === 3 || Y === 4) && g[1] - de > 0.09 && A.push(Z - g[0], de - g[1]);
  }
  const E = (N, Y, Z) => {
    for (let de = 0; de <= Z; de += 0.5) {
      const we = Math.cos(de * Math.PI / 180), Me = Math.sin(de * Math.PI / 180);
      let Se = 0;
      for (let Te = 0; Te < N.length; Te += 2) Y(N[Te] * we - N[Te + 1] * Me, N[Te] * Me + N[Te + 1] * we) && Se++;
      if (Se * 2 <= 0.01 * N.length) return de;
    }
    return Z;
  }, T = E(b, (N, Y) => {
    const Z = Math.floor((_[1] + Y - f) / p);
    return Z >= 0 && Z < y && v[Z] - (_[0] + N) > 0.015;
  }, 14), C = E(A, (N) => g[0] + N < -0.02, 7);
  i.clearance = { arm: T, hip: C };
  const S = i.byName.pelvis.center[1] - 0.12, M = i.byName.thorax.center[1] + 0.3, D = 9, W = new Array(D).fill(-1), k = new Array(D).fill(-1);
  for (let N = 0; N < d; N++) {
    if (!o[c[N]] || m[l[N * 4]] !== 1) continue;
    const Y = Math.floor((a[N * 3 + 1] - S) / (M - S) * D);
    Y < 0 || Y >= D || ((W[Y] < 0 || a[N * 3 + 2] > a[W[Y] * 3 + 2]) && (W[Y] = N), (k[Y] < 0 || a[N * 3 + 2] < a[k[Y] * 3 + 2]) && (k[Y] = N));
  }
  i.surfaceProbes = [...W, ...k].filter((N) => N >= 0).map((N) => ({ segment: l[N * 4], p: [a[N * 3], a[N * 3 + 1], a[N * 3 + 2]] }));
  const q = new Float32Array(d * 3);
  for (let N = 0; N < h.length; N += 3) {
    const Y = h[N], Z = h[N + 1], de = h[N + 2];
    if (!o[c[Y]]) continue;
    const we = a[Z * 3] - a[Y * 3], Me = a[Z * 3 + 1] - a[Y * 3 + 1], Se = a[Z * 3 + 2] - a[Y * 3 + 2], Te = a[de * 3] - a[Y * 3], Je = a[de * 3 + 1] - a[Y * 3 + 1], U = a[de * 3 + 2] - a[Y * 3 + 2], gt = Me * U - Se * Je, je = Se * Te - we * U, Ne = we * Je - Me * Te;
    for (const le of [Y, Z, de])
      q[le * 3] += gt, q[le * 3 + 1] += je, q[le * 3 + 2] += Ne;
  }
  const ne = /^(pelvis|l\d|thorax|femur_[lr])$/, O = /^(pelvis|l\d|thorax|femur_[lr]|head|c\d|tibia_[lr])$/, $ = u.indexOf("head");
  let F = [0, 0, 0], ie = 0;
  for (let N = 0; N < d; N++) l[N * 4] === $ && (F[0] += a[N * 3], F[1] += a[N * 3 + 1], F[2] += a[N * 3 + 2], ie++);
  ie && (F = F.map((N) => N / ie));
  const pe = (N, Y, Z) => {
    const de = [Z[0] - Y[0], Z[1] - Y[1], Z[2] - Y[2]], we = de[0] ** 2 + de[1] ** 2 + de[2] ** 2, Me = ((N[0] - Y[0]) * de[0] + (N[1] - Y[1]) * de[1] + (N[2] - Y[2]) * de[2]) / we;
    return [N[0] - Y[0] - Me * de[0], N[1] - Y[1] - Me * de[1], N[2] - Y[2] - Me * de[2]];
  }, ee = (N, Y) => {
    const Z = u[N] ?? "";
    if (/^femur_/.test(Z)) return pe(Y, i.byName[Z].center, i.byName[Z.replace("femur", "tibia")].center);
    if (/^tibia_/.test(Z)) return pe(Y, i.byName[Z].center, i.byName[Z.replace("tibia", "foot")].center);
    if (/^c\d$/.test(Z)) return pe(Y, i.byName.c7.center, F);
    if (Z === "head") return [Y[0] - F[0], Y[1] - F[1], Y[2] - F[2]];
    const de = i.byName.thorax.center;
    return [Y[0], 0, Y[2] - de[2] - 0.03];
  }, ue = 0.012, _e = (N, Y, Z) => `${Math.floor(N / ue)},${Math.floor(Y / ue)},${Math.floor(Z / ue)}`, G = (N) => {
    const Y = u.map((Se) => N.test(Se)), Z = /* @__PURE__ */ new Set(), de = [];
    for (let Se = 0; Se < d; Se++) o[c[Se]] && Y[l[Se * 4]] && Z.add(_e(a[Se * 3], a[Se * 3 + 1], a[Se * 3 + 2]));
    for (let Se = 0, Te = 0; Se < d; Se++) {
      if (!o[c[Se]] || !Y[l[Se * 4]] || Te++ % 3) continue;
      const Je = Math.hypot(q[Se * 3], q[Se * 3 + 1], q[Se * 3 + 2]);
      if (!Je) continue;
      const U = [a[Se * 3], a[Se * 3 + 1], a[Se * 3 + 2]], gt = ee(l[Se * 4], U), je = Math.hypot(...gt) || 1;
      let Ne = [q[Se * 3] / Je, q[Se * 3 + 1] / Je, q[Se * 3 + 2] / Je];
      const le = (Ne[0] * gt[0] + Ne[1] * gt[1] + Ne[2] * gt[2]) / je;
      if (le < 0 && (Ne = Ne.map((De) => -De)), Math.abs(le) < 0.15) continue;
      let tt = !1;
      for (const De of [0.015, 0.03, 0.045]) if (Z.has(_e(U[0] + Ne[0] * De, U[1] + Ne[1] * De, U[2] + Ne[2] * De))) {
        tt = !0;
        break;
      }
      tt || de.push({ segment: l[Se * 4], p: U, n: Ne });
    }
    const we = /* @__PURE__ */ new Set(), Me = 0.015;
    return de.filter((Se) => {
      const Te = `${Se.segment}:${Math.floor(Se.p[0] / Me)},${Math.floor(Se.p[1] / Me)},${Math.floor(Se.p[2] / Me)}`;
      return we.has(Te) ? !1 : (we.add(Te), !0);
    });
  };
  return i._floorProbes = null, i.surfaceSamples = G(ne), i.heldSamples = G(O), i.clearance;
}
const s_ = 1, oc = (i) => Math.pow(Math.max(0, i), 1.375), sc = { side: [90, 8], front: [0, 8], back: [180, 8], top: [0, 85], iso: [40, 18] }, Zo = /* @__PURE__ */ new Map(), ga = (i, e) => (Zo.has(i) || Zo.set(i, e().catch((t) => {
  throw Zo.delete(i), t;
})), Zo.get(i)), _a = (i) => fetch(i).then((e) => {
  if (!e.ok) throw new Error(`${i}: ${e.status}`);
  return e.json();
}), f0 = (i) => fetch(i).then((e) => {
  if (!e.ok) throw new Error(`${i}: ${e.status}`);
  return i.endsWith(".gz") ? new Response(e.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : e.arrayBuffer();
}), n_ = (i) => ga(i + "rig", () => _a(i + "rig.json")), i_ = (i, e) => ga(i + "persona", async () => {
  const [t, n] = await Promise.all([_a(i + "persona.json"), f0(i + "persona" + e)]);
  return Kg(t, n);
}), o_ = (i, e, t) => ga(i + "body" + e, async () => {
  const [n, o] = await Promise.all([_a(`${i}body_${e}.json`), f0(`${i}body_${e}${t}`)]);
  return Gg(n, o);
});
function r_() {
  try {
    return !!document.createElement("canvas").getContext("webgl2") && typeof DecompressionStream == "function";
  } catch {
    return !1;
  }
}
async function a_(i, e = {}) {
  const t = e.assets ?? "assets/", n = e.lod ?? "lo", o = e.bin ?? ".bin", s = Math.min(innerWidth, innerHeight) < 700, r = (e.quality ?? (s ? "standard" : "high")) === "high", a = await n_(t), l = a.persona === !1 ? null : await i_(t, o), c = new Zm(a), h = new jg(c.parts), d = c.parts.length, u = c.parts.map((B) => c0.has(B.kind)), m = new mm({ antialias: !0, alpha: !0 });
  m.setPixelRatio(Math.min(devicePixelRatio, r ? 2.5 : s ? 1.75 : 2)), m.setClearColor(0, 0), m.toneMapping = cc, m.toneMappingExposure = 0.95, m.shadowMap.enabled = e.shadows ?? !s, m.shadowMap.type = ac, m.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none", i.appendChild(m.domElement);
  const _ = new Vc(), g = new Br(m), p = g.fromScene(new Vm(), 0.04).texture;
  _.environment = p, _.environmentIntensity = 0.5;
  const f = new Yt(32, 1, 0.05, 60), y = new Rm(f, m.domElement);
  y.enableDamping = !0, y.dampingFactor = 0.12, y.maxPolarAngle = Math.PI * 0.52, y.enablePan = !1, _.add(new Mm(14674175, 3813932, 0.5));
  const v = new Ks(16773602, 2);
  v.castShadow = !0;
  const b = r ? 4096 : s ? 1024 : 2048;
  v.shadow.mapSize.set(b, b), v.shadow.radius = r ? 3 : 1, v.shadow.bias = -4e-4, v.shadow.normalBias = 0.025, Object.assign(v.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 0.5, far: 14 }), v.position.set(2.5, 5, 3), _.add(v, v.target);
  const A = new Ks(13162751, 0.7);
  A.position.set(-3, 2.5, 2), _.add(A);
  const E = new Ks(16777215, 1.1);
  E.position.set(-1.5, 3, -4), _.add(E);
  const T = e.stage ?? "gym";
  let C = null;
  if (T === "shadow") {
    const B = new mt(new ls(4, 48), new _m({ opacity: 0.28, transparent: !0, depthWrite: !1 }));
    B.rotation.x = -Math.PI / 2, B.receiveShadow = !0, B.renderOrder = -1, _.add(B), m.shadowMap.enabled = !0;
  }
  if (T === "gym") {
    const B = document.createElement("canvas");
    B.width = B.height = 512;
    const he = B.getContext("2d"), We = he.createRadialGradient(256, 256, 20, 256, 256, 256);
    We.addColorStop(0, "#3a3e46"), We.addColorStop(0.55, "#2b2e35"), We.addColorStop(1, "rgba(30,32,38,0)"), he.fillStyle = We, he.fillRect(0, 0, 512, 512), he.globalCompositeOperation = "source-atop", he.strokeStyle = "rgba(0,0,0,0.35)", he.lineWidth = 1;
    for (let re = 0; re <= 512; re += 512 / 12)
      he.beginPath(), he.moveTo(re, 0), he.lineTo(re, 512), he.stroke(), he.beginPath(), he.moveTo(0, re), he.lineTo(512, re), he.stroke();
    C = new gm(B), C.colorSpace = Ut;
    const I = new mt(new ls(6, 48), new Hi({ map: C, transparent: !0, roughness: 0.92, metalness: 0, depthWrite: !1 }));
    I.rotation.x = -Math.PI / 2, I.receiveShadow = !0, I.renderOrder = -1, _.add(I);
  }
  const S = `
    mat4 segMatRow(sampler2D pal, float i, int y) {
      int x = int(i + 0.5) * 3;
      vec4 a = texelFetch(pal, ivec2(x, y), 0), b = texelFetch(pal, ivec2(x + 1, y), 0), c = texelFetch(pal, ivec2(x + 2, y), 0);
      return mat4(a.x, b.x, c.x, 0., a.y, b.y, c.y, 0., a.z, b.z, c.z, 0., a.w, b.w, c.w, 1.);
    }`, M = (B) => `#include <emissivemap_fragment>
      float fres = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.0);
      totalEmissiveRadiance += ${B} * fres * diffuseColor.rgb * 0.55;`, D = new Uint8Array(d * 4 * 3).fill(255), W = new Bs(D, d, 3, Gt, gn), k = l ?? { nv: 0, uv: new Float32Array(0), bones: new Uint8Array(0), weights: new Uint8Array(0), map: new Uint16Array(0), cover: new Uint32Array(0), indices: new Uint32Array(0), parts: [] }, q = new Float32Array(k.nv * 3), ne = new pt(q, 3), O = new pt(new Float32Array(k.nv * 3), 3), $ = {
    position: ne,
    normal: O,
    uv: new pt(k.uv, 2),
    aBones: new pt(k.bones, 4),
    aWeights: new pt(k.weights, 4, !0),
    aMap: new pt(Float32Array.from(k.map, (B) => B === 65535 ? -1 : B), 1),
    aCover: new pt(Float32Array.from(k.cover), 1)
  }, F = new pt(k.indices, 1), ie = new nn();
  ie.setAttribute("position", ne), ie.setAttribute("normal", O), ie.setIndex(F);
  const pe = new Float32Array(c.nm * 3 * 4), ee = new Bs(pe, c.nm * 3, 1, Gt, hn), ue = { value: 0 }, _e = `
    attribute vec4 aBones; attribute vec4 aWeights; attribute float aMap; attribute float aCover;
    uniform sampler2D uPalP; uniform sampler2D uParts; uniform int uCover;
    varying float vCovered;
    ${S}
    mat4 skinMat() { return aWeights.x * segMatRow(uPalP, aBones.x, 0) + aWeights.y * segMatRow(uPalP, aBones.y, 0) + aWeights.z * segMatRow(uPalP, aBones.z, 0) + aWeights.w * segMatRow(uPalP, aBones.w, 0); }`;
  function G(B, he) {
    B.uniforms.uPalP = { value: ee }, B.uniforms.uParts = { value: W }, B.uniforms.uCover = he.skin ? ue : { value: 0 }, B.vertexShader = B.vertexShader.replace("#include <common>", `#include <common>
` + _e + (he.color ? `
 varying vec4 vTint;` : "")).replace("#include <begin_vertex>", `mat4 skv = skinMat(); vec3 transformed = (skv * vec4(position, 1.)).xyz;
 vCovered = (int(aCover + 0.5) & uCover) != 0 ? 1. : 0.;`), B.fragmentShader = B.fragmentShader.replace("#include <common>", `#include <common>
 varying float vCovered;` + (he.color ? `
 varying vec4 vTint;` : "")).replace("void main() {", `void main() {
  if (vCovered > 0.999) discard;`), he.color && (B.vertexShader = B.vertexShader.replace("#include <beginnormal_vertex>", `
        mat4 skn = skinMat(); vec3 objectNormal = normalize(mat3(skn) * normal);
        vTint = aMap < -0.5 ? vec4(0.) : texelFetch(uParts, ivec2(int(aMap + 0.5), 2), 0);`), B.fragmentShader = B.fragmentShader.replace("#include <color_fragment>", `diffuseColor.rgb = mix(diffuseColor.rgb, vTint.rgb, clamp(vTint.a * ${he.tint.toFixed(2)}, 0., 1.));`).replace("#include <emissivemap_fragment>", M(he.rim.toFixed(2))));
  }
  const N = new ym(), Y = /* @__PURE__ */ new Map(), Z = (B) => {
    if (!B) return null;
    if (!Y.has(B)) {
      const he = N.load(`${t}tex/${B}.webp`);
      he.colorSpace = Ut, he.anisotropy = 4, Y.set(B, he);
    }
    return Y.get(B);
  }, de = new ss({ depthPacking: ns });
  de.onBeforeCompile = (B) => G(B, { skin: !0 });
  const we = new ss({ depthPacking: ns });
  we.onBeforeCompile = (B) => G(B, {});
  const Me = new zi();
  _.add(Me);
  const Se = k.parts.map((B) => {
    const he = new nn();
    for (const [xe, ge] of Object.entries($)) he.setAttribute(xe, ge);
    he.setIndex(F), he.setDrawRange(B.t0 * 3, B.tn * 3);
    const We = ec[B.kind] ?? [0.6, 0, 0], I = B.alpha === "blend", re = new Hi({
      roughness: We[0],
      metalness: 0,
      envMapIntensity: B.kind === "eye" ? 1.2 : 0.55,
      side: B.kind === "skin" || B.kind === "eye" ? Pn : ln,
      alphaTest: B.alpha === "test" ? 0.33 : I ? 0.04 : 0,
      alphaToCoverage: B.alpha === "test" && B.kind === "hair",
      transparent: I,
      depthWrite: !I
    }), X = { skin: B.slot === "skin", color: !0, tint: We[2], rim: We[1] };
    re.onBeforeCompile = (xe) => G(xe, X), re.customProgramCacheKey = () => `persona-${X.skin}-${X.tint}-${X.rim}`;
    const te = new mt(he, re);
    return te.frustumCulled = !1, te.castShadow = !I, te.receiveShadow = !I, te.customDepthMaterial = X.skin ? de : we, te.renderOrder = I ? 2 : B.alpha === "test" ? 1 : 0, te.visible = !1, Me.add(te), te;
  });
  let Te = null;
  async function Je() {
    if (Te) return Te;
    const B = await o_(t, n, o), he = new nn();
    he.setAttribute("position", new pt(B.positions, 3)), he.setIndex(new pt(B.indices, 1)), he.computeVertexNormals(), he.setAttribute("aBones", new pt(B.bones, 4)), he.setAttribute("aWeights", new pt(B.weights, 4, !0));
    const We = new Float32Array(B.nv), I = new Float32Array(B.nv);
    for (let qe = 0; qe < B.nv; qe++)
      We[qe] = B.partIndex[qe], I[qe] = u[B.partIndex[qe]] ? 1 : 0;
    he.setAttribute("aPart", new pt(We, 1)), he.setAttribute("aMuscle", new pt(I, 1));
    const re = new Float32Array(c.nSkin * 3 * 4 * 2), X = new Bs(re, c.nSkin * 3, 2, Gt, hn), te = `
      attribute vec4 aBones; attribute vec4 aWeights; attribute float aPart; attribute float aMuscle;
      uniform sampler2D uPalette; uniform sampler2D uParts;
      ${S}
      mat4 skinMat() { int y = int(aMuscle + 0.5); return aWeights.x * segMatRow(uPalette, aBones.x, y) + aWeights.y * segMatRow(uPalette, aBones.y, y) + aWeights.z * segMatRow(uPalette, aBones.z, y) + aWeights.w * segMatRow(uPalette, aBones.w, y); }`, xe = "if (texelFetch(uParts, ivec2(int(aPart + 0.5), 0), 0).a < 0.5) gl_Position = vec4(2., 2., 2., 1.);", ge = (qe, kt) => {
      qe.uniforms.uPalette = { value: X }, qe.uniforms.uParts = { value: W }, qe.vertexShader = qe.vertexShader.replace("#include <common>", `#include <common>
` + te + (kt ? `
 varying vec4 vPart; varying vec3 vSurf;` : "")).replace("#include <begin_vertex>", "mat4 skv = skinMat(); vec3 transformed = (skv * vec4(position, 1.)).xyz;").replace("#include <project_vertex>", `#include <project_vertex>
` + xe), kt && (qe.vertexShader = qe.vertexShader.replace("#include <beginnormal_vertex>", `
          mat4 skn = skinMat(); vec3 objectNormal = normalize(mat3(skn) * normal);
          int pi = int(aPart + 0.5);
          vPart = texelFetch(uParts, ivec2(pi, 0), 0); vSurf = texelFetch(uParts, ivec2(pi, 1), 0).rgb;`));
    }, Ue = new Hi({ roughness: 0.6, metalness: 0, side: ln, envMapIntensity: 0.6 });
    Ue.onBeforeCompile = (qe) => {
      ge(qe, !0), qe.fragmentShader = qe.fragmentShader.replace("#include <common>", `#include <common>
 varying vec4 vPart; varying vec3 vSurf;`).replace("#include <color_fragment>", "diffuseColor.rgb = vPart.rgb;").replace("#include <roughnessmap_fragment>", "float roughnessFactor = max(0.05, vSurf.r);").replace("#include <emissivemap_fragment>", M("vSurf.g"));
    };
    const et = new ss({ depthPacking: ns });
    et.onBeforeCompile = (qe) => ge(qe, !1);
    const ct = new mt(he, Ue);
    return ct.frustumCulled = !1, ct.castShadow = !0, ct.receiveShadow = !0, ct.customDepthMaterial = et, _.add(ct), Te = { mesh: ct, body: B, palData: re, palTex: X, matsB: new Float32Array(c.nSkin * 12), matsM: new Float32Array(c.nSkin * 12) }, Te;
  }
  const U = new zi();
  _.add(U), e.palette === "light" && tg();
  const gt = pa.map((B) => {
    const he = pi[B], We = new Hi({ color: new ot(...he.color.map(oc)), metalness: he.metal, roughness: he.rough, envMapIntensity: he.metal > 0.5 ? 1.25 : 0.7 });
    return B === "screen" && (We.emissive = new ot(734544), We.emissiveIntensity = 0.6), We;
  });
  let je = [];
  function Ne(B) {
    for (const he of U.children) he.geometry.dispose();
    U.clear(), je = [];
    for (const he of B.equipment) je.push(he.parts.map((We) => {
      const I = So(We), re = new nn();
      re.setAttribute("position", new pt(I.positions, 3)), re.setAttribute("normal", new pt(I.normals, 3));
      const X = Array.from({ length: I.triMats.length }, (Ue, et) => et).sort((Ue, et) => I.triMats[Ue] - I.triMats[et]), te = new Uint32Array(I.indices.length);
      X.forEach((Ue, et) => {
        te[et * 3] = I.indices[Ue * 3], te[et * 3 + 1] = I.indices[Ue * 3 + 1], te[et * 3 + 2] = I.indices[Ue * 3 + 2];
      }), re.setIndex(new pt(te, 1));
      let xe = 0;
      for (let Ue = 1; Ue <= X.length; Ue++) (Ue === X.length || I.triMats[X[Ue]] !== I.triMats[X[xe]]) && (re.addGroup(xe * 3, (Ue - xe) * 3, I.triMats[X[xe]]), xe = Ue);
      const ge = new mt(re, gt);
      return ge.matrixAutoUpdate = !1, ge.frustumCulled = !1, ge.castShadow = !0, ge.receiveShadow = !0, U.add(ge), ge;
    }));
  }
  const le = {
    doc: null,
    anim: null,
    time: 0,
    playing: e.autoplay ?? !0,
    speed: e.speed ?? 1,
    body: { ...Kr, ...e.body || {} },
    lookInput: { view: l ? e.view ?? "clothed" : "anatomy", ...e.look || {} },
    look: null,
    camera: e.camera ?? "iso",
    lastEval: null,
    disposed: !1
  }, tt = /* @__PURE__ */ new Map(), De = new Float32Array(d * 3), P = new Float32Array(d);
  function w() {
    const B = le.look, he = le.anim ? Zg(le.anim, le.time) : {};
    Yg(c.parts, h, he, /* @__PURE__ */ new Set(), De, tt), h0(h, he, P, tt);
    const We = d * 4, I = d * 8;
    for (let re = 0; re < d; re++) {
      const X = c.parts[re], te = Ig(X, B, { muscles: !0, bones: !0 });
      for (let ge = 0; ge < 3; ge++) D[re * 4 + ge] = Math.min(255, Math.pow(oc(De[re * 3 + ge]), 1 / 2.2) * 255);
      D[re * 4 + 3] = te ? 255 : 0;
      const xe = ec[X.kind] ?? [0.6, 0, 0];
      D[We + re * 4] = xe[0] * 255, D[We + re * 4 + 1] = xe[1] * 255, D[I + re * 4] = 255, D[I + re * 4 + 1] = 70, D[I + re * 4 + 2] = 40, D[I + re * 4 + 3] = Math.min(1, P[re]) * 255;
    }
    W.needsUpdate = !0;
  }
  async function j() {
    le.look = ea({ ...le.doc?.look || {}, ...le.lookInput }, le.body.sex === "female" ? "female" : "male").look, l || (le.look.view = "anatomy");
    const B = le.look.view === "anatomy";
    B && await Je(), Te && (Te.mesh.visible = B), Me.visible = !B, k.parts.forEach((he, We) => {
      const I = Se[We];
      if (I.visible = !B && a0(he, le.look), !I.visible) return;
      const re = Pg(he, le.look), X = Z(re.tex);
      I.material.map !== X && (I.material.map = X, I.material.needsUpdate = !0), I.material.color.setRGB(re.tint[0], re.tint[1], re.tint[2], Ut);
    }), ue.value = l ? Lg(l, le.look) : 0, w();
  }
  function ce() {
    if (!le.anim) return;
    const B = le.lastEval = le.anim.evaluate(Math.min(le.time, le.anim.duration - 1e-6));
    l && (c.personaMatrices(B.state, pe), ee.needsUpdate = !0), Te && Te.mesh.visible && (c.skinMatrices(B.state, "bone", Te.matsB), c.skinMatrices(B.state, "muscle", Te.matsM), Te.palData.set(Te.matsB, 0), Te.palData.set(Te.matsM, c.nSkin * 12), Te.palTex.needsUpdate = !0), B.equipment.forEach((he, We) => he.mats.forEach(({ M: I, t: re }, X) => {
      const te = je[We]?.[X];
      te && (te.matrix.set(I[0], I[1], I[2], re[0], I[3], I[4], I[5], re[1], I[6], I[7], I[8], re[2], 0, 0, 0, 1), te.matrixWorldNeedsUpdate = !0);
    })), le.anim.activationKeys.length && w();
  }
  function fe(B = le.camera) {
    const [he, We] = sc[B] ?? sc.iso, I = le.lastEval, re = I ? ["head_top", "toes_l", "toes_r", "hand_l", "hand_r", "pelvis", "heel_l"].map((ct) => c.effector(I.state, ct).pos) : [[0, 0, 0], [0, 1.8, 0]], X = new no();
    for (const ct of re) X.expandByPoint(new V(...ct));
    for (const ct of I?.equipment ?? []) for (const qe of Object.values(ct.anchors)) X.expandByPoint(new V(...qe.pos));
    X.expandByScalar(0.2), X.min.y = Math.min(X.min.y, 0);
    const te = X.getCenter(new V()), ge = X.getSize(new V()).length() / 2 / Math.tan(f.fov * Math.PI / 180 / 2) / Math.min(1, f.aspect) * 0.78, Ue = he * Math.PI / 180, et = We * Math.PI / 180;
    f.position.set(te.x + Math.sin(Ue) * Math.cos(et) * ge, te.y + Math.sin(et) * ge, te.z + Math.cos(Ue) * Math.cos(et) * ge), y.target.copy(te), y.update(), v.target.position.copy(te), v.position.set(te.x + 2.5, te.y + 5, te.z + 3);
  }
  function ae() {
    const B = Math.max(1, i.clientWidth), he = Math.max(1, i.clientHeight);
    m.setSize(B, he, !1), f.aspect = B / he, f.updateProjectionMatrix();
  }
  let Ie = 0, ye = 0, Re = !0;
  const it = (B) => {
    if (Ie = 0, le.disposed) return;
    const he = ye ? Math.min(0.1, (B - ye) / 1e3) : 0;
    ye = B, le.playing && le.anim && (le.time = (le.time + he * le.speed) % le.anim.duration, ce()), y.update(), m.render(_, f), me();
  }, me = () => {
    !Ie && Re && !document.hidden && !le.disposed && (Ie = requestAnimationFrame(it));
  }, Pe = typeof IntersectionObserver < "u" ? new IntersectionObserver(([B]) => {
    Re = B.isIntersecting, ye = 0, me();
  }) : null;
  Pe?.observe(i);
  const Xe = () => {
    ye = 0, me();
  };
  document.addEventListener("visibilitychange", Xe);
  const $e = new ResizeObserver(() => {
    ae(), Ie || m.render(_, f);
  });
  $e.observe(i), ae(), await j();
  const Ce = {
    get duration() {
      return le.anim?.duration ?? 0;
    },
    get time() {
      return le.time;
    },
    get playing() {
      return le.playing;
    },
    /** Show an animation (the JSON document). Returns the problems it has, if any. */
    async setAnimation(B) {
      le.doc = B;
      const he = ea({ ...B.look || {}, ...le.lookInput }, le.body.sex === "female" ? "female" : "male").look;
      return c.setBody({ ...B.body || {}, ...le.body }, l && Dg(he) ? l.sole : 0), l ? (Qg(c, l), u0(l, d0(l, c.body), q), ne.needsUpdate = !0, ie.computeVertexNormals(), O.needsUpdate = !0) : t_(c, (await Je()).body), le.anim = new zg(c, B), le.time = 0, tt.clear(), Ne(le.anim), await j(), ce(), fe(), me(), le.anim.errors;
    },
    /** Body of the person shown: { sex, build, height_cm, ... } (see the engine's body parameters). */
    async setBody(B) {
      le.body = { ...Kr, ...B }, le.doc && await Ce.setAnimation(le.doc);
    },
    async setLook(B) {
      le.lookInput = { ...le.lookInput, ...B }, await j(), ce(), me();
    },
    /** 'clothed', 'skin' or 'anatomy' (the muscle body is downloaded the first time). */
    setView(B) {
      return Ce.setLook({ view: B });
    },
    play() {
      le.playing = !0, ye = 0, me();
    },
    pause() {
      le.playing = !1;
    },
    setSpeed(B) {
      le.speed = Math.max(0.1, Math.min(3, +B || 1));
    },
    seek(B) {
      le.anim && (le.time = Math.max(0, Math.min(le.anim.duration, B)), ce(), me());
    },
    setCamera(B) {
      le.camera = B, fe(B), me();
    },
    /** Move the camera in (below 1) or out along its line of sight. */
    zoom(B) {
      f.position.lerp(y.target, 1 - B), y.update(), me();
    },
    dispose() {
      le.disposed = !0, Ie && cancelAnimationFrame(Ie), Pe?.disconnect(), $e.disconnect(), document.removeEventListener("visibilitychange", Xe), y.dispose(), _.traverse((B) => {
        B.geometry && B.geometry.dispose();
      });
      for (const B of [...gt, ...Se.map((he) => he.material), we, de]) B.dispose();
      for (const B of [...Y.values(), ee, W, C, p]) B?.dispose();
      Te && (Te.mesh.material.dispose(), Te.palTex.dispose()), g.dispose(), m.dispose(), m.domElement.remove();
    }
  };
  return Ce;
}
export {
  s_ as VERSION,
  a_ as createPlayer,
  r_ as supported
};
