// node_modules/3d-tiles-renderer/build/renderer-DeFihliu.js
function n(e) {
  try {
    let t2 = typeof location < "u" ? location.href : void 0;
    return new URL(e, t2).origin;
  } catch {
    return null;
  }
}
function r(e) {
  if (!e) return null;
  let t2 = e.length, n2 = e.indexOf("?"), r2 = e.indexOf("#");
  n2 !== -1 && (t2 = Math.min(t2, n2)), r2 !== -1 && (t2 = Math.min(t2, r2));
  let i3 = e.lastIndexOf(".", t2), a3 = e.lastIndexOf("/", t2), o4 = e.indexOf("://");
  return o4 !== -1 && o4 + 2 === a3 || i3 === -1 || i3 < a3 ? null : e.substring(i3 + 1, t2) || null;
}
var i = class {
  static pending = /* @__PURE__ */ new Map();
  static session = null;
  static setXRSession(e) {
    e !== this.session && (this.flushPending(), this.session = e);
  }
  static requestAnimationFrame(e) {
    let { session: t2, pending: n2 } = this, r2, i3 = () => {
      n2.delete(r2), e();
    };
    return r2 = t2 ? t2.requestAnimationFrame(i3) : requestAnimationFrame(i3), n2.set(r2, e), r2;
  }
  static cancelAnimationFrame(e) {
    let { pending: t2, session: n2 } = this;
    t2.delete(e), n2 ? n2.cancelAnimationFrame(e) : cancelAnimationFrame(e);
  }
  static flushPending() {
    this.pending.forEach((e, t2) => {
      e(), this.cancelAnimationFrame(t2);
    });
  }
};
var a = class {
  constructor() {
    this._owners = /* @__PURE__ */ new Map(), this._references = /* @__PURE__ */ new Map(), this._totalBytes = 0;
  }
  track(e, t2, n2 = {}) {
    let r2 = this._owners.get(e);
    if (r2 || (r2 = /* @__PURE__ */ new Set(), this._owners.set(e, r2)), r2.has(t2)) return;
    r2.add(t2);
    let i3 = this._references.get(t2);
    if (!i3) {
      let { label: e2 = null, bytes: r3 = 0, dispose: a3 = null } = n2;
      i3 = {
        count: 0,
        label: e2,
        bytes: Math.round(r3),
        dispose: a3
      }, this._references.set(t2, i3), this._totalBytes += i3.bytes;
    }
    i3.count++;
  }
  release(e, t2) {
    let n2 = this._owners.get(e);
    n2 && n2.has(t2) && (n2.delete(t2), n2.size === 0 && this._owners.delete(e), this._releaseReference(t2));
  }
  releaseAll(e) {
    let t2 = this._owners.get(e);
    t2 && (this._owners.delete(e), t2.forEach((e2) => this._releaseReference(e2)));
  }
  getBytes(e, t2 = null) {
    let n2 = this._owners.get(e);
    if (!n2) return 0;
    let r2 = 0;
    return n2.forEach((e2) => {
      let n3 = this._references.get(e2);
      (t2 === null || n3.label === t2) && (r2 += n3.bytes);
    }), r2;
  }
  getTotalBytes() {
    return this._totalBytes;
  }
  getBytesByLabel(e = {}) {
    return this._references.forEach(({ label: t2, bytes: n2 }) => {
      e[t2] = (e[t2] || 0) + n2;
    }), e;
  }
  _releaseReference(e) {
    let t2 = this._references.get(e);
    t2.count--, t2.count === 0 && (this._references.delete(e), this._totalBytes -= t2.bytes, t2.dispose && t2.dispose(e));
  }
};
var o = 2 ** 30;
var s = class {
  get cachedBytes() {
    return this.resourceTracker.getTotalBytes();
  }
  get unloadPriorityCallback() {
    return this._unloadPriorityCallback;
  }
  set unloadPriorityCallback(e) {
    e.length === 1 ? (console.warn('LRUCache: "unloadPriorityCallback" function has been changed to take two arguments.'), this._unloadPriorityCallback = (t2, n2) => {
      let r2 = e(t2), i3 = e(n2);
      return r2 < i3 ? -1 : +(r2 > i3);
    }) : this._unloadPriorityCallback = e;
  }
  constructor() {
    this.minSize = 6e3, this.maxSize = 8e3, this.minBytesSize = 0.3 * o, this.maxBytesSize = 0.4 * o, this.unloadPercent = 0.05, this.autoMarkUnused = true, this.resourceTracker = new a(), this.itemSet = /* @__PURE__ */ new Map(), this.usedSet = /* @__PURE__ */ new Set(), this.callbacks = /* @__PURE__ */ new Map(), this.unloadingHandle = -1, this.loadedSet = /* @__PURE__ */ new Set(), this._unloadPriorityCallback = null, this._itemList = [];
    let e = this.itemSet;
    this.defaultPriorityCallback = (t2) => e.get(t2);
  }
  isFull() {
    return this.itemSet.size >= this.maxSize || this.resourceTracker.getTotalBytes() >= this.maxBytesSize;
  }
  getMemoryUsage(e) {
    return console.warn('LRUCache: "getMemoryUsage" is deprecated. Use "resourceTracker.getBytes", instead.'), this.resourceTracker.getBytes(e);
  }
  setMemoryUsage(e, t2) {
    console.warn('LRUCache: "setMemoryUsage" is deprecated and does nothing. Track memory with "resourceTracker", instead.');
  }
  add(e, t2) {
    let n2 = this.itemSet;
    if (n2.has(e) || this.isFull()) return false;
    let r2 = this.usedSet, i3 = this.callbacks;
    return r2.add(e), n2.set(e, Date.now()), i3.set(e, t2), true;
  }
  has(e) {
    return this.itemSet.has(e);
  }
  remove(e) {
    let t2 = this.usedSet, n2 = this.itemSet, r2 = this.callbacks, i3 = this.loadedSet;
    return n2.has(e) ? (r2.get(e)(e), t2.delete(e), n2.delete(e), r2.delete(e), i3.delete(e), true) : false;
  }
  setLoaded(e, t2) {
    let { itemSet: n2, loadedSet: r2 } = this;
    n2.has(e) && (t2 === true ? r2.add(e) : r2.delete(e));
  }
  markUsed(e) {
    let t2 = this.itemSet, n2 = this.usedSet;
    t2.has(e) && !n2.has(e) && (t2.set(e, Date.now()), n2.add(e));
  }
  markUnused(e) {
    this.usedSet.delete(e);
  }
  markAllUnused() {
    this.usedSet.clear();
  }
  isUsed(e) {
    return this.usedSet.has(e);
  }
  unloadUnusedContent() {
    let { unloadPercent: e, minSize: t2, maxSize: n2, itemSet: r2, usedSet: a3, loadedSet: o4, minBytesSize: s4, maxBytesSize: c4, resourceTracker: l5, _itemList: u5 } = this, d4 = r2.size - a3.size, f3 = r2.size - o4.size, p3 = l5.getTotalBytes(), m3 = Math.max(Math.min(r2.size - t2, d4), 0), h3 = p3 - s4, g3 = this.unloadPriorityCallback || this.defaultPriorityCallback, _4 = false, v5 = m3 > 0 && d4 > 0 || f3 && r2.size > n2;
    if (d4 && p3 > s4 || f3 && p3 > c4 || v5) {
      u5.length = r2.size;
      let i3 = 0;
      for (let e2 of r2.keys()) u5[i3] = e2, i3++;
      u5.sort((e2, t3) => {
        let n3 = a3.has(e2);
        if (n3 === a3.has(t3)) {
          let n4 = o4.has(e2);
          return n4 === o4.has(t3) ? -g3(e2, t3) : n4 ? 1 : -1;
        }
        return n3 ? 1 : -1;
      });
      let f4 = Math.max(t2 * e, m3 * e), v6 = Math.ceil(Math.min(f4, d4, m3)), y5 = Math.max(e * h3, e * s4), ee4 = Math.min(y5, h3), b5 = 0, x5 = 0;
      for (; b5 < u5.length && (l5.getTotalBytes() > c4 || r2.size > n2); ) {
        let e2 = u5[b5];
        if (r2.has(e2)) {
          if (a3.has(e2) && o4.has(e2) || l5.getTotalBytes() - l5.getBytes(e2) < c4 && r2.size <= n2) break;
          this.remove(e2), x5++;
        }
        b5++;
      }
      for (; b5 < u5.length && (p3 - l5.getTotalBytes() < ee4 || x5 < v6); ) {
        let e2 = u5[b5];
        if (r2.has(e2)) {
          if (a3.has(e2) || l5.getTotalBytes() - l5.getBytes(e2) < s4 && x5 >= v6) break;
          this.remove(e2), x5++;
        }
        b5++;
      }
      u5.length = 0;
      let S5 = p3 - l5.getTotalBytes();
      _4 = x5 < m3 || S5 < h3 && x5 < d4, _4 &&= x5 > 0;
    }
    _4 && (this.unloadingHandle = i.requestAnimationFrame(() => this.scheduleUnload()));
  }
  scheduleUnload() {
    i.cancelAnimationFrame(this.unloadingHandle), this.scheduled || (this.scheduled = true, queueMicrotask(() => {
      this.scheduled = false, this.unloadUnusedContent();
    }));
  }
};
var c = class extends DOMException {
  constructor() {
    super("PriorityQueue: Item removed", "AbortError");
  }
};
var l = class {
  get running() {
    return this.items.length !== 0 || this.currJobs !== 0;
  }
  constructor() {
    this.maxJobs = 6, this.items = [], this.callbacks = /* @__PURE__ */ new Map(), this.currJobs = 0, this.scheduled = false, this.autoUpdate = true, this.priorityCallback = null, this._schedulingCallback = (e) => {
      i.requestAnimationFrame(e);
    }, this._runjobs = () => {
      this.scheduled = false, this.tryRunJobs();
    };
  }
  sort() {
    let e = this.priorityCallback, t2 = this.items;
    e !== null && t2.sort(e);
  }
  has(e) {
    return this.callbacks.has(e);
  }
  add(e, t2) {
    let n2 = {
      callback: t2,
      reject: null,
      resolve: null,
      promise: null
    };
    return n2.promise = new Promise((t3, r2) => {
      let i3 = this.items, a3 = this.callbacks;
      n2.resolve = t3, n2.reject = r2, i3.unshift(e), a3.set(e, n2), this.autoUpdate && this.scheduleJobRun();
    }), n2.promise;
  }
  remove(e) {
    let t2 = this.items, n2 = this.callbacks, r2 = t2.indexOf(e);
    if (r2 !== -1) {
      let i3 = n2.get(e);
      i3.promise.catch((e2) => {
        if (e2.name !== "AbortError") throw e2;
      }), i3.reject(new c()), t2.splice(r2, 1), n2.delete(e);
    }
  }
  removeByFilter(e) {
    let { items: t2 } = this;
    for (let n2 = 0; n2 < t2.length; n2++) {
      let r2 = t2[n2];
      e(r2) && (this.remove(r2), n2--);
    }
  }
  tryRunJobs() {
    this.sort();
    let e = this.items, t2 = this.callbacks, n2 = this.maxJobs, r2 = 0, i3 = () => {
      this.currJobs--, this.autoUpdate && this.scheduleJobRun();
    };
    for (; n2 > this.currJobs && e.length > 0 && r2 < n2; ) {
      this.currJobs++, r2++;
      let n3 = e.pop(), { callback: a3, resolve: o4, reject: s4 } = t2.get(n3);
      t2.delete(n3);
      let c4;
      try {
        c4 = a3(n3);
      } catch (e2) {
        s4(e2), i3();
        continue;
      }
      c4 instanceof Promise ? c4.then(o4).catch(s4).finally(i3) : (o4(c4), i3());
    }
  }
  flush(e) {
    let { items: t2, callbacks: n2 } = this, r2 = t2.indexOf(e);
    if (!n2.has(e)) return;
    let { callback: i3, resolve: a3, reject: o4 } = n2.get(e);
    n2.delete(e), t2.splice(r2, 1);
    let s4;
    try {
      s4 = i3(e);
    } catch (e2) {
      o4(e2);
      return;
    }
    return s4 instanceof Promise ? s4.then(a3).catch(o4) : a3(s4), s4;
  }
  scheduleJobRun() {
    this.scheduled ||= (this._schedulingCallback(this._runjobs), true);
  }
};
var u = class {
  get running() {
    for (let e of this.originQueues.values()) if (e.running) return true;
    return false;
  }
  get maxJobsPerOrigin() {
    return this._maxJobsPerOrigin;
  }
  set maxJobsPerOrigin(e) {
    this._maxJobsPerOrigin = e, this.originQueues.forEach((t2) => t2.maxJobs = e);
  }
  get maxJobs() {
    return this.maxJobsPerOrigin;
  }
  set maxJobs(e) {
    console.warn('DownloadPriorityQueue: "maxJobs" is no longer valid and limits jobs per server origin. Use "maxJobsPerOrigin", instead.'), this.maxJobsPerOrigin = e;
  }
  get priorityCallback() {
    return this._priorityCallback;
  }
  set priorityCallback(e) {
    this._priorityCallback = e, this.originQueues.forEach((t2) => t2.priorityCallback = e);
  }
  constructor() {
    this.originQueues = /* @__PURE__ */ new Map(), this._itemQueues = /* @__PURE__ */ new WeakMap(), this._maxJobsPerOrigin = 6, this._priorityCallback = null;
  }
  add(e, t2, r2, i3 = null) {
    this.originQueues.forEach((e2, t3) => {
      e2.running || this.originQueues.delete(t3);
    });
    let a3 = e === null ? null : n(e), o4 = this.originQueues.get(a3);
    o4 || (o4 = new l(), o4.maxJobs = this._maxJobsPerOrigin, o4.priorityCallback = this._priorityCallback, this.originQueues.set(a3, o4));
    let s4 = this._itemQueues.get(t2);
    if (s4 && s4 !== o4 && s4.has(t2)) throw Error("DownloadPriorityQueue: Item is already queued with a different url origin.");
    this._itemQueues.set(t2, o4);
    let c4 = o4.add(t2, r2);
    return i3 !== null && (i3.aborted ? this.remove(t2) : i3.addEventListener("abort", () => this.remove(t2), { once: true })), c4;
  }
  remove(e) {
    let t2 = this._itemQueues.get(e);
    t2 && (t2.remove(e), this._itemQueues.delete(e));
  }
  has(e) {
    let t2 = this._itemQueues.get(e);
    return !!(t2 && t2.has(e));
  }
};
var _ = 6378137;
var v = 1 / 298.257223563;
var y = 6356752314245179e-9;
var ee = [
  _,
  _,
  y
];
var b = {
  inView: false,
  error: Infinity,
  distanceFromCamera: Infinity
};
function x(e) {
  return e === 4 || e === -1;
}
function S(e, t2) {
  return C(e) && e.traversal.lastFrameVisited === t2 && e.traversal.used;
}
function C(e) {
  return !!e.traversal;
}
function w(e) {
  let { children: t2 } = e, n2 = t2.length === 0 || C(t2[t2.length - 1]), r2 = !e.internal.hasUnrenderableContent || x(e.internal.loadingState);
  return n2 && r2;
}
function T(e) {
  return e.traversal.unconditionallyRefine;
}
function E(e, t2, n2 = true) {
  if (C(e) && (t2.ensureChildrenArePreprocessed(e), e.traversal.lastFrameVisited !== t2.frameCount && (e.traversal.wasInFrustum = e.traversal.inFrustum, e.traversal.wasSetActive = e.traversal.active, e.traversal.wasSetVisible = e.traversal.visible, e.traversal.usedLastFrame = e.traversal.used, e.traversal.lastFrameVisited = t2.frameCount, e.traversal.used = false, e.traversal.inFrustum = false, e.traversal.isLeaf = false, e.traversal.visible = false, e.traversal.active = false, e.traversal.error = Infinity, e.traversal.distanceFromCamera = Infinity, e.traversal.allChildrenReady = false, e.traversal.allChildrenLoaded = false, e.traversal.kicked = false, e.traversal.allUsedChildrenProcessed = false, n2 && (t2.calculateTileViewErrorWithPlugin(e, b), e.traversal.inFrustum = b.inView, e.traversal.error = b.error, e.traversal.distanceFromCamera = b.distanceFromCamera), e.traversal.unconditionallyRefine = e.internal.hasUnrenderableContent, !e.traversal.unconditionallyRefine))) {
    let t3 = e.parent;
    for (; t3 && t3.traversal.unconditionallyRefine; ) t3 = t3.parent;
    t3 && t3.geometricError <= e.geometricError && (e.traversal.unconditionallyRefine = true);
  }
}
function D(e, t2, n2 = false) {
  if (E(e, t2), n2 ? t2.markTileUsed(e) : O(e), T(e) && w(e)) {
    let r2 = e.children;
    for (let e2 = 0, i3 = r2.length; e2 < i3; e2++) D(r2[e2], t2, n2);
  }
}
function te(e, t2) {
  if (E(e, t2), e.traversal.usedLastFrame && (O(e), e.traversal.wasSetActive && (e.traversal.active = true), (!e.traversal.active || T(e)) && w(e))) {
    let n2 = e.children;
    for (let e2 = 0, r2 = n2.length; e2 < r2; e2++) te(n2[e2], t2);
  }
}
function O(e) {
  e.traversal.used = true;
}
function ne(e, t2) {
  return !(e.traversal.error <= t2.errorTarget && !T(e) || t2.maxDepth > 0 && e.internal.depth + 1 >= t2.maxDepth || !w(e));
}
function re(e, t2) {
  let { frameCount: n2 } = t2, { children: r2 } = e;
  for (let e2 = 0, i3 = r2.length; e2 < i3; e2++) {
    let i4 = r2[e2];
    S(i4, n2) && (i4.traversal.active && (i4.traversal.kicked = true, i4.traversal.active = false), re(i4, t2));
  }
}
function ie(e) {
  return !T(e) && (!e.internal.hasContent || x(e.internal.loadingState));
}
function ae(e, t2) {
  if (E(e, t2), !e.traversal.inFrustum) return;
  let n2 = e.parent;
  if (n2 && n2.refine === "ADD" && !n2.internal.hasUnrenderableContent && e.geometricError > 0 && e.traversal.error * (n2.geometricError / e.geometricError) <= t2.errorTarget) return;
  if (!ne(e, t2)) {
    O(e);
    return;
  }
  let r2 = false, i3 = false, a3 = e.children;
  for (let e2 = 0, n3 = a3.length; e2 < n3; e2++) {
    let n4 = a3[e2];
    ae(n4, t2), r2 ||= S(n4, t2.frameCount), i3 ||= n4.traversal.inFrustum;
  }
  if (e.refine === "REPLACE" && !i3 && a3.length !== 0) {
    e.traversal.inFrustum = false, t2.markTileUsed(e);
    for (let e2 = 0, n3 = a3.length; e2 < n3; e2++) D(a3[e2], t2, true);
  } else if (O(e), e.refine === "REPLACE" && r2 && (t2.loadSiblings || t2.loadAncestors)) for (let e2 = 0, n3 = a3.length; e2 < n3; e2++) D(a3[e2], t2);
}
function oe(e, t2) {
  let n2 = t2.frameCount;
  if (!S(e, n2)) return;
  let r2 = e.children, i3 = false;
  for (let e2 = 0, t3 = r2.length; e2 < t3; e2++) {
    let t4 = r2[e2];
    i3 ||= S(t4, n2);
  }
  if (!i3) e.traversal.isLeaf = true;
  else {
    for (let e2 = 0, n3 = r2.length; e2 < n3; e2++) oe(r2[e2], t2);
    let i4 = true;
    for (let e2 = 0, t3 = r2.length; e2 < t3; e2++) {
      let t4 = r2[e2];
      if (S(t4, n2)) {
        let e3 = !T(t4), n3 = !t4.internal.hasContent || x(t4.internal.loadingState);
        e3 && n3 || t4.traversal.allChildrenLoaded || (i4 = false);
      }
    }
    e.traversal.allChildrenLoaded = i4;
  }
  let a3 = true;
  for (let e2 = 0, n3 = r2.length; e2 < n3; e2++) {
    let n4 = r2[e2];
    S(n4, t2.frameCount) && !n4.traversal.allUsedChildrenProcessed && (a3 = false);
  }
  e.traversal.allUsedChildrenProcessed = a3 && w(e);
}
function se(e, t2) {
  if (!S(e, t2.frameCount)) return;
  let n2 = e.children;
  if (e.refine === "REPLACE" && t2.loadAncestors && !e.traversal.allChildrenLoaded && !T(e) && (e.traversal.isLeaf = true), e.traversal.isLeaf) {
    if (!T(e) && (e.traversal.active = true, w(e) && e.internal.hasContent && !x(e.internal.loadingState))) for (let e2 = 0, r3 = n2.length; e2 < r3; e2++) te(n2[e2], t2);
    return;
  }
  let r2 = n2.length > 0;
  for (let e2 = 0, i3 = n2.length; e2 < i3; e2++) {
    let i4 = n2[e2];
    se(i4, t2), S(i4, t2.frameCount) && !(i4.traversal.active && ie(i4)) && !i4.traversal.allChildrenReady && (r2 = false);
  }
  e.traversal.allChildrenReady = r2, e.refine === "REPLACE" && !r2 && e.traversal.wasSetActive && ie(e) && (e.traversal.active = true, re(e, t2));
}
function ce(e, t2) {
  E(e, t2, false);
  let n2 = S(e, t2.frameCount);
  if (n2 && (e.internal.hasUnrenderableContent && (t2.markTileUsed(e), t2.queueTileForDownload(e)), e.refine === "ADD" && (e.traversal.active = true), (e.traversal.active || e.traversal.kicked) && e.internal.hasContent && (t2.markTileUsed(e), e.traversal.allUsedChildrenProcessed && t2.queueTileForDownload(e), e.internal.loadingState !== 4 && (e.traversal.active = false)), t2.loadAncestors && e.internal.hasContent && (t2.markTileUsed(e), t2.queueTileForDownload(e)), e.internal.virtualChildCount > 0 && e.internal.hasContent && t2.markTileUsed(e), e.traversal.visible = e.internal.hasRenderableContent && e.traversal.active && e.traversal.inFrustum && e.internal.loadingState === 4, t2.stats.used++, e.traversal.inFrustum && t2.stats.inFrustum++), n2 || C(e) && e.traversal.usedLastFrame) {
    let r2 = false, i3 = false;
    n2 ? (r2 = e.traversal.active, i3 = t2.displayActiveTiles && e.traversal.active || e.traversal.visible) : E(e, t2, false), e.internal.hasRenderableContent && e.internal.loadingState === 4 ? (r2 && t2.stats.active++, i3 && t2.stats.visible++, e.traversal.wasSetActive !== r2 && t2.invokeOnePlugin((t3) => t3.setTileActive && t3.setTileActive(e, r2)), e.traversal.wasSetVisible !== i3 && t2.invokeOnePlugin((t3) => t3.setTileVisible && t3.setTileVisible(e, i3))) : e.internal.hasRenderableContent || (i3 = e.traversal.active && e.traversal.inFrustum, e.traversal.wasSetVisible !== i3 && t2.invokeOnePlugin((t3) => t3.setEmptyTileVisible && t3.setEmptyTileVisible(e, i3))), e.traversal.visible = i3, e.traversal.active = r2;
    let a3 = e.children;
    for (let e2 = 0, n3 = a3.length; e2 < n3; e2++) ce(a3[e2], t2);
  }
}
function le(e, t2) {
  ae(e, t2), oe(e, t2), se(e, t2), ce(e, t2);
}
function ue(e) {
  let t2 = null;
  return () => {
    t2 === null && (t2 = i.requestAnimationFrame(() => {
      t2 = null, e();
    }));
  };
}
function k(e, t2 = null, n2 = null) {
  let r2 = [];
  for (r2.push(e), r2.push(null), r2.push(0); r2.length > 0; ) {
    let e2 = r2.pop(), i3 = r2.pop(), a3 = r2.pop();
    if (t2 && t2(a3, i3, e2)) {
      n2 && n2(a3, i3, e2);
      return;
    }
    let o4 = a3.children;
    if (o4) for (let t3 = o4.length - 1; t3 >= 0; t3--) r2.push(o4[t3]), r2.push(a3), r2.push(e2 + 1);
    n2 && n2(a3, i3, e2);
  }
}
var pe = /* @__PURE__ */ Symbol("PLUGIN_REGISTERED");
var A = {
  inView: true,
  error: 0,
  distance: Infinity
};
var me = (e, t2) => {
  let n2 = e.priority || 0, r2 = t2.priority || 0;
  return n2 === r2 ? !e.traversal || !t2.traversal ? 0 : e.traversal.used === t2.traversal.used ? e.traversal.error === t2.traversal.error ? e.traversal.distanceFromCamera === t2.traversal.distanceFromCamera ? e.internal.depthFromRenderedParent === t2.internal.depthFromRenderedParent ? 0 : e.internal.depthFromRenderedParent > t2.internal.depthFromRenderedParent ? -1 : 1 : e.traversal.distanceFromCamera > t2.traversal.distanceFromCamera ? -1 : 1 : e.traversal.error > t2.traversal.error ? 1 : -1 : e.traversal.used ? 1 : -1 : n2 > r2 ? 1 : -1;
};
var he = (e, t2) => e.traversal.used === t2.traversal.used ? e.traversal.inFrustum === t2.traversal.inFrustum ? e.internal.hasUnrenderableContent === t2.internal.hasUnrenderableContent ? e.traversal.distanceFromCamera === t2.traversal.distanceFromCamera ? e.internal.depthFromRenderedParent === t2.internal.depthFromRenderedParent ? 0 : e.internal.depthFromRenderedParent > t2.internal.depthFromRenderedParent ? -1 : 1 : e.traversal.distanceFromCamera > t2.traversal.distanceFromCamera ? -1 : 1 : e.internal.hasUnrenderableContent ? 1 : -1 : e.traversal.inFrustum ? 1 : -1 : e.traversal.used ? 1 : -1;
var ge = (e, t2) => e.traversal.lastFrameVisited === t2.traversal.lastFrameVisited ? e.internal.depthFromRenderedParent === t2.internal.depthFromRenderedParent ? e.internal.loadingState === t2.internal.loadingState ? e.internal.hasUnrenderableContent === t2.internal.hasUnrenderableContent ? e.traversal.error === t2.traversal.error ? 0 : e.traversal.error > t2.traversal.error ? -1 : 1 : e.internal.hasUnrenderableContent ? -1 : 1 : e.internal.loadingState > t2.internal.loadingState ? -1 : 1 : e.internal.depthFromRenderedParent > t2.internal.depthFromRenderedParent ? 1 : -1 : e.traversal.lastFrameVisited > t2.traversal.lastFrameVisited ? -1 : 1;
var j = (e, t2) => {
  let n2 = e.priority ?? Infinity, r2 = t2.priority ?? Infinity;
  if (n2 !== r2) return n2 > r2 ? 1 : -1;
  if (!e.internal || !t2.internal) return 0;
  let i3 = e.internal.renderer, a3 = t2.internal.renderer, o4 = !i3.loadAncestors, s4 = !a3.loadAncestors;
  return o4 && s4 ? he(e, t2) : me(e, t2);
};
var _e = [
  "3DTILES_bounding_volume_S2",
  "3DTILES_implicit_tiling",
  "3DTILES_metadata",
  "3DTILES_multiple_contents"
];
var M = new s();
M.unloadPriorityCallback = ge;
var N = new u();
N.maxJobsPerOrigin = 25, N.priorityCallback = j;
var P = new l();
P.maxJobs = 5, P.priorityCallback = j;
var F = new l();
F.maxJobs = 25, F.priorityCallback = (e, t2) => {
  let n2 = e.parent, r2 = t2.parent;
  return n2 === r2 ? 0 : n2 ? r2 ? j(n2, r2) : -1 : 1;
};
var ve = class {
  get root() {
    let e = this.rootTileset;
    return e ? e.root : null;
  }
  get loadProgress() {
    let { stats: e, isLoading: t2 } = this, n2 = e.queued + e.downloading + e.parsing, r2 = e.inCacheSinceLoad + +!!t2;
    return r2 === 0 ? 1 : 1 - n2 / r2;
  }
  get resourceTracker() {
    return this.lruCache.resourceTracker;
  }
  get downloadQueue() {
    return this._downloadQueue;
  }
  set downloadQueue(e) {
    e instanceof l ? console.warn('TilesRenderer: "downloadQueue" is no longer valid as a PriorityQueue. Use a DownloadPriorityQueue, instead.') : this._downloadQueue = e;
  }
  constructor(e = null) {
    this.rootLoadingState = 0, this.rootTileset = null, this.rootURL = e, this.fetchOptions = {}, this.plugins = [], this.queuedTiles = [], this.queuedTileSet = /* @__PURE__ */ new Set(), this.cachedSinceLoadComplete = /* @__PURE__ */ new Set(), this.isLoading = false, this.processedTiles = /* @__PURE__ */ new WeakSet(), this.visibleTiles = /* @__PURE__ */ new Set(), this.activeTiles = /* @__PURE__ */ new Set(), this.usedSet = /* @__PURE__ */ new Set(), this.loadingTiles = /* @__PURE__ */ new Set(), this.lruCache = M, this.downloadQueue = N, this.parseQueue = P, this.processNodeQueue = F, this.stats = {
      inCacheSinceLoad: 0,
      inCache: 0,
      queued: 0,
      downloading: 0,
      parsing: 0,
      loaded: 0,
      failed: 0,
      inFrustum: 0,
      used: 0,
      active: 0,
      visible: 0,
      refused: 0,
      tilesProcessed: 0
    }, this.frameCount = 0, this._dispatchNeedsUpdateEvent = ue(() => {
      this.dispatchEvent({ type: "needs-update" });
    }), this.errorTarget = 16, this.errorFalloff = 0, this.errorFalloffDensity = 2e-4, this.displayActiveTiles = false, this.maxDepth = Infinity, this.loadSiblings = true, this.loadAncestors = true, this.maxTilesProcessed = 250;
  }
  registerPlugin(e) {
    if (e[pe] === true) throw Error("TilesRendererBase: A plugin can only be registered to a single tileset");
    let t2 = this.plugins, n2 = e.priority || 0, r2 = t2.length;
    for (let e2 = 0; e2 < t2.length; e2++) if ((t2[e2].priority || 0) > n2) {
      r2 = e2;
      break;
    }
    e.calculateBytesUsed && console.warn('TilesRenderer: Plugin "calculateBytesUsed" is deprecated and no longer called. Track memory with "resourceTracker", instead.'), t2.splice(r2, 0, e), e[pe] = true, e.init && e.init(this);
  }
  unregisterPlugin(e) {
    let t2 = this.plugins;
    if (typeof e == "string" && (e = this.getPluginByName(e)), t2.includes(e)) {
      let n2 = t2.indexOf(e);
      return t2.splice(n2, 1), e.dispose && e.dispose(), true;
    }
    return false;
  }
  getPluginByName(e) {
    return this.plugins.find((t2) => t2.name === e) || null;
  }
  invokeOnePlugin(e) {
    let t2 = [...this.plugins, this];
    for (let n2 = 0; n2 < t2.length; n2++) {
      let r2 = e(t2[n2]);
      if (r2) return r2;
    }
    return null;
  }
  invokeAllPlugins(e) {
    let t2 = [...this.plugins, this], n2 = [];
    for (let r2 = 0; r2 < t2.length; r2++) {
      let i3 = e(t2[r2]);
      i3 && n2.push(i3);
    }
    return n2.length === 0 ? null : Promise.all(n2);
  }
  traverse(e, t2, n2 = true) {
    this.root && k(this.root, (t3, ...r2) => (n2 && this.ensureChildrenArePreprocessed(t3, true), e ? e(t3, ...r2) : false), t2);
  }
  getAttributions(e = []) {
    return this.invokeAllPlugins((t2) => t2 !== this && t2.getAttributions && t2.getAttributions(e)), e;
  }
  update() {
    let { lruCache: e, usedSet: t2, stats: n2, root: r2, downloadQueue: i3, parseQueue: a3, processNodeQueue: o4, queuedTiles: s4, queuedTileSet: c4 } = this;
    if (this.rootLoadingState === 0 && (this.rootLoadingState = 2, this.invokeOnePlugin((e2) => e2.loadRootTileset && e2.loadRootTileset()).then((e2) => {
      let t3 = this.rootURL;
      t3 !== null && this.invokeAllPlugins((e3) => t3 = e3.preprocessURL ? e3.preprocessURL(t3, null) : t3), this.rootLoadingState = 4, this.rootTileset = e2, this.dispatchEvent({ type: "needs-update" }), this.dispatchEvent({
        type: "load-tileset",
        tileset: e2,
        url: t3
      }), this.dispatchEvent({
        type: "load-root-tileset",
        tileset: e2,
        url: t3
      });
    }).catch((e2) => {
      this.rootLoadingState = -1, console.error(e2), this.rootTileset = null, this.dispatchEvent({
        type: "load-error",
        tile: null,
        error: e2,
        url: this.rootURL
      });
    })), !r2) return;
    let l5 = null;
    if (this.invokeAllPlugins((e2) => {
      if (e2.doTilesNeedUpdate) {
        let t3 = e2.doTilesNeedUpdate();
        l5 = l5 === null ? t3 : !!(l5 || t3);
      }
    }), l5 === false) {
      this.dispatchEvent({ type: "update-before" }), this.dispatchEvent({ type: "update-after" });
      return;
    }
    this.dispatchEvent({ type: "update-before" }), n2.inFrustum = 0, n2.used = 0, n2.active = 0, n2.visible = 0, n2.refused = 0, n2.tilesProcessed = 0, this.frameCount++, t2.forEach((t3) => e.markUnused(t3)), t2.clear(), this.prepareForTraversal(), le(r2, this), this.removeUnusedPendingTiles(), s4.sort(e.unloadPriorityCallback);
    let u5 = 0, d4 = s4.length;
    for (; u5 < d4 && !e.isFull(); u5++) this.requestTileContents(s4[u5]);
    n2.refused += s4.length - u5, s4.length = 0, c4.clear(), e.scheduleUnload(), (i3.running || a3.running || o4.running) === false && this.isLoading === true && (this.cachedSinceLoadComplete.clear(), n2.inCacheSinceLoad = 0, this.dispatchEvent({ type: "tiles-load-end" }), this.isLoading = false), this.dispatchEvent({ type: "update-after" });
  }
  resetFailedTiles() {
    this.rootLoadingState === -1 && (this.rootLoadingState = 0);
    let e = this.stats;
    e.failed !== 0 && (this.traverse((e2) => {
      e2.internal.loadingState === -1 && (e2.internal.loadingState = 0);
    }, null, false), e.failed = 0);
  }
  calculateTileViewErrorWithPlugin(e, t2) {
    this.calculateTileViewError(e, t2);
    let { errorFalloff: n2, errorFalloffDensity: r2 } = this;
    if (n2 > 0 && Number.isFinite(t2.distanceFromCamera)) {
      let e2 = t2.distanceFromCamera * r2;
      t2.error -= n2 * (1 - Math.exp(-e2 * e2));
    }
    let i3 = null, a3 = 0, o4 = Infinity;
    this.invokeAllPlugins((t3) => {
      t3 !== this && t3.calculateTileViewError && (A.inView = true, A.error = 0, A.distance = Infinity, t3.calculateTileViewError(e, A) && (i3 === null && (i3 = true), i3 &&= A.inView, A.inView && (o4 = Math.min(o4, A.distance), a3 = Math.max(a3, A.error))));
    }), t2.inView && i3 !== false ? (t2.error = Math.max(t2.error, a3), t2.distanceFromCamera = Math.min(t2.distanceFromCamera, o4)) : i3 ? (t2.inView = true, t2.error = a3, t2.distanceFromCamera = o4) : t2.inView = false;
  }
  dispose() {
    [...this.plugins].forEach((e2) => {
      this.unregisterPlugin(e2);
    });
    let e = this.lruCache, t2 = [];
    this.traverse((e2) => (t2.push(e2), false), null, false);
    for (let n2 = 0, r2 = t2.length; n2 < r2; n2++) e.remove(t2[n2]);
    this.stats = {
      queued: 0,
      parsing: 0,
      downloading: 0,
      failed: 0,
      inFrustum: 0,
      traversed: 0,
      used: 0,
      active: 0,
      visible: 0
    }, this.frameCount = 0, this.loadingTiles.clear();
  }
  dispatchEvent(e) {
  }
  addEventListener(e, t2) {
  }
  removeEventListener(e, t2) {
  }
  parseTile(e, t2, n2) {
    return null;
  }
  prepareForTraversal() {
  }
  disposeTile(e) {
    e.traversal.visible && (e.internal.hasRenderableContent ? this.invokeOnePlugin((t3) => t3.setTileVisible && t3.setTileVisible(e, false)) : this.invokeOnePlugin((t3) => t3.setEmptyTileVisible && t3.setEmptyTileVisible(e, false)), e.traversal.visible = false), e.traversal.active && e.internal.hasRenderableContent && this.invokeOnePlugin((t3) => t3.setTileActive && t3.setTileActive(e, false)), e.traversal.active = false;
    let { scene: t2 } = e.engineData;
    t2 && this.dispatchEvent({
      type: "dispose-model",
      scene: t2,
      tile: e
    }), e.internal.loadingState === 4 && (e.internal.bytesUsed = this.resourceTracker.getBytes(e)), this.resourceTracker.releaseAll(e);
  }
  preprocessNode(e, t2, n2 = null) {
    if (this.processedTiles.add(e), this.stats.tilesProcessed++, e.content && (!("uri" in e.content) && "url" in e.content && (e.content.uri = e.content.url, delete e.content.url), e.content.boundingVolume && !("box" in e.content.boundingVolume || "sphere" in e.content.boundingVolume || "region" in e.content.boundingVolume) && delete e.content.boundingVolume), e.parent = n2, e.children = e.children || [], e.internal = {
      hasContent: false,
      hasRenderableContent: false,
      hasUnrenderableContent: false,
      loadingState: 0,
      basePath: t2,
      depth: -1,
      depthFromRenderedParent: -1,
      isVirtual: false,
      virtualChildCount: 0,
      renderer: this,
      bytesUsed: 0,
      tileset: null,
      ...e.internal
    }, e.content?.uri) {
      let t3 = r(e.content.uri), n3 = !!(t3 && /json$/.test(t3));
      e.internal.hasContent = true, e.internal.hasUnrenderableContent = n3, e.internal.hasRenderableContent = !n3;
    } else e.internal.hasContent = false, e.internal.hasUnrenderableContent = false, e.internal.hasRenderableContent = false;
    n2 ? (e.internal.depth = n2.internal.depth + 1, e.internal.depthFromRenderedParent = n2.internal.depthFromRenderedParent + +!!e.internal.hasRenderableContent) : (e.internal.depth = 0, e.internal.depthFromRenderedParent = +!!e.internal.hasRenderableContent), e.traversal = {
      distanceFromCamera: Infinity,
      error: Infinity,
      inFrustum: false,
      wasInFrustum: false,
      isLeaf: false,
      used: false,
      usedLastFrame: false,
      visible: false,
      wasSetVisible: false,
      active: false,
      wasSetActive: false,
      allChildrenReady: false,
      allChildrenLoaded: false,
      kicked: false,
      allUsedChildrenProcessed: false,
      lastFrameVisited: -1
    }, e.refine = n2 === null ? e.refine || "REPLACE" : e.refine || n2.refine, e.engineData = {
      scene: null,
      metadata: null,
      boundingVolume: null
    }, Object.defineProperty(e, "cached", {
      get() {
        return console.warn('TilesRenderer: "tile.cached" field has been renamed to "tile.engineData".'), this.engineData;
      },
      enumerable: false,
      configurable: true
    }), this.invokeAllPlugins((r2) => {
      r2 !== this && r2.preprocessNode && r2.preprocessNode(e, t2, n2);
    }), e.implicitTiling && !this.getPluginByName("IMPLICIT_TILING_PLUGIN") && console.warn("TilesRenderer: Implicit tiling requires the ImplicitTilingPlugin."), e.contents && console.warn("TilesRenderer: Multiple tile contents are not supported.");
  }
  setTileActive(e, t2) {
    t2 ? this.activeTiles.add(e) : this.activeTiles.delete(e);
  }
  setTileVisible(e, t2) {
    t2 ? this.visibleTiles.add(e) : this.visibleTiles.delete(e), this.dispatchEvent({
      type: "tile-visibility-change",
      scene: e.engineData.scene,
      tile: e,
      visible: t2
    });
  }
  calculateTileViewError(e, t2) {
  }
  removeUnusedPendingTiles() {
    let { lruCache: e, loadingTiles: t2 } = this, n2 = [];
    for (let r2 of t2) !e.isUsed(r2) && r2.internal.loadingState === 1 && n2.push(r2);
    for (let t3 = 0; t3 < n2.length; t3++) e.remove(n2[t3]);
  }
  queueTileForDownload(e) {
    let { queuedTileSet: t2 } = this;
    e.internal.loadingState !== 0 || t2.has(e) || (t2.add(e), this.lruCache.isFull() ? this.stats.refused++ : this.queuedTiles.push(e));
  }
  markTileUsed(e) {
    this.usedSet.add(e), this.lruCache.markUsed(e);
  }
  fetchData(e, t2) {
    return fetch(e, t2);
  }
  ensureChildrenArePreprocessed(e, t2 = this.stats.tilesProcessed < this.maxTilesProcessed) {
    let n2 = e.children;
    if (n2.length === 0 || n2[n2.length - 1].traversal) return;
    let r2 = (t3) => {
      for (let n3 = 0, r3 = t3.length; n3 < r3; n3++) {
        let r4 = t3[n3];
        r4 && !r4.traversal && this.preprocessNode(r4, e.internal.basePath, e);
      }
    };
    t2 ? (this.processNodeQueue.remove(e), r2(n2)) : this.processNodeQueue.has(e) || this.processNodeQueue.add(e, (e2) => {
      r2(e2.children), this._dispatchNeedsUpdateEvent();
    });
  }
  getBytesUsed(e) {
    return console.warn('TilesRenderer: "getBytesUsed" is deprecated. Use "resourceTracker.getBytes", instead.'), this.resourceTracker.getBytes(e);
  }
  calculateBytesUsed(e) {
    return console.warn('TilesRenderer: "calculateBytesUsed" is deprecated. Use "resourceTracker.getBytes", instead.'), this.resourceTracker.getBytes(e);
  }
  recalculateBytesUsed(e = null) {
    console.warn('TilesRenderer: "recalculateBytesUsed" is deprecated and does nothing. Memory is read from "resourceTracker", instead.');
  }
  async preprocessTileset(e, t2, n2 = null) {
    let [r2] = e.asset.version.split(".").map((e2) => parseInt(e2));
    console.assert(r2 <= 1, "TilesRenderer: asset.version is expected to be a 1.x or a compatible version."), (e.schema || e.schemaUri || e.metadata || e.groups || e.statistics) && !this.getPluginByName("TILESET_METADATA_PLUGIN") && console.warn("TilesRenderer: Tileset metadata requires the TilesetMetadataPlugin.");
    let i3 = e.extensionsUsed || [];
    for (let e2 = 0, t3 = i3.length; e2 < t3; e2++) _e.includes(i3[e2]) && console.warn(`TilesRenderer: The "${i3[e2]}" extension is not supported.`);
    e.root.internal = {
      ...e.root.internal,
      tileset: e
    };
    let a3 = new URL(t2, window.location.href).toString().replace(/\/[^/]*$/, "");
    this.preprocessNode(e.root, a3, n2), await this.invokeAllPlugins((r3) => r3 !== this && r3.preprocessTileset && r3.preprocessTileset(e, t2, n2));
  }
  loadRootTileset() {
    let e = this.rootURL;
    return this.invokeAllPlugins((t2) => e = t2.preprocessURL ? t2.preprocessURL(e, null) : e), this.invokeOnePlugin((t2) => t2.fetchData && t2.fetchData(e, this.fetchOptions)).then((t2) => {
      if (!(t2 instanceof Response)) return t2;
      if (t2.ok) return t2.json();
      throw Error(`TilesRenderer: Failed to load tileset "${e}" with status ${t2.status} : ${t2.statusText}`);
    }).then((t2) => this.preprocessTileset(t2, e).then(() => t2));
  }
  requestTileContents(e) {
    if (e.internal.loadingState !== 0) return;
    let t2 = false, n2 = null, i3 = new URL(e.content.uri, e.internal.basePath + "/").toString();
    this.invokeAllPlugins((t3) => i3 = t3.preprocessURL ? t3.preprocessURL(i3, e) : i3);
    let a3 = this.stats, o4 = this.lruCache, s4 = this.downloadQueue, c4 = this.parseQueue, l5 = this.loadingTiles, u5 = r(i3), d4 = new AbortController(), f3 = d4.signal;
    if (!o4.add(e, (n3) => {
      d4.abort(), t2 ? n3.children.length = 0 : this.invokeAllPlugins((e2) => {
        e2.disposeTile && e2.disposeTile(n3);
      }), a3.inCache--, this.cachedSinceLoadComplete.has(e) && (this.cachedSinceLoadComplete.delete(e), a3.inCacheSinceLoad--), n3.internal.loadingState === 1 ? a3.queued-- : n3.internal.loadingState === 2 ? a3.downloading-- : n3.internal.loadingState === 3 ? a3.parsing-- : n3.internal.loadingState === 4 && a3.loaded--, n3.internal.loadingState = 0, c4.remove(n3), s4.remove(n3), l5.delete(n3);
    })) return;
    this.isLoading || (this.isLoading = true, this.dispatchEvent({ type: "tiles-load-start" }));
    let { resourceTracker: p3 } = this, m3 = {}, h3 = e.internal.bytesUsed;
    return h3 > 0 && p3.track(e, m3, {
      label: "reserved",
      bytes: h3
    }), this.cachedSinceLoadComplete.add(e), a3.inCacheSinceLoad++, a3.inCache++, a3.queued++, e.internal.loadingState = 1, l5.add(e), s4.add(i3, e, (t3) => {
      if (f3.aborted) return Promise.resolve();
      e.internal.loadingState = 2, a3.downloading++, a3.queued--;
      let n3 = this.invokeOnePlugin((e2) => e2.fetchData && e2.fetchData(i3, {
        ...this.fetchOptions,
        signal: f3
      }));
      return this.dispatchEvent({
        type: "tile-download-start",
        tile: e,
        url: i3,
        get uri() {
          return console.warn('tile-download-start event: "uri" has been renamed to "url".'), this.url;
        }
      }), n3;
    }).then((e2) => {
      if (!f3.aborted) {
        if (!(e2 instanceof Response)) return e2;
        if (e2.ok) return u5 === "json" ? e2.json() : e2.arrayBuffer();
        throw Error(`Failed to load model with error code ${e2.status}`);
      }
    }).then((r2) => {
      if (!f3.aborted) return a3.downloading--, a3.parsing++, e.internal.loadingState = 3, c4.add(e, (a4) => f3.aborted ? Promise.resolve() : u5 === "json" && r2.root ? this.preprocessTileset(r2, i3, e).then(() => {
        f3.aborted || (e.children.push(r2.root), n2 = r2, t2 = true);
      }) : this.invokeOnePlugin((e2) => e2.parseTile && e2.parseTile(r2, a4, u5, i3, f3)));
    }).then(() => {
      f3.aborted || (a3.parsing--, a3.loaded++, e.internal.loadingState = 4, l5.delete(e), o4.setLoaded(e, true), p3.release(e, m3), h3 === 0 && p3.getBytes(e) > 0 && o4.isFull() ? o4.remove(e) : (this.dispatchEvent({ type: "needs-update" }), t2 && this.dispatchEvent({
        type: "load-tileset",
        tileset: n2,
        url: i3
      }), e.engineData.scene && this.dispatchEvent({
        type: "load-model",
        scene: e.engineData.scene,
        tile: e,
        url: i3
      })));
    }).catch((t3) => {
      f3.aborted || (t3.name === "AbortError" ? o4.remove(e) : (c4.remove(e), s4.remove(e), e.internal.loadingState === 1 ? a3.queued-- : e.internal.loadingState === 2 ? a3.downloading-- : e.internal.loadingState === 3 ? a3.parsing-- : e.internal.loadingState === 4 && a3.loaded--, a3.failed++, console.error(`TilesRenderer : Failed to load tile at url "${e.content.uri}".`), console.error(t3), e.internal.loadingState = -1, l5.delete(e), o4.setLoaded(e, true), p3.release(e, m3), this.dispatchEvent({
        type: "load-error",
        tile: e,
        error: t3,
        url: i3
      })));
    });
  }
};
function I(e) {
  if (e === null || e.byteLength < 4) return "";
  let t2;
  if (t2 = e instanceof DataView ? e : new DataView(e), String.fromCharCode(t2.getUint8(0)) === "{") return null;
  let n2 = "";
  for (let e2 = 0; e2 < 4; e2++) n2 += String.fromCharCode(t2.getUint8(e2));
  return n2;
}
var be = new TextDecoder();
function L(e) {
  return be.decode(e);
}
function R(e) {
  return e.replace(/[\\/][^\\/]+$/, "") + "/";
}
var z = class {
  constructor() {
    this.fetchOptions = {}, this.workingPath = "";
  }
  loadAsync(e) {
    return fetch(e, this.fetchOptions).then((t2) => {
      if (!t2.ok) throw Error(`Failed to load file "${e}" with status ${t2.status} : ${t2.statusText}`);
      return t2.arrayBuffer();
    }).then((t2) => (this.workingPath === "" && (this.workingPath = R(e)), this.parse(t2)));
  }
  resolveExternalURL(e) {
    return new URL(e, this.workingPath).href;
  }
  parse(e) {
    throw Error("LoaderBase: Parse not implemented.");
  }
};
function B(e, t2, n2, r2, i3, a3) {
  let o4;
  switch (r2) {
    case "SCALAR":
      o4 = 1;
      break;
    case "VEC2":
      o4 = 2;
      break;
    case "VEC3":
      o4 = 3;
      break;
    case "VEC4":
      o4 = 4;
      break;
    default:
      throw Error(`FeatureTable : Feature type not provided for "${a3}".`);
  }
  let s4, c4 = n2 * o4;
  switch (i3) {
    case "BYTE":
      s4 = new Int8Array(e, t2, c4);
      break;
    case "UNSIGNED_BYTE":
      s4 = new Uint8Array(e, t2, c4);
      break;
    case "SHORT":
      s4 = new Int16Array(e, t2, c4);
      break;
    case "UNSIGNED_SHORT":
      s4 = new Uint16Array(e, t2, c4);
      break;
    case "INT":
      s4 = new Int32Array(e, t2, c4);
      break;
    case "UNSIGNED_INT":
      s4 = new Uint32Array(e, t2, c4);
      break;
    case "FLOAT":
      s4 = new Float32Array(e, t2, c4);
      break;
    case "DOUBLE":
      s4 = new Float64Array(e, t2, c4);
      break;
    default:
      throw Error(`FeatureTable : Feature component type not provided for "${a3}".`);
  }
  return s4;
}
var V = class {
  constructor(e, t2, n2, r2) {
    this.buffer = e, this.binOffset = t2 + n2, this.binLength = r2;
    let i3 = null;
    if (n2 !== 0) {
      let r3 = new Uint8Array(e, t2, n2);
      i3 = JSON.parse(L(r3));
    } else i3 = {};
    this.header = i3;
  }
  getKeys() {
    return Object.keys(this.header).filter((e) => e !== "extensions");
  }
  getData(e, t2, n2 = null, r2 = null) {
    let i3 = this.header;
    if (!(e in i3)) return null;
    let a3 = i3[e];
    if (!(a3 instanceof Object) || Array.isArray(a3)) return a3;
    {
      let { buffer: i4, binOffset: o4, binLength: s4 } = this, c4 = a3.byteOffset || 0, l5 = a3.type || r2, u5 = a3.componentType || n2;
      if ("type" in a3 && r2 && a3.type !== r2) throw Error("FeatureTable: Specified type does not match expected type.");
      let d4 = o4 + c4, f3 = B(i4, d4, t2, l5, u5, e);
      if (d4 + f3.byteLength > o4 + s4) throw Error("FeatureTable: Feature data read outside binary body length.");
      return f3;
    }
  }
  getBuffer(e, t2) {
    let { buffer: n2, binOffset: r2 } = this;
    return n2.slice(r2 + e, r2 + e + t2);
  }
};
var xe = class {
  constructor(e) {
    this.batchTable = e;
    let t2 = e.header.extensions["3DTILES_batch_table_hierarchy"];
    this.classes = t2.classes;
    for (let e2 of this.classes) {
      let t3 = e2.instances;
      for (let n3 in t3) e2.instances[n3] = this._parseProperty(t3[n3], e2.length, n3);
    }
    if (this.instancesLength = t2.instancesLength, this.classIds = this._parseProperty(t2.classIds, this.instancesLength, "classIds"), this.parentCounts = t2.parentCounts ? this._parseProperty(t2.parentCounts, this.instancesLength, "parentCounts") : Array(this.instancesLength).fill(1), t2.parentIds) {
      let e2 = this.parentCounts.reduce((e3, t3) => e3 + t3, 0);
      this.parentIds = this._parseProperty(t2.parentIds, e2, "parentIds");
    } else this.parentIds = null;
    this.instancesIds = [];
    let n2 = {};
    for (let e2 of this.classIds) n2[e2] = n2[e2] ?? 0, this.instancesIds.push(n2[e2]), n2[e2]++;
  }
  _parseProperty(e, t2, n2) {
    if (Array.isArray(e)) return e;
    {
      let { buffer: r2, binOffset: i3 } = this.batchTable, a3 = e.byteOffset, o4 = e.componentType || "UNSIGNED_SHORT";
      return B(r2, i3 + a3, t2, "SCALAR", o4, n2);
    }
  }
  getDataFromId(e, t2 = /* @__PURE__ */ Object.create(null)) {
    let n2 = this.parentCounts[e];
    if (this.parentIds && n2 > 0) {
      let r3 = 0;
      for (let t3 = 0; t3 < e; t3++) r3 += this.parentCounts[t3];
      for (let i4 = 0; i4 < n2; i4++) {
        let n3 = this.parentIds[r3 + i4];
        n3 !== e && this.getDataFromId(n3, t2);
      }
    }
    let r2 = this.classIds[e], i3 = this.classes[r2].instances, a3 = this.classes[r2].name, o4 = this.instancesIds[e];
    for (let e2 in i3) t2[a3] = t2[a3] || /* @__PURE__ */ Object.create(null), t2[a3][e2] = i3[e2][o4];
    return t2;
  }
};
var H = class extends V {
  constructor(e, t2, n2, r2, i3) {
    super(e, n2, r2, i3), this.count = t2, this.extensions = {};
    let a3 = this.header.extensions;
    a3 && a3["3DTILES_batch_table_hierarchy"] && (this.extensions["3DTILES_batch_table_hierarchy"] = new xe(this));
  }
  getDataFromId(e, t2 = /* @__PURE__ */ Object.create(null)) {
    if (e < 0 || e >= this.count) throw Error(`BatchTable: id value "${e}" out of bounds for "${this.count}" features number.`);
    for (let n2 of this.getKeys()) {
      let r2 = super.getData(n2, this.count), i3 = ArrayBuffer.isView(r2) ? r2.length / this.count : 1;
      if (i3 === 1) t2[n2] = r2[e];
      else {
        let a3 = e * i3;
        t2[n2] = Array.from(r2.subarray(a3, a3 + i3));
      }
    }
    for (let n2 in this.extensions) {
      let r2 = this.extensions[n2];
      r2.getDataFromId instanceof Function && (t2[n2] = t2[n2] || /* @__PURE__ */ Object.create(null), r2.getDataFromId(e, t2[n2]));
    }
    return t2;
  }
  getPropertyArray(e) {
    return super.getData(e, this.count);
  }
};
var Se = class extends z {
  parse(e) {
    let t2 = new DataView(e), n2 = I(t2);
    console.assert(n2 === "b3dm");
    let r2 = t2.getUint32(4, true);
    console.assert(r2 === 1);
    let i3 = t2.getUint32(8, true);
    console.assert(i3 === e.byteLength);
    let a3 = t2.getUint32(12, true), o4 = t2.getUint32(16, true), s4 = t2.getUint32(20, true), c4 = t2.getUint32(24, true), l5 = new V(e.slice(28, 28 + a3 + o4), 0, a3, o4), u5 = 28 + a3 + o4, d4 = new H(e.slice(u5, u5 + s4 + c4), l5.getData("BATCH_LENGTH"), 0, s4, c4), f3 = u5 + s4 + c4;
    return {
      version: r2,
      featureTable: l5,
      batchTable: d4,
      glbBytes: new Uint8Array(e, f3, i3 - f3)
    };
  }
};
var Ce = class extends z {
  parse(e) {
    let t2 = new DataView(e), n2 = I(t2);
    console.assert(n2 === "i3dm");
    let r2 = t2.getUint32(4, true);
    console.assert(r2 === 1);
    let i3 = t2.getUint32(8, true);
    console.assert(i3 === e.byteLength);
    let a3 = t2.getUint32(12, true), o4 = t2.getUint32(16, true), s4 = t2.getUint32(20, true), c4 = t2.getUint32(24, true), l5 = t2.getUint32(28, true), u5 = new V(e.slice(32, 32 + a3 + o4), 0, a3, o4), d4 = 32 + a3 + o4, f3 = new H(e.slice(d4, d4 + s4 + c4), u5.getData("INSTANCES_LENGTH"), 0, s4, c4), p3 = d4 + s4 + c4, m3 = new Uint8Array(e, p3, i3 - p3), h3 = null, g3 = null, _4 = null;
    if (l5) h3 = m3, g3 = Promise.resolve();
    else {
      let e2 = this.resolveExternalURL(L(m3));
      _4 = R(e2), g3 = fetch(e2, this.fetchOptions).then((t3) => {
        if (!t3.ok) throw Error(`I3DMLoaderBase : Failed to load file "${e2}" with status ${t3.status} : ${t3.statusText}`);
        return t3.arrayBuffer();
      }).then((e3) => {
        h3 = new Uint8Array(e3);
      });
    }
    return g3.then(() => ({
      version: r2,
      featureTable: u5,
      batchTable: f3,
      glbBytes: h3,
      gltfWorkingPath: _4
    }));
  }
};
var we = class extends z {
  parse(e) {
    let t2 = new DataView(e), n2 = I(t2);
    console.assert(n2 === "pnts");
    let r2 = t2.getUint32(4, true);
    console.assert(r2 === 1);
    let i3 = t2.getUint32(8, true);
    console.assert(i3 === e.byteLength);
    let a3 = t2.getUint32(12, true), o4 = t2.getUint32(16, true), s4 = t2.getUint32(20, true), c4 = t2.getUint32(24, true), l5 = new V(e.slice(28, 28 + a3 + o4), 0, a3, o4), u5 = 28 + a3 + o4, d4 = new H(e.slice(u5, u5 + s4 + c4), l5.getData("BATCH_LENGTH") || l5.getData("POINTS_LENGTH"), 0, s4, c4);
    return Promise.resolve({
      version: r2,
      featureTable: l5,
      batchTable: d4
    });
  }
};
var Te = class extends z {
  parse(e) {
    let t2 = new DataView(e), n2 = I(t2);
    console.assert(n2 === "cmpt", 'CMPTLoader: The magic bytes equal "cmpt".');
    let r2 = t2.getUint32(4, true);
    console.assert(r2 === 1, 'CMPTLoader: The version listed in the header is "1".');
    let i3 = t2.getUint32(8, true);
    console.assert(i3 === e.byteLength, "CMPTLoader: The contents buffer length listed in the header matches the file.");
    let a3 = t2.getUint32(12, true), o4 = [], s4 = 16;
    for (let t3 = 0; t3 < a3; t3++) {
      let t4 = new DataView(e, s4, 12), n3 = I(t4), r3 = t4.getUint32(4, true), i4 = t4.getUint32(8, true), a4 = new Uint8Array(e, s4, i4);
      o4.push({
        type: n3,
        buffer: a4,
        version: r3
      }), s4 += i4;
    }
    return {
      version: r2,
      tiles: o4
    };
  }
};
var U = Math.PI;
var De = U / 2;

// node_modules/3d-tiles-renderer/build/renderer-DoMgZse-.js
import { Box3 as l2, BufferAttribute as u2, BufferGeometry as d, Clock as f, Color as p, DefaultLoadingManager as m, Euler as h, EventDispatcher as g, Frustum as _2, Group as v2, ImageBitmapLoader as y2, InstancedMesh as ee2, Loader as b2, LoadingManager as x2, MathUtils as S2, Matrix3 as te2, Matrix4 as C2, Mesh as ne2, OrthographicCamera as re2, PerspectiveCamera as ie2, Plane as ae2, PlaneGeometry as oe2, Points as se2, PointsMaterial as ce2, Quaternion as w2, Ray as le2, Raycaster as ue2, ShaderMaterial as de, Sphere as fe, Spherical as pe2, Texture as me2, TextureLoader as he2, TextureUtils as ge2, Vector2 as T2, Vector3 as E2 } from "three";

// node_modules/three/examples/jsm/loaders/GLTFLoader.js
import {
  AnimationClip,
  Bone,
  Box3,
  BufferAttribute as BufferAttribute2,
  BufferGeometry as BufferGeometry2,
  ClampToEdgeWrapping,
  Color,
  ColorManagement,
  DirectionalLight,
  DoubleSide,
  FileLoader,
  FrontSide,
  Group,
  ImageBitmapLoader,
  InstancedMesh,
  InterleavedBuffer as InterleavedBuffer2,
  InterleavedBufferAttribute as InterleavedBufferAttribute2,
  Interpolant,
  InterpolateDiscrete,
  InterpolateLinear,
  Line,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearMipmapNearestFilter,
  LinearSRGBColorSpace,
  Loader,
  LoaderUtils,
  Material,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MirroredRepeatWrapping,
  NearestFilter,
  NearestMipmapLinearFilter,
  NearestMipmapNearestFilter,
  NumberKeyframeTrack,
  Object3D,
  OrthographicCamera,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  PropertyBinding,
  Quaternion,
  QuaternionKeyframeTrack,
  RepeatWrapping,
  Skeleton,
  SkinnedMesh,
  Sphere,
  SpotLight,
  Texture,
  TextureLoader,
  TriangleFanDrawMode as TriangleFanDrawMode2,
  TriangleStripDrawMode as TriangleStripDrawMode2,
  Vector2,
  Vector3 as Vector32,
  VectorKeyframeTrack,
  SRGBColorSpace,
  InstancedBufferAttribute as InstancedBufferAttribute2
} from "three";

// node_modules/three/examples/jsm/utils/BufferGeometryUtils.js
import {
  BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  TriangleFanDrawMode,
  TriangleStripDrawMode,
  TrianglesDrawMode,
  Vector3
} from "three";
function estimateBytesUsed(geometry) {
  let mem = 0;
  for (const name in geometry.attributes) {
    const attr = geometry.getAttribute(name);
    mem += attr.count * attr.itemSize * attr.array.BYTES_PER_ELEMENT;
  }
  const indices = geometry.getIndex();
  mem += indices ? indices.count * indices.itemSize * indices.array.BYTES_PER_ELEMENT : 0;
  return mem;
}
function toTrianglesDrawMode(geometry, drawMode) {
  if (drawMode === TrianglesDrawMode) {
    console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.");
    return geometry;
  }
  if (drawMode === TriangleFanDrawMode || drawMode === TriangleStripDrawMode) {
    let index = geometry.getIndex();
    if (index === null) {
      const indices = [];
      const position = geometry.getAttribute("position");
      if (position !== void 0) {
        for (let i3 = 0; i3 < position.count; i3++) {
          indices.push(i3);
        }
        geometry.setIndex(indices);
        index = geometry.getIndex();
      } else {
        console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.");
        return geometry;
      }
    }
    const numberOfTriangles = index.count - 2;
    const newIndices = [];
    if (drawMode === TriangleFanDrawMode) {
      for (let i3 = 1; i3 <= numberOfTriangles; i3++) {
        newIndices.push(index.getX(0));
        newIndices.push(index.getX(i3));
        newIndices.push(index.getX(i3 + 1));
      }
    } else {
      for (let i3 = 0; i3 < numberOfTriangles; i3++) {
        if (i3 % 2 === 0) {
          newIndices.push(index.getX(i3));
          newIndices.push(index.getX(i3 + 1));
          newIndices.push(index.getX(i3 + 2));
        } else {
          newIndices.push(index.getX(i3 + 2));
          newIndices.push(index.getX(i3 + 1));
          newIndices.push(index.getX(i3));
        }
      }
    }
    if (newIndices.length / 3 !== numberOfTriangles) {
      console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");
    }
    const newGeometry = geometry.clone();
    newGeometry.setIndex(newIndices);
    newGeometry.clearGroups();
    return newGeometry;
  } else {
    console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:", drawMode);
    return geometry;
  }
}

// node_modules/three/examples/jsm/loaders/GLTFLoader.js
var GLTFLoader = class extends Loader {
  constructor(manager) {
    super(manager);
    this.dracoLoader = null;
    this.ktx2Loader = null;
    this.meshoptDecoder = null;
    this.pluginCallbacks = [];
    this.register(function(parser) {
      return new GLTFMaterialsClearcoatExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsDispersionExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFTextureBasisUExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFTextureWebPExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFTextureAVIFExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsSheenExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsTransmissionExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsVolumeExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsIorExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsEmissiveStrengthExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsSpecularExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsIridescenceExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsAnisotropyExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMaterialsBumpExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFLightsExtension(parser);
    });
    this.register(function(parser) {
      return new GLTFMeshoptCompression(parser);
    });
    this.register(function(parser) {
      return new GLTFMeshGpuInstancing(parser);
    });
  }
  load(url, onLoad, onProgress, onError) {
    const scope = this;
    let resourcePath;
    if (this.resourcePath !== "") {
      resourcePath = this.resourcePath;
    } else if (this.path !== "") {
      const relativeUrl = LoaderUtils.extractUrlBase(url);
      resourcePath = LoaderUtils.resolveURL(relativeUrl, this.path);
    } else {
      resourcePath = LoaderUtils.extractUrlBase(url);
    }
    this.manager.itemStart(url);
    const _onError = function(e) {
      if (onError) {
        onError(e);
      } else {
        console.error(e);
      }
      scope.manager.itemError(url);
      scope.manager.itemEnd(url);
    };
    const loader = new FileLoader(this.manager);
    loader.setPath(this.path);
    loader.setResponseType("arraybuffer");
    loader.setRequestHeader(this.requestHeader);
    loader.setWithCredentials(this.withCredentials);
    loader.load(url, function(data) {
      try {
        scope.parse(data, resourcePath, function(gltf) {
          onLoad(gltf);
          scope.manager.itemEnd(url);
        }, _onError);
      } catch (e) {
        _onError(e);
      }
    }, onProgress, _onError);
  }
  setDRACOLoader(dracoLoader) {
    this.dracoLoader = dracoLoader;
    return this;
  }
  setKTX2Loader(ktx2Loader) {
    this.ktx2Loader = ktx2Loader;
    return this;
  }
  setMeshoptDecoder(meshoptDecoder) {
    this.meshoptDecoder = meshoptDecoder;
    return this;
  }
  register(callback) {
    if (this.pluginCallbacks.indexOf(callback) === -1) {
      this.pluginCallbacks.push(callback);
    }
    return this;
  }
  unregister(callback) {
    if (this.pluginCallbacks.indexOf(callback) !== -1) {
      this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(callback), 1);
    }
    return this;
  }
  parse(data, path, onLoad, onError) {
    let json;
    const extensions = {};
    const plugins = {};
    const textDecoder = new TextDecoder();
    if (typeof data === "string") {
      json = JSON.parse(data);
    } else if (data instanceof ArrayBuffer) {
      const magic = textDecoder.decode(new Uint8Array(data, 0, 4));
      if (magic === BINARY_EXTENSION_HEADER_MAGIC) {
        try {
          extensions[EXTENSIONS.KHR_BINARY_GLTF] = new GLTFBinaryExtension(data);
        } catch (error) {
          if (onError) onError(error);
          return;
        }
        json = JSON.parse(extensions[EXTENSIONS.KHR_BINARY_GLTF].content);
      } else {
        json = JSON.parse(textDecoder.decode(data));
      }
    } else {
      json = data;
    }
    if (json.asset === void 0 || json.asset.version[0] < 2) {
      if (onError) onError(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));
      return;
    }
    const parser = new GLTFParser(json, {
      path: path || this.resourcePath || "",
      crossOrigin: this.crossOrigin,
      requestHeader: this.requestHeader,
      manager: this.manager,
      ktx2Loader: this.ktx2Loader,
      meshoptDecoder: this.meshoptDecoder
    });
    parser.fileLoader.setRequestHeader(this.requestHeader);
    for (let i3 = 0; i3 < this.pluginCallbacks.length; i3++) {
      const plugin = this.pluginCallbacks[i3](parser);
      if (!plugin.name) console.error("THREE.GLTFLoader: Invalid plugin found: missing name");
      plugins[plugin.name] = plugin;
      extensions[plugin.name] = true;
    }
    if (json.extensionsUsed) {
      for (let i3 = 0; i3 < json.extensionsUsed.length; ++i3) {
        const extensionName = json.extensionsUsed[i3];
        const extensionsRequired = json.extensionsRequired || [];
        switch (extensionName) {
          case EXTENSIONS.KHR_MATERIALS_UNLIT:
            extensions[extensionName] = new GLTFMaterialsUnlitExtension();
            break;
          case EXTENSIONS.KHR_DRACO_MESH_COMPRESSION:
            extensions[extensionName] = new GLTFDracoMeshCompressionExtension(json, this.dracoLoader);
            break;
          case EXTENSIONS.KHR_TEXTURE_TRANSFORM:
            extensions[extensionName] = new GLTFTextureTransformExtension();
            break;
          case EXTENSIONS.KHR_MESH_QUANTIZATION:
            extensions[extensionName] = new GLTFMeshQuantizationExtension();
            break;
          default:
            if (extensionsRequired.indexOf(extensionName) >= 0 && plugins[extensionName] === void 0) {
              console.warn('THREE.GLTFLoader: Unknown extension "' + extensionName + '".');
            }
        }
      }
    }
    parser.setExtensions(extensions);
    parser.setPlugins(plugins);
    parser.parse(onLoad, onError);
  }
  parseAsync(data, path) {
    const scope = this;
    return new Promise(function(resolve, reject) {
      scope.parse(data, path, resolve, reject);
    });
  }
};
function GLTFRegistry() {
  let objects = {};
  return {
    get: function(key) {
      return objects[key];
    },
    add: function(key, object) {
      objects[key] = object;
    },
    remove: function(key) {
      delete objects[key];
    },
    removeAll: function() {
      objects = {};
    }
  };
}
var EXTENSIONS = {
  KHR_BINARY_GLTF: "KHR_binary_glTF",
  KHR_DRACO_MESH_COMPRESSION: "KHR_draco_mesh_compression",
  KHR_LIGHTS_PUNCTUAL: "KHR_lights_punctual",
  KHR_MATERIALS_CLEARCOAT: "KHR_materials_clearcoat",
  KHR_MATERIALS_DISPERSION: "KHR_materials_dispersion",
  KHR_MATERIALS_IOR: "KHR_materials_ior",
  KHR_MATERIALS_SHEEN: "KHR_materials_sheen",
  KHR_MATERIALS_SPECULAR: "KHR_materials_specular",
  KHR_MATERIALS_TRANSMISSION: "KHR_materials_transmission",
  KHR_MATERIALS_IRIDESCENCE: "KHR_materials_iridescence",
  KHR_MATERIALS_ANISOTROPY: "KHR_materials_anisotropy",
  KHR_MATERIALS_UNLIT: "KHR_materials_unlit",
  KHR_MATERIALS_VOLUME: "KHR_materials_volume",
  KHR_TEXTURE_BASISU: "KHR_texture_basisu",
  KHR_TEXTURE_TRANSFORM: "KHR_texture_transform",
  KHR_MESH_QUANTIZATION: "KHR_mesh_quantization",
  KHR_MATERIALS_EMISSIVE_STRENGTH: "KHR_materials_emissive_strength",
  EXT_MATERIALS_BUMP: "EXT_materials_bump",
  EXT_TEXTURE_WEBP: "EXT_texture_webp",
  EXT_TEXTURE_AVIF: "EXT_texture_avif",
  EXT_MESHOPT_COMPRESSION: "EXT_meshopt_compression",
  EXT_MESH_GPU_INSTANCING: "EXT_mesh_gpu_instancing"
};
var GLTFLightsExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_LIGHTS_PUNCTUAL;
    this.cache = { refs: {}, uses: {} };
  }
  _markDefs() {
    const parser = this.parser;
    const nodeDefs = this.parser.json.nodes || [];
    for (let nodeIndex = 0, nodeLength = nodeDefs.length; nodeIndex < nodeLength; nodeIndex++) {
      const nodeDef = nodeDefs[nodeIndex];
      if (nodeDef.extensions && nodeDef.extensions[this.name] && nodeDef.extensions[this.name].light !== void 0) {
        parser._addNodeRef(this.cache, nodeDef.extensions[this.name].light);
      }
    }
  }
  _loadLight(lightIndex) {
    const parser = this.parser;
    const cacheKey = "light:" + lightIndex;
    let dependency = parser.cache.get(cacheKey);
    if (dependency) return dependency;
    const json = parser.json;
    const extensions = json.extensions && json.extensions[this.name] || {};
    const lightDefs = extensions.lights || [];
    const lightDef = lightDefs[lightIndex];
    let lightNode;
    const color = new Color(16777215);
    if (lightDef.color !== void 0) color.setRGB(lightDef.color[0], lightDef.color[1], lightDef.color[2], LinearSRGBColorSpace);
    const range = lightDef.range !== void 0 ? lightDef.range : 0;
    switch (lightDef.type) {
      case "directional":
        lightNode = new DirectionalLight(color);
        lightNode.target.position.set(0, 0, -1);
        lightNode.add(lightNode.target);
        break;
      case "point":
        lightNode = new PointLight(color);
        lightNode.distance = range;
        break;
      case "spot":
        lightNode = new SpotLight(color);
        lightNode.distance = range;
        lightDef.spot = lightDef.spot || {};
        lightDef.spot.innerConeAngle = lightDef.spot.innerConeAngle !== void 0 ? lightDef.spot.innerConeAngle : 0;
        lightDef.spot.outerConeAngle = lightDef.spot.outerConeAngle !== void 0 ? lightDef.spot.outerConeAngle : Math.PI / 4;
        lightNode.angle = lightDef.spot.outerConeAngle;
        lightNode.penumbra = 1 - lightDef.spot.innerConeAngle / lightDef.spot.outerConeAngle;
        lightNode.target.position.set(0, 0, -1);
        lightNode.add(lightNode.target);
        break;
      default:
        throw new Error("THREE.GLTFLoader: Unexpected light type: " + lightDef.type);
    }
    lightNode.position.set(0, 0, 0);
    lightNode.decay = 2;
    assignExtrasToUserData(lightNode, lightDef);
    if (lightDef.intensity !== void 0) lightNode.intensity = lightDef.intensity;
    lightNode.name = parser.createUniqueName(lightDef.name || "light_" + lightIndex);
    dependency = Promise.resolve(lightNode);
    parser.cache.add(cacheKey, dependency);
    return dependency;
  }
  getDependency(type, index) {
    if (type !== "light") return;
    return this._loadLight(index);
  }
  createNodeAttachment(nodeIndex) {
    const self2 = this;
    const parser = this.parser;
    const json = parser.json;
    const nodeDef = json.nodes[nodeIndex];
    const lightDef = nodeDef.extensions && nodeDef.extensions[this.name] || {};
    const lightIndex = lightDef.light;
    if (lightIndex === void 0) return null;
    return this._loadLight(lightIndex).then(function(light) {
      return parser._getNodeRef(self2.cache, lightIndex, light);
    });
  }
};
var GLTFMaterialsUnlitExtension = class {
  constructor() {
    this.name = EXTENSIONS.KHR_MATERIALS_UNLIT;
  }
  getMaterialType() {
    return MeshBasicMaterial;
  }
  extendParams(materialParams, materialDef, parser) {
    const pending = [];
    materialParams.color = new Color(1, 1, 1);
    materialParams.opacity = 1;
    const metallicRoughness = materialDef.pbrMetallicRoughness;
    if (metallicRoughness) {
      if (Array.isArray(metallicRoughness.baseColorFactor)) {
        const array = metallicRoughness.baseColorFactor;
        materialParams.color.setRGB(array[0], array[1], array[2], LinearSRGBColorSpace);
        materialParams.opacity = array[3];
      }
      if (metallicRoughness.baseColorTexture !== void 0) {
        pending.push(parser.assignTexture(materialParams, "map", metallicRoughness.baseColorTexture, SRGBColorSpace));
      }
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsEmissiveStrengthExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_EMISSIVE_STRENGTH;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const emissiveStrength = materialDef.extensions[this.name].emissiveStrength;
    if (emissiveStrength !== void 0) {
      materialParams.emissiveIntensity = emissiveStrength;
    }
    return Promise.resolve();
  }
};
var GLTFMaterialsClearcoatExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_CLEARCOAT;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    const extension = materialDef.extensions[this.name];
    if (extension.clearcoatFactor !== void 0) {
      materialParams.clearcoat = extension.clearcoatFactor;
    }
    if (extension.clearcoatTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "clearcoatMap", extension.clearcoatTexture));
    }
    if (extension.clearcoatRoughnessFactor !== void 0) {
      materialParams.clearcoatRoughness = extension.clearcoatRoughnessFactor;
    }
    if (extension.clearcoatRoughnessTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "clearcoatRoughnessMap", extension.clearcoatRoughnessTexture));
    }
    if (extension.clearcoatNormalTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "clearcoatNormalMap", extension.clearcoatNormalTexture));
      if (extension.clearcoatNormalTexture.scale !== void 0) {
        const scale = extension.clearcoatNormalTexture.scale;
        materialParams.clearcoatNormalScale = new Vector2(scale, scale);
      }
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsDispersionExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_DISPERSION;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const extension = materialDef.extensions[this.name];
    materialParams.dispersion = extension.dispersion !== void 0 ? extension.dispersion : 0;
    return Promise.resolve();
  }
};
var GLTFMaterialsIridescenceExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_IRIDESCENCE;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    const extension = materialDef.extensions[this.name];
    if (extension.iridescenceFactor !== void 0) {
      materialParams.iridescence = extension.iridescenceFactor;
    }
    if (extension.iridescenceTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "iridescenceMap", extension.iridescenceTexture));
    }
    if (extension.iridescenceIor !== void 0) {
      materialParams.iridescenceIOR = extension.iridescenceIor;
    }
    if (materialParams.iridescenceThicknessRange === void 0) {
      materialParams.iridescenceThicknessRange = [100, 400];
    }
    if (extension.iridescenceThicknessMinimum !== void 0) {
      materialParams.iridescenceThicknessRange[0] = extension.iridescenceThicknessMinimum;
    }
    if (extension.iridescenceThicknessMaximum !== void 0) {
      materialParams.iridescenceThicknessRange[1] = extension.iridescenceThicknessMaximum;
    }
    if (extension.iridescenceThicknessTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "iridescenceThicknessMap", extension.iridescenceThicknessTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsSheenExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_SHEEN;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    materialParams.sheenColor = new Color(0, 0, 0);
    materialParams.sheenRoughness = 0;
    materialParams.sheen = 1;
    const extension = materialDef.extensions[this.name];
    if (extension.sheenColorFactor !== void 0) {
      const colorFactor = extension.sheenColorFactor;
      materialParams.sheenColor.setRGB(colorFactor[0], colorFactor[1], colorFactor[2], LinearSRGBColorSpace);
    }
    if (extension.sheenRoughnessFactor !== void 0) {
      materialParams.sheenRoughness = extension.sheenRoughnessFactor;
    }
    if (extension.sheenColorTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "sheenColorMap", extension.sheenColorTexture, SRGBColorSpace));
    }
    if (extension.sheenRoughnessTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "sheenRoughnessMap", extension.sheenRoughnessTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsTransmissionExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_TRANSMISSION;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    const extension = materialDef.extensions[this.name];
    if (extension.transmissionFactor !== void 0) {
      materialParams.transmission = extension.transmissionFactor;
    }
    if (extension.transmissionTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "transmissionMap", extension.transmissionTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsVolumeExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_VOLUME;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    const extension = materialDef.extensions[this.name];
    materialParams.thickness = extension.thicknessFactor !== void 0 ? extension.thicknessFactor : 0;
    if (extension.thicknessTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "thicknessMap", extension.thicknessTexture));
    }
    materialParams.attenuationDistance = extension.attenuationDistance || Infinity;
    const colorArray = extension.attenuationColor || [1, 1, 1];
    materialParams.attenuationColor = new Color().setRGB(colorArray[0], colorArray[1], colorArray[2], LinearSRGBColorSpace);
    return Promise.all(pending);
  }
};
var GLTFMaterialsIorExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_IOR;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const extension = materialDef.extensions[this.name];
    materialParams.ior = extension.ior !== void 0 ? extension.ior : 1.5;
    return Promise.resolve();
  }
};
var GLTFMaterialsSpecularExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_SPECULAR;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    const extension = materialDef.extensions[this.name];
    materialParams.specularIntensity = extension.specularFactor !== void 0 ? extension.specularFactor : 1;
    if (extension.specularTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "specularIntensityMap", extension.specularTexture));
    }
    const colorArray = extension.specularColorFactor || [1, 1, 1];
    materialParams.specularColor = new Color().setRGB(colorArray[0], colorArray[1], colorArray[2], LinearSRGBColorSpace);
    if (extension.specularColorTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "specularColorMap", extension.specularColorTexture, SRGBColorSpace));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsBumpExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.EXT_MATERIALS_BUMP;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    const extension = materialDef.extensions[this.name];
    materialParams.bumpScale = extension.bumpFactor !== void 0 ? extension.bumpFactor : 1;
    if (extension.bumpTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "bumpMap", extension.bumpTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFMaterialsAnisotropyExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_MATERIALS_ANISOTROPY;
  }
  getMaterialType(materialIndex) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) return null;
    return MeshPhysicalMaterial;
  }
  extendMaterialParams(materialIndex, materialParams) {
    const parser = this.parser;
    const materialDef = parser.json.materials[materialIndex];
    if (!materialDef.extensions || !materialDef.extensions[this.name]) {
      return Promise.resolve();
    }
    const pending = [];
    const extension = materialDef.extensions[this.name];
    if (extension.anisotropyStrength !== void 0) {
      materialParams.anisotropy = extension.anisotropyStrength;
    }
    if (extension.anisotropyRotation !== void 0) {
      materialParams.anisotropyRotation = extension.anisotropyRotation;
    }
    if (extension.anisotropyTexture !== void 0) {
      pending.push(parser.assignTexture(materialParams, "anisotropyMap", extension.anisotropyTexture));
    }
    return Promise.all(pending);
  }
};
var GLTFTextureBasisUExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.KHR_TEXTURE_BASISU;
  }
  loadTexture(textureIndex) {
    const parser = this.parser;
    const json = parser.json;
    const textureDef = json.textures[textureIndex];
    if (!textureDef.extensions || !textureDef.extensions[this.name]) {
      return null;
    }
    const extension = textureDef.extensions[this.name];
    const loader = parser.options.ktx2Loader;
    if (!loader) {
      if (json.extensionsRequired && json.extensionsRequired.indexOf(this.name) >= 0) {
        throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");
      } else {
        return null;
      }
    }
    return parser.loadTextureImage(textureIndex, extension.source, loader);
  }
};
var GLTFTextureWebPExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.EXT_TEXTURE_WEBP;
    this.isSupported = null;
  }
  loadTexture(textureIndex) {
    const name = this.name;
    const parser = this.parser;
    const json = parser.json;
    const textureDef = json.textures[textureIndex];
    if (!textureDef.extensions || !textureDef.extensions[name]) {
      return null;
    }
    const extension = textureDef.extensions[name];
    const source = json.images[extension.source];
    let loader = parser.textureLoader;
    if (source.uri) {
      const handler = parser.options.manager.getHandler(source.uri);
      if (handler !== null) loader = handler;
    }
    return this.detectSupport().then(function(isSupported) {
      if (isSupported) return parser.loadTextureImage(textureIndex, extension.source, loader);
      if (json.extensionsRequired && json.extensionsRequired.indexOf(name) >= 0) {
        throw new Error("THREE.GLTFLoader: WebP required by asset but unsupported.");
      }
      return parser.loadTexture(textureIndex);
    });
  }
  detectSupport() {
    if (!this.isSupported) {
      this.isSupported = new Promise(function(resolve) {
        const image = new Image();
        image.src = "data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";
        image.onload = image.onerror = function() {
          resolve(image.height === 1);
        };
      });
    }
    return this.isSupported;
  }
};
var GLTFTextureAVIFExtension = class {
  constructor(parser) {
    this.parser = parser;
    this.name = EXTENSIONS.EXT_TEXTURE_AVIF;
    this.isSupported = null;
  }
  loadTexture(textureIndex) {
    const name = this.name;
    const parser = this.parser;
    const json = parser.json;
    const textureDef = json.textures[textureIndex];
    if (!textureDef.extensions || !textureDef.extensions[name]) {
      return null;
    }
    const extension = textureDef.extensions[name];
    const source = json.images[extension.source];
    let loader = parser.textureLoader;
    if (source.uri) {
      const handler = parser.options.manager.getHandler(source.uri);
      if (handler !== null) loader = handler;
    }
    return this.detectSupport().then(function(isSupported) {
      if (isSupported) return parser.loadTextureImage(textureIndex, extension.source, loader);
      if (json.extensionsRequired && json.extensionsRequired.indexOf(name) >= 0) {
        throw new Error("THREE.GLTFLoader: AVIF required by asset but unsupported.");
      }
      return parser.loadTexture(textureIndex);
    });
  }
  detectSupport() {
    if (!this.isSupported) {
      this.isSupported = new Promise(function(resolve) {
        const image = new Image();
        image.src = "data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=";
        image.onload = image.onerror = function() {
          resolve(image.height === 1);
        };
      });
    }
    return this.isSupported;
  }
};
var GLTFMeshoptCompression = class {
  constructor(parser) {
    this.name = EXTENSIONS.EXT_MESHOPT_COMPRESSION;
    this.parser = parser;
  }
  loadBufferView(index) {
    const json = this.parser.json;
    const bufferView = json.bufferViews[index];
    if (bufferView.extensions && bufferView.extensions[this.name]) {
      const extensionDef = bufferView.extensions[this.name];
      const buffer = this.parser.getDependency("buffer", extensionDef.buffer);
      const decoder = this.parser.options.meshoptDecoder;
      if (!decoder || !decoder.supported) {
        if (json.extensionsRequired && json.extensionsRequired.indexOf(this.name) >= 0) {
          throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");
        } else {
          return null;
        }
      }
      return buffer.then(function(res) {
        const byteOffset = extensionDef.byteOffset || 0;
        const byteLength = extensionDef.byteLength || 0;
        const count = extensionDef.count;
        const stride = extensionDef.byteStride;
        const source = new Uint8Array(res, byteOffset, byteLength);
        if (decoder.decodeGltfBufferAsync) {
          return decoder.decodeGltfBufferAsync(count, stride, source, extensionDef.mode, extensionDef.filter).then(function(res2) {
            return res2.buffer;
          });
        } else {
          return decoder.ready.then(function() {
            const result = new ArrayBuffer(count * stride);
            decoder.decodeGltfBuffer(new Uint8Array(result), count, stride, source, extensionDef.mode, extensionDef.filter);
            return result;
          });
        }
      });
    } else {
      return null;
    }
  }
};
var GLTFMeshGpuInstancing = class {
  constructor(parser) {
    this.name = EXTENSIONS.EXT_MESH_GPU_INSTANCING;
    this.parser = parser;
  }
  createNodeMesh(nodeIndex) {
    const json = this.parser.json;
    const nodeDef = json.nodes[nodeIndex];
    if (!nodeDef.extensions || !nodeDef.extensions[this.name] || nodeDef.mesh === void 0) {
      return null;
    }
    const meshDef = json.meshes[nodeDef.mesh];
    for (const primitive of meshDef.primitives) {
      if (primitive.mode !== WEBGL_CONSTANTS.TRIANGLES && primitive.mode !== WEBGL_CONSTANTS.TRIANGLE_STRIP && primitive.mode !== WEBGL_CONSTANTS.TRIANGLE_FAN && primitive.mode !== void 0) {
        return null;
      }
    }
    const extensionDef = nodeDef.extensions[this.name];
    const attributesDef = extensionDef.attributes;
    const pending = [];
    const attributes = {};
    for (const key in attributesDef) {
      pending.push(this.parser.getDependency("accessor", attributesDef[key]).then((accessor) => {
        attributes[key] = accessor;
        return attributes[key];
      }));
    }
    if (pending.length < 1) {
      return null;
    }
    pending.push(this.parser.createNodeMesh(nodeIndex));
    return Promise.all(pending).then((results) => {
      const nodeObject = results.pop();
      const meshes = nodeObject.isGroup ? nodeObject.children : [nodeObject];
      const count = results[0].count;
      const instancedMeshes = [];
      for (const mesh of meshes) {
        const m3 = new Matrix4();
        const p3 = new Vector32();
        const q = new Quaternion();
        const s4 = new Vector32(1, 1, 1);
        const instancedMesh = new InstancedMesh(mesh.geometry, mesh.material, count);
        for (let i3 = 0; i3 < count; i3++) {
          if (attributes.TRANSLATION) {
            p3.fromBufferAttribute(attributes.TRANSLATION, i3);
          }
          if (attributes.ROTATION) {
            q.fromBufferAttribute(attributes.ROTATION, i3);
          }
          if (attributes.SCALE) {
            s4.fromBufferAttribute(attributes.SCALE, i3);
          }
          instancedMesh.setMatrixAt(i3, m3.compose(p3, q, s4));
        }
        for (const attributeName in attributes) {
          if (attributeName === "_COLOR_0") {
            const attr = attributes[attributeName];
            instancedMesh.instanceColor = new InstancedBufferAttribute2(attr.array, attr.itemSize, attr.normalized);
          } else if (attributeName !== "TRANSLATION" && attributeName !== "ROTATION" && attributeName !== "SCALE") {
            mesh.geometry.setAttribute(attributeName, attributes[attributeName]);
          }
        }
        Object3D.prototype.copy.call(instancedMesh, mesh);
        this.parser.assignFinalMaterial(instancedMesh);
        instancedMeshes.push(instancedMesh);
      }
      if (nodeObject.isGroup) {
        nodeObject.clear();
        nodeObject.add(...instancedMeshes);
        return nodeObject;
      }
      return instancedMeshes[0];
    });
  }
};
var BINARY_EXTENSION_HEADER_MAGIC = "glTF";
var BINARY_EXTENSION_HEADER_LENGTH = 12;
var BINARY_EXTENSION_CHUNK_TYPES = { JSON: 1313821514, BIN: 5130562 };
var GLTFBinaryExtension = class {
  constructor(data) {
    this.name = EXTENSIONS.KHR_BINARY_GLTF;
    this.content = null;
    this.body = null;
    const headerView = new DataView(data, 0, BINARY_EXTENSION_HEADER_LENGTH);
    const textDecoder = new TextDecoder();
    this.header = {
      magic: textDecoder.decode(new Uint8Array(data.slice(0, 4))),
      version: headerView.getUint32(4, true),
      length: headerView.getUint32(8, true)
    };
    if (this.header.magic !== BINARY_EXTENSION_HEADER_MAGIC) {
      throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");
    } else if (this.header.version < 2) {
      throw new Error("THREE.GLTFLoader: Legacy binary file detected.");
    }
    const chunkContentsLength = this.header.length - BINARY_EXTENSION_HEADER_LENGTH;
    const chunkView = new DataView(data, BINARY_EXTENSION_HEADER_LENGTH);
    let chunkIndex = 0;
    while (chunkIndex < chunkContentsLength) {
      const chunkLength = chunkView.getUint32(chunkIndex, true);
      chunkIndex += 4;
      const chunkType = chunkView.getUint32(chunkIndex, true);
      chunkIndex += 4;
      if (chunkType === BINARY_EXTENSION_CHUNK_TYPES.JSON) {
        const contentArray = new Uint8Array(data, BINARY_EXTENSION_HEADER_LENGTH + chunkIndex, chunkLength);
        this.content = textDecoder.decode(contentArray);
      } else if (chunkType === BINARY_EXTENSION_CHUNK_TYPES.BIN) {
        const byteOffset = BINARY_EXTENSION_HEADER_LENGTH + chunkIndex;
        this.body = data.slice(byteOffset, byteOffset + chunkLength);
      }
      chunkIndex += chunkLength;
    }
    if (this.content === null) {
      throw new Error("THREE.GLTFLoader: JSON content not found.");
    }
  }
};
var GLTFDracoMeshCompressionExtension = class {
  constructor(json, dracoLoader) {
    if (!dracoLoader) {
      throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");
    }
    this.name = EXTENSIONS.KHR_DRACO_MESH_COMPRESSION;
    this.json = json;
    this.dracoLoader = dracoLoader;
    this.dracoLoader.preload();
  }
  decodePrimitive(primitive, parser) {
    const json = this.json;
    const dracoLoader = this.dracoLoader;
    const bufferViewIndex = primitive.extensions[this.name].bufferView;
    const gltfAttributeMap = primitive.extensions[this.name].attributes;
    const threeAttributeMap = {};
    const attributeNormalizedMap = {};
    const attributeTypeMap = {};
    for (const attributeName in gltfAttributeMap) {
      const threeAttributeName = ATTRIBUTES[attributeName] || attributeName.toLowerCase();
      threeAttributeMap[threeAttributeName] = gltfAttributeMap[attributeName];
    }
    for (const attributeName in primitive.attributes) {
      const threeAttributeName = ATTRIBUTES[attributeName] || attributeName.toLowerCase();
      if (gltfAttributeMap[attributeName] !== void 0) {
        const accessorDef = json.accessors[primitive.attributes[attributeName]];
        const componentType = WEBGL_COMPONENT_TYPES[accessorDef.componentType];
        attributeTypeMap[threeAttributeName] = componentType.name;
        attributeNormalizedMap[threeAttributeName] = accessorDef.normalized === true;
      }
    }
    return parser.getDependency("bufferView", bufferViewIndex).then(function(bufferView) {
      return new Promise(function(resolve, reject) {
        dracoLoader.decodeDracoFile(bufferView, function(geometry) {
          for (const attributeName in geometry.attributes) {
            const attribute = geometry.attributes[attributeName];
            const normalized = attributeNormalizedMap[attributeName];
            if (normalized !== void 0) attribute.normalized = normalized;
          }
          resolve(geometry);
        }, threeAttributeMap, attributeTypeMap, LinearSRGBColorSpace, reject);
      });
    });
  }
};
var GLTFTextureTransformExtension = class {
  constructor() {
    this.name = EXTENSIONS.KHR_TEXTURE_TRANSFORM;
  }
  extendTexture(texture, transform) {
    if ((transform.texCoord === void 0 || transform.texCoord === texture.channel) && transform.offset === void 0 && transform.rotation === void 0 && transform.scale === void 0) {
      return texture;
    }
    texture = texture.clone();
    if (transform.texCoord !== void 0) {
      texture.channel = transform.texCoord;
    }
    if (transform.offset !== void 0) {
      texture.offset.fromArray(transform.offset);
    }
    if (transform.rotation !== void 0) {
      texture.rotation = transform.rotation;
    }
    if (transform.scale !== void 0) {
      texture.repeat.fromArray(transform.scale);
    }
    texture.needsUpdate = true;
    return texture;
  }
};
var GLTFMeshQuantizationExtension = class {
  constructor() {
    this.name = EXTENSIONS.KHR_MESH_QUANTIZATION;
  }
};
var GLTFCubicSplineInterpolant = class extends Interpolant {
  constructor(parameterPositions, sampleValues, sampleSize, resultBuffer) {
    super(parameterPositions, sampleValues, sampleSize, resultBuffer);
  }
  copySampleValue_(index) {
    const result = this.resultBuffer, values = this.sampleValues, valueSize = this.valueSize, offset = index * valueSize * 3 + valueSize;
    for (let i3 = 0; i3 !== valueSize; i3++) {
      result[i3] = values[offset + i3];
    }
    return result;
  }
  interpolate_(i1, t0, t2, t1) {
    const result = this.resultBuffer;
    const values = this.sampleValues;
    const stride = this.valueSize;
    const stride2 = stride * 2;
    const stride3 = stride * 3;
    const td = t1 - t0;
    const p3 = (t2 - t0) / td;
    const pp = p3 * p3;
    const ppp = pp * p3;
    const offset1 = i1 * stride3;
    const offset0 = offset1 - stride3;
    const s22 = -2 * ppp + 3 * pp;
    const s32 = ppp - pp;
    const s0 = 1 - s22;
    const s1 = s32 - pp + p3;
    for (let i3 = 0; i3 !== stride; i3++) {
      const p0 = values[offset0 + i3 + stride];
      const m0 = values[offset0 + i3 + stride2] * td;
      const p1 = values[offset1 + i3 + stride];
      const m1 = values[offset1 + i3] * td;
      result[i3] = s0 * p0 + s1 * m0 + s22 * p1 + s32 * m1;
    }
    return result;
  }
};
var _q = new Quaternion();
var GLTFCubicSplineQuaternionInterpolant = class extends GLTFCubicSplineInterpolant {
  interpolate_(i1, t0, t2, t1) {
    const result = super.interpolate_(i1, t0, t2, t1);
    _q.fromArray(result).normalize().toArray(result);
    return result;
  }
};
var WEBGL_CONSTANTS = {
  FLOAT: 5126,
  //FLOAT_MAT2: 35674,
  FLOAT_MAT3: 35675,
  FLOAT_MAT4: 35676,
  FLOAT_VEC2: 35664,
  FLOAT_VEC3: 35665,
  FLOAT_VEC4: 35666,
  LINEAR: 9729,
  REPEAT: 10497,
  SAMPLER_2D: 35678,
  POINTS: 0,
  LINES: 1,
  LINE_LOOP: 2,
  LINE_STRIP: 3,
  TRIANGLES: 4,
  TRIANGLE_STRIP: 5,
  TRIANGLE_FAN: 6,
  UNSIGNED_BYTE: 5121,
  UNSIGNED_SHORT: 5123
};
var WEBGL_COMPONENT_TYPES = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array
};
var WEBGL_FILTERS = {
  9728: NearestFilter,
  9729: LinearFilter,
  9984: NearestMipmapNearestFilter,
  9985: LinearMipmapNearestFilter,
  9986: NearestMipmapLinearFilter,
  9987: LinearMipmapLinearFilter
};
var WEBGL_WRAPPINGS = {
  33071: ClampToEdgeWrapping,
  33648: MirroredRepeatWrapping,
  10497: RepeatWrapping
};
var WEBGL_TYPE_SIZES = {
  "SCALAR": 1,
  "VEC2": 2,
  "VEC3": 3,
  "VEC4": 4,
  "MAT2": 4,
  "MAT3": 9,
  "MAT4": 16
};
var ATTRIBUTES = {
  POSITION: "position",
  NORMAL: "normal",
  TANGENT: "tangent",
  TEXCOORD_0: "uv",
  TEXCOORD_1: "uv1",
  TEXCOORD_2: "uv2",
  TEXCOORD_3: "uv3",
  COLOR_0: "color",
  WEIGHTS_0: "skinWeight",
  JOINTS_0: "skinIndex"
};
var PATH_PROPERTIES = {
  scale: "scale",
  translation: "position",
  rotation: "quaternion",
  weights: "morphTargetInfluences"
};
var INTERPOLATION = {
  CUBICSPLINE: void 0,
  // We use a custom interpolant (GLTFCubicSplineInterpolation) for CUBICSPLINE tracks. Each
  // keyframe track will be initialized with a default interpolation type, then modified.
  LINEAR: InterpolateLinear,
  STEP: InterpolateDiscrete
};
var ALPHA_MODES = {
  OPAQUE: "OPAQUE",
  MASK: "MASK",
  BLEND: "BLEND"
};
function createDefaultMaterial(cache) {
  if (cache["DefaultMaterial"] === void 0) {
    cache["DefaultMaterial"] = new MeshStandardMaterial({
      color: 16777215,
      emissive: 0,
      metalness: 1,
      roughness: 1,
      transparent: false,
      depthTest: true,
      side: FrontSide
    });
  }
  return cache["DefaultMaterial"];
}
function addUnknownExtensionsToUserData(knownExtensions, object, objectDef) {
  for (const name in objectDef.extensions) {
    if (knownExtensions[name] === void 0) {
      object.userData.gltfExtensions = object.userData.gltfExtensions || {};
      object.userData.gltfExtensions[name] = objectDef.extensions[name];
    }
  }
}
function assignExtrasToUserData(object, gltfDef) {
  if (gltfDef.extras !== void 0) {
    if (typeof gltfDef.extras === "object") {
      Object.assign(object.userData, gltfDef.extras);
    } else {
      console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, " + gltfDef.extras);
    }
  }
}
function addMorphTargets(geometry, targets, parser) {
  let hasMorphPosition = false;
  let hasMorphNormal = false;
  let hasMorphColor = false;
  for (let i3 = 0, il = targets.length; i3 < il; i3++) {
    const target = targets[i3];
    if (target.POSITION !== void 0) hasMorphPosition = true;
    if (target.NORMAL !== void 0) hasMorphNormal = true;
    if (target.COLOR_0 !== void 0) hasMorphColor = true;
    if (hasMorphPosition && hasMorphNormal && hasMorphColor) break;
  }
  if (!hasMorphPosition && !hasMorphNormal && !hasMorphColor) return Promise.resolve(geometry);
  const pendingPositionAccessors = [];
  const pendingNormalAccessors = [];
  const pendingColorAccessors = [];
  for (let i3 = 0, il = targets.length; i3 < il; i3++) {
    const target = targets[i3];
    if (hasMorphPosition) {
      const pendingAccessor = target.POSITION !== void 0 ? parser.getDependency("accessor", target.POSITION) : geometry.attributes.position;
      pendingPositionAccessors.push(pendingAccessor);
    }
    if (hasMorphNormal) {
      const pendingAccessor = target.NORMAL !== void 0 ? parser.getDependency("accessor", target.NORMAL) : geometry.attributes.normal;
      pendingNormalAccessors.push(pendingAccessor);
    }
    if (hasMorphColor) {
      const pendingAccessor = target.COLOR_0 !== void 0 ? parser.getDependency("accessor", target.COLOR_0) : geometry.attributes.color;
      pendingColorAccessors.push(pendingAccessor);
    }
  }
  return Promise.all([
    Promise.all(pendingPositionAccessors),
    Promise.all(pendingNormalAccessors),
    Promise.all(pendingColorAccessors)
  ]).then(function(accessors) {
    const morphPositions = accessors[0];
    const morphNormals = accessors[1];
    const morphColors = accessors[2];
    if (hasMorphPosition) geometry.morphAttributes.position = morphPositions;
    if (hasMorphNormal) geometry.morphAttributes.normal = morphNormals;
    if (hasMorphColor) geometry.morphAttributes.color = morphColors;
    geometry.morphTargetsRelative = true;
    return geometry;
  });
}
function updateMorphTargets(mesh, meshDef) {
  mesh.updateMorphTargets();
  if (meshDef.weights !== void 0) {
    for (let i3 = 0, il = meshDef.weights.length; i3 < il; i3++) {
      mesh.morphTargetInfluences[i3] = meshDef.weights[i3];
    }
  }
  if (meshDef.extras && Array.isArray(meshDef.extras.targetNames)) {
    const targetNames = meshDef.extras.targetNames;
    if (mesh.morphTargetInfluences.length === targetNames.length) {
      mesh.morphTargetDictionary = {};
      for (let i3 = 0, il = targetNames.length; i3 < il; i3++) {
        mesh.morphTargetDictionary[targetNames[i3]] = i3;
      }
    } else {
      console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.");
    }
  }
}
function createPrimitiveKey(primitiveDef) {
  let geometryKey;
  const dracoExtension = primitiveDef.extensions && primitiveDef.extensions[EXTENSIONS.KHR_DRACO_MESH_COMPRESSION];
  if (dracoExtension) {
    geometryKey = "draco:" + dracoExtension.bufferView + ":" + dracoExtension.indices + ":" + createAttributesKey(dracoExtension.attributes);
  } else {
    geometryKey = primitiveDef.indices + ":" + createAttributesKey(primitiveDef.attributes) + ":" + primitiveDef.mode;
  }
  if (primitiveDef.targets !== void 0) {
    for (let i3 = 0, il = primitiveDef.targets.length; i3 < il; i3++) {
      geometryKey += ":" + createAttributesKey(primitiveDef.targets[i3]);
    }
  }
  return geometryKey;
}
function createAttributesKey(attributes) {
  let attributesKey = "";
  const keys = Object.keys(attributes).sort();
  for (let i3 = 0, il = keys.length; i3 < il; i3++) {
    attributesKey += keys[i3] + ":" + attributes[keys[i3]] + ";";
  }
  return attributesKey;
}
function getNormalizedComponentScale(constructor) {
  switch (constructor) {
    case Int8Array:
      return 1 / 127;
    case Uint8Array:
      return 1 / 255;
    case Int16Array:
      return 1 / 32767;
    case Uint16Array:
      return 1 / 65535;
    default:
      throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.");
  }
}
function getImageURIMimeType(uri) {
  if (uri.search(/\.jpe?g($|\?)/i) > 0 || uri.search(/^data\:image\/jpeg/) === 0) return "image/jpeg";
  if (uri.search(/\.webp($|\?)/i) > 0 || uri.search(/^data\:image\/webp/) === 0) return "image/webp";
  if (uri.search(/\.ktx2($|\?)/i) > 0 || uri.search(/^data\:image\/ktx2/) === 0) return "image/ktx2";
  return "image/png";
}
var _identityMatrix = new Matrix4();
var GLTFParser = class {
  constructor(json = {}, options = {}) {
    this.json = json;
    this.extensions = {};
    this.plugins = {};
    this.options = options;
    this.cache = new GLTFRegistry();
    this.associations = /* @__PURE__ */ new Map();
    this.primitiveCache = {};
    this.nodeCache = {};
    this.meshCache = { refs: {}, uses: {} };
    this.cameraCache = { refs: {}, uses: {} };
    this.lightCache = { refs: {}, uses: {} };
    this.sourceCache = {};
    this.textureCache = {};
    this.nodeNamesUsed = {};
    let isSafari = false;
    let safariVersion = -1;
    let isFirefox = false;
    let firefoxVersion = -1;
    if (typeof navigator !== "undefined") {
      const userAgent = navigator.userAgent;
      isSafari = /^((?!chrome|android).)*safari/i.test(userAgent) === true;
      const safariMatch = userAgent.match(/Version\/(\d+)/);
      safariVersion = isSafari && safariMatch ? parseInt(safariMatch[1], 10) : -1;
      isFirefox = userAgent.indexOf("Firefox") > -1;
      firefoxVersion = isFirefox ? userAgent.match(/Firefox\/([0-9]+)\./)[1] : -1;
    }
    if (typeof createImageBitmap === "undefined" || isSafari && safariVersion < 17 || isFirefox && firefoxVersion < 98) {
      this.textureLoader = new TextureLoader(this.options.manager);
    } else {
      this.textureLoader = new ImageBitmapLoader(this.options.manager);
    }
    this.textureLoader.setCrossOrigin(this.options.crossOrigin);
    this.textureLoader.setRequestHeader(this.options.requestHeader);
    this.fileLoader = new FileLoader(this.options.manager);
    this.fileLoader.setResponseType("arraybuffer");
    if (this.options.crossOrigin === "use-credentials") {
      this.fileLoader.setWithCredentials(true);
    }
  }
  setExtensions(extensions) {
    this.extensions = extensions;
  }
  setPlugins(plugins) {
    this.plugins = plugins;
  }
  parse(onLoad, onError) {
    const parser = this;
    const json = this.json;
    const extensions = this.extensions;
    this.cache.removeAll();
    this.nodeCache = {};
    this._invokeAll(function(ext) {
      return ext._markDefs && ext._markDefs();
    });
    Promise.all(this._invokeAll(function(ext) {
      return ext.beforeRoot && ext.beforeRoot();
    })).then(function() {
      return Promise.all([
        parser.getDependencies("scene"),
        parser.getDependencies("animation"),
        parser.getDependencies("camera")
      ]);
    }).then(function(dependencies) {
      const result = {
        scene: dependencies[0][json.scene || 0],
        scenes: dependencies[0],
        animations: dependencies[1],
        cameras: dependencies[2],
        asset: json.asset,
        parser,
        userData: {}
      };
      addUnknownExtensionsToUserData(extensions, result, json);
      assignExtrasToUserData(result, json);
      return Promise.all(parser._invokeAll(function(ext) {
        return ext.afterRoot && ext.afterRoot(result);
      })).then(function() {
        for (const scene of result.scenes) {
          scene.updateMatrixWorld();
        }
        onLoad(result);
      });
    }).catch(onError);
  }
  /**
   * Marks the special nodes/meshes in json for efficient parse.
   */
  _markDefs() {
    const nodeDefs = this.json.nodes || [];
    const skinDefs = this.json.skins || [];
    const meshDefs = this.json.meshes || [];
    for (let skinIndex = 0, skinLength = skinDefs.length; skinIndex < skinLength; skinIndex++) {
      const joints = skinDefs[skinIndex].joints;
      for (let i3 = 0, il = joints.length; i3 < il; i3++) {
        nodeDefs[joints[i3]].isBone = true;
      }
    }
    for (let nodeIndex = 0, nodeLength = nodeDefs.length; nodeIndex < nodeLength; nodeIndex++) {
      const nodeDef = nodeDefs[nodeIndex];
      if (nodeDef.mesh !== void 0) {
        this._addNodeRef(this.meshCache, nodeDef.mesh);
        if (nodeDef.skin !== void 0) {
          meshDefs[nodeDef.mesh].isSkinnedMesh = true;
        }
      }
      if (nodeDef.camera !== void 0) {
        this._addNodeRef(this.cameraCache, nodeDef.camera);
      }
    }
  }
  /**
   * Counts references to shared node / Object3D resources. These resources
   * can be reused, or "instantiated", at multiple nodes in the scene
   * hierarchy. Mesh, Camera, and Light instances are instantiated and must
   * be marked. Non-scenegraph resources (like Materials, Geometries, and
   * Textures) can be reused directly and are not marked here.
   *
   * Example: CesiumMilkTruck sample model reuses "Wheel" meshes.
   */
  _addNodeRef(cache, index) {
    if (index === void 0) return;
    if (cache.refs[index] === void 0) {
      cache.refs[index] = cache.uses[index] = 0;
    }
    cache.refs[index]++;
  }
  /** Returns a reference to a shared resource, cloning it if necessary. */
  _getNodeRef(cache, index, object) {
    if (cache.refs[index] <= 1) return object;
    const ref = object.clone();
    const updateMappings = (original, clone) => {
      const mappings = this.associations.get(original);
      if (mappings != null) {
        this.associations.set(clone, mappings);
      }
      for (const [i3, child] of original.children.entries()) {
        updateMappings(child, clone.children[i3]);
      }
    };
    updateMappings(object, ref);
    ref.name += "_instance_" + cache.uses[index]++;
    return ref;
  }
  _invokeOne(func) {
    const extensions = Object.values(this.plugins);
    extensions.push(this);
    for (let i3 = 0; i3 < extensions.length; i3++) {
      const result = func(extensions[i3]);
      if (result) return result;
    }
    return null;
  }
  _invokeAll(func) {
    const extensions = Object.values(this.plugins);
    extensions.unshift(this);
    const pending = [];
    for (let i3 = 0; i3 < extensions.length; i3++) {
      const result = func(extensions[i3]);
      if (result) pending.push(result);
    }
    return pending;
  }
  /**
   * Requests the specified dependency asynchronously, with caching.
   * @param {string} type
   * @param {number} index
   * @return {Promise<Object3D|Material|THREE.Texture|AnimationClip|ArrayBuffer|Object>}
   */
  getDependency(type, index) {
    const cacheKey = type + ":" + index;
    let dependency = this.cache.get(cacheKey);
    if (!dependency) {
      switch (type) {
        case "scene":
          dependency = this.loadScene(index);
          break;
        case "node":
          dependency = this._invokeOne(function(ext) {
            return ext.loadNode && ext.loadNode(index);
          });
          break;
        case "mesh":
          dependency = this._invokeOne(function(ext) {
            return ext.loadMesh && ext.loadMesh(index);
          });
          break;
        case "accessor":
          dependency = this.loadAccessor(index);
          break;
        case "bufferView":
          dependency = this._invokeOne(function(ext) {
            return ext.loadBufferView && ext.loadBufferView(index);
          });
          break;
        case "buffer":
          dependency = this.loadBuffer(index);
          break;
        case "material":
          dependency = this._invokeOne(function(ext) {
            return ext.loadMaterial && ext.loadMaterial(index);
          });
          break;
        case "texture":
          dependency = this._invokeOne(function(ext) {
            return ext.loadTexture && ext.loadTexture(index);
          });
          break;
        case "skin":
          dependency = this.loadSkin(index);
          break;
        case "animation":
          dependency = this._invokeOne(function(ext) {
            return ext.loadAnimation && ext.loadAnimation(index);
          });
          break;
        case "camera":
          dependency = this.loadCamera(index);
          break;
        default:
          dependency = this._invokeOne(function(ext) {
            return ext != this && ext.getDependency && ext.getDependency(type, index);
          });
          if (!dependency) {
            throw new Error("Unknown type: " + type);
          }
          break;
      }
      this.cache.add(cacheKey, dependency);
    }
    return dependency;
  }
  /**
   * Requests all dependencies of the specified type asynchronously, with caching.
   * @param {string} type
   * @return {Promise<Array<Object>>}
   */
  getDependencies(type) {
    let dependencies = this.cache.get(type);
    if (!dependencies) {
      const parser = this;
      const defs = this.json[type + (type === "mesh" ? "es" : "s")] || [];
      dependencies = Promise.all(defs.map(function(def, index) {
        return parser.getDependency(type, index);
      }));
      this.cache.add(type, dependencies);
    }
    return dependencies;
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#buffers-and-buffer-views
   * @param {number} bufferIndex
   * @return {Promise<ArrayBuffer>}
   */
  loadBuffer(bufferIndex) {
    const bufferDef = this.json.buffers[bufferIndex];
    const loader = this.fileLoader;
    if (bufferDef.type && bufferDef.type !== "arraybuffer") {
      throw new Error("THREE.GLTFLoader: " + bufferDef.type + " buffer type is not supported.");
    }
    if (bufferDef.uri === void 0 && bufferIndex === 0) {
      return Promise.resolve(this.extensions[EXTENSIONS.KHR_BINARY_GLTF].body);
    }
    const options = this.options;
    return new Promise(function(resolve, reject) {
      loader.load(LoaderUtils.resolveURL(bufferDef.uri, options.path), resolve, void 0, function() {
        reject(new Error('THREE.GLTFLoader: Failed to load buffer "' + bufferDef.uri + '".'));
      });
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#buffers-and-buffer-views
   * @param {number} bufferViewIndex
   * @return {Promise<ArrayBuffer>}
   */
  loadBufferView(bufferViewIndex) {
    const bufferViewDef = this.json.bufferViews[bufferViewIndex];
    return this.getDependency("buffer", bufferViewDef.buffer).then(function(buffer) {
      const byteLength = bufferViewDef.byteLength || 0;
      const byteOffset = bufferViewDef.byteOffset || 0;
      return buffer.slice(byteOffset, byteOffset + byteLength);
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#accessors
   * @param {number} accessorIndex
   * @return {Promise<BufferAttribute|InterleavedBufferAttribute>}
   */
  loadAccessor(accessorIndex) {
    const parser = this;
    const json = this.json;
    const accessorDef = this.json.accessors[accessorIndex];
    if (accessorDef.bufferView === void 0 && accessorDef.sparse === void 0) {
      const itemSize = WEBGL_TYPE_SIZES[accessorDef.type];
      const TypedArray = WEBGL_COMPONENT_TYPES[accessorDef.componentType];
      const normalized = accessorDef.normalized === true;
      const array = new TypedArray(accessorDef.count * itemSize);
      return Promise.resolve(new BufferAttribute2(array, itemSize, normalized));
    }
    const pendingBufferViews = [];
    if (accessorDef.bufferView !== void 0) {
      pendingBufferViews.push(this.getDependency("bufferView", accessorDef.bufferView));
    } else {
      pendingBufferViews.push(null);
    }
    if (accessorDef.sparse !== void 0) {
      pendingBufferViews.push(this.getDependency("bufferView", accessorDef.sparse.indices.bufferView));
      pendingBufferViews.push(this.getDependency("bufferView", accessorDef.sparse.values.bufferView));
    }
    return Promise.all(pendingBufferViews).then(function(bufferViews) {
      const bufferView = bufferViews[0];
      const itemSize = WEBGL_TYPE_SIZES[accessorDef.type];
      const TypedArray = WEBGL_COMPONENT_TYPES[accessorDef.componentType];
      const elementBytes = TypedArray.BYTES_PER_ELEMENT;
      const itemBytes = elementBytes * itemSize;
      const byteOffset = accessorDef.byteOffset || 0;
      const byteStride = accessorDef.bufferView !== void 0 ? json.bufferViews[accessorDef.bufferView].byteStride : void 0;
      const normalized = accessorDef.normalized === true;
      let array, bufferAttribute;
      if (byteStride && byteStride !== itemBytes) {
        const ibSlice = Math.floor(byteOffset / byteStride);
        const ibCacheKey = "InterleavedBuffer:" + accessorDef.bufferView + ":" + accessorDef.componentType + ":" + ibSlice + ":" + accessorDef.count;
        let ib = parser.cache.get(ibCacheKey);
        if (!ib) {
          array = new TypedArray(bufferView, ibSlice * byteStride, accessorDef.count * byteStride / elementBytes);
          ib = new InterleavedBuffer2(array, byteStride / elementBytes);
          parser.cache.add(ibCacheKey, ib);
        }
        bufferAttribute = new InterleavedBufferAttribute2(ib, itemSize, byteOffset % byteStride / elementBytes, normalized);
      } else {
        if (bufferView === null) {
          array = new TypedArray(accessorDef.count * itemSize);
        } else {
          array = new TypedArray(bufferView, byteOffset, accessorDef.count * itemSize);
        }
        bufferAttribute = new BufferAttribute2(array, itemSize, normalized);
      }
      if (accessorDef.sparse !== void 0) {
        const itemSizeIndices = WEBGL_TYPE_SIZES.SCALAR;
        const TypedArrayIndices = WEBGL_COMPONENT_TYPES[accessorDef.sparse.indices.componentType];
        const byteOffsetIndices = accessorDef.sparse.indices.byteOffset || 0;
        const byteOffsetValues = accessorDef.sparse.values.byteOffset || 0;
        const sparseIndices = new TypedArrayIndices(bufferViews[1], byteOffsetIndices, accessorDef.sparse.count * itemSizeIndices);
        const sparseValues = new TypedArray(bufferViews[2], byteOffsetValues, accessorDef.sparse.count * itemSize);
        if (bufferView !== null) {
          bufferAttribute = new BufferAttribute2(bufferAttribute.array.slice(), bufferAttribute.itemSize, bufferAttribute.normalized);
        }
        bufferAttribute.normalized = false;
        for (let i3 = 0, il = sparseIndices.length; i3 < il; i3++) {
          const index = sparseIndices[i3];
          bufferAttribute.setX(index, sparseValues[i3 * itemSize]);
          if (itemSize >= 2) bufferAttribute.setY(index, sparseValues[i3 * itemSize + 1]);
          if (itemSize >= 3) bufferAttribute.setZ(index, sparseValues[i3 * itemSize + 2]);
          if (itemSize >= 4) bufferAttribute.setW(index, sparseValues[i3 * itemSize + 3]);
          if (itemSize >= 5) throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.");
        }
        bufferAttribute.normalized = normalized;
      }
      return bufferAttribute;
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#textures
   * @param {number} textureIndex
   * @return {Promise<THREE.Texture|null>}
   */
  loadTexture(textureIndex) {
    const json = this.json;
    const options = this.options;
    const textureDef = json.textures[textureIndex];
    const sourceIndex = textureDef.source;
    const sourceDef = json.images[sourceIndex];
    let loader = this.textureLoader;
    if (sourceDef.uri) {
      const handler = options.manager.getHandler(sourceDef.uri);
      if (handler !== null) loader = handler;
    }
    return this.loadTextureImage(textureIndex, sourceIndex, loader);
  }
  loadTextureImage(textureIndex, sourceIndex, loader) {
    const parser = this;
    const json = this.json;
    const textureDef = json.textures[textureIndex];
    const sourceDef = json.images[sourceIndex];
    const cacheKey = (sourceDef.uri || sourceDef.bufferView) + ":" + textureDef.sampler;
    if (this.textureCache[cacheKey]) {
      return this.textureCache[cacheKey];
    }
    const promise = this.loadImageSource(sourceIndex, loader).then(function(texture) {
      texture.flipY = false;
      texture.name = textureDef.name || sourceDef.name || "";
      if (texture.name === "" && typeof sourceDef.uri === "string" && sourceDef.uri.startsWith("data:image/") === false) {
        texture.name = sourceDef.uri;
      }
      const samplers = json.samplers || {};
      const sampler = samplers[textureDef.sampler] || {};
      texture.magFilter = WEBGL_FILTERS[sampler.magFilter] || LinearFilter;
      texture.minFilter = WEBGL_FILTERS[sampler.minFilter] || LinearMipmapLinearFilter;
      texture.wrapS = WEBGL_WRAPPINGS[sampler.wrapS] || RepeatWrapping;
      texture.wrapT = WEBGL_WRAPPINGS[sampler.wrapT] || RepeatWrapping;
      texture.generateMipmaps = !texture.isCompressedTexture && texture.minFilter !== NearestFilter && texture.minFilter !== LinearFilter;
      parser.associations.set(texture, { textures: textureIndex });
      return texture;
    }).catch(function() {
      return null;
    });
    this.textureCache[cacheKey] = promise;
    return promise;
  }
  loadImageSource(sourceIndex, loader) {
    const parser = this;
    const json = this.json;
    const options = this.options;
    if (this.sourceCache[sourceIndex] !== void 0) {
      return this.sourceCache[sourceIndex].then((texture) => texture.clone());
    }
    const sourceDef = json.images[sourceIndex];
    const URL2 = self.URL || self.webkitURL;
    let sourceURI = sourceDef.uri || "";
    let isObjectURL = false;
    if (sourceDef.bufferView !== void 0) {
      sourceURI = parser.getDependency("bufferView", sourceDef.bufferView).then(function(bufferView) {
        isObjectURL = true;
        const blob = new Blob([bufferView], { type: sourceDef.mimeType });
        sourceURI = URL2.createObjectURL(blob);
        return sourceURI;
      });
    } else if (sourceDef.uri === void 0) {
      throw new Error("THREE.GLTFLoader: Image " + sourceIndex + " is missing URI and bufferView");
    }
    const promise = Promise.resolve(sourceURI).then(function(sourceURI2) {
      return new Promise(function(resolve, reject) {
        let onLoad = resolve;
        if (loader.isImageBitmapLoader === true) {
          onLoad = function(imageBitmap) {
            const texture = new Texture(imageBitmap);
            texture.needsUpdate = true;
            resolve(texture);
          };
        }
        loader.load(LoaderUtils.resolveURL(sourceURI2, options.path), onLoad, void 0, reject);
      });
    }).then(function(texture) {
      if (isObjectURL === true) {
        URL2.revokeObjectURL(sourceURI);
      }
      assignExtrasToUserData(texture, sourceDef);
      texture.userData.mimeType = sourceDef.mimeType || getImageURIMimeType(sourceDef.uri);
      return texture;
    }).catch(function(error) {
      console.error("THREE.GLTFLoader: Couldn't load texture", sourceURI);
      throw error;
    });
    this.sourceCache[sourceIndex] = promise;
    return promise;
  }
  /**
   * Asynchronously assigns a texture to the given material parameters.
   * @param {Object} materialParams
   * @param {string} mapName
   * @param {Object} mapDef
   * @return {Promise<Texture>}
   */
  assignTexture(materialParams, mapName, mapDef, colorSpace) {
    const parser = this;
    return this.getDependency("texture", mapDef.index).then(function(texture) {
      if (!texture) return null;
      if (mapDef.texCoord !== void 0 && mapDef.texCoord > 0) {
        texture = texture.clone();
        texture.channel = mapDef.texCoord;
      }
      if (parser.extensions[EXTENSIONS.KHR_TEXTURE_TRANSFORM]) {
        const transform = mapDef.extensions !== void 0 ? mapDef.extensions[EXTENSIONS.KHR_TEXTURE_TRANSFORM] : void 0;
        if (transform) {
          const gltfReference = parser.associations.get(texture);
          texture = parser.extensions[EXTENSIONS.KHR_TEXTURE_TRANSFORM].extendTexture(texture, transform);
          parser.associations.set(texture, gltfReference);
        }
      }
      if (colorSpace !== void 0) {
        texture.colorSpace = colorSpace;
      }
      materialParams[mapName] = texture;
      return texture;
    });
  }
  /**
   * Assigns final material to a Mesh, Line, or Points instance. The instance
   * already has a material (generated from the glTF material options alone)
   * but reuse of the same glTF material may require multiple threejs materials
   * to accommodate different primitive types, defines, etc. New materials will
   * be created if necessary, and reused from a cache.
   * @param  {Object3D} mesh Mesh, Line, or Points instance.
   */
  assignFinalMaterial(mesh) {
    const geometry = mesh.geometry;
    let material = mesh.material;
    const useDerivativeTangents = geometry.attributes.tangent === void 0;
    const useVertexColors = geometry.attributes.color !== void 0;
    const useFlatShading = geometry.attributes.normal === void 0;
    if (mesh.isPoints) {
      const cacheKey = "PointsMaterial:" + material.uuid;
      let pointsMaterial = this.cache.get(cacheKey);
      if (!pointsMaterial) {
        pointsMaterial = new PointsMaterial();
        Material.prototype.copy.call(pointsMaterial, material);
        pointsMaterial.color.copy(material.color);
        pointsMaterial.map = material.map;
        pointsMaterial.sizeAttenuation = false;
        this.cache.add(cacheKey, pointsMaterial);
      }
      material = pointsMaterial;
    } else if (mesh.isLine) {
      const cacheKey = "LineBasicMaterial:" + material.uuid;
      let lineMaterial = this.cache.get(cacheKey);
      if (!lineMaterial) {
        lineMaterial = new LineBasicMaterial();
        Material.prototype.copy.call(lineMaterial, material);
        lineMaterial.color.copy(material.color);
        lineMaterial.map = material.map;
        this.cache.add(cacheKey, lineMaterial);
      }
      material = lineMaterial;
    }
    if (useDerivativeTangents || useVertexColors || useFlatShading) {
      let cacheKey = "ClonedMaterial:" + material.uuid + ":";
      if (useDerivativeTangents) cacheKey += "derivative-tangents:";
      if (useVertexColors) cacheKey += "vertex-colors:";
      if (useFlatShading) cacheKey += "flat-shading:";
      let cachedMaterial = this.cache.get(cacheKey);
      if (!cachedMaterial) {
        cachedMaterial = material.clone();
        if (useVertexColors) cachedMaterial.vertexColors = true;
        if (useFlatShading) cachedMaterial.flatShading = true;
        if (useDerivativeTangents) {
          if (cachedMaterial.normalScale) cachedMaterial.normalScale.y *= -1;
          if (cachedMaterial.clearcoatNormalScale) cachedMaterial.clearcoatNormalScale.y *= -1;
        }
        this.cache.add(cacheKey, cachedMaterial);
        this.associations.set(cachedMaterial, this.associations.get(material));
      }
      material = cachedMaterial;
    }
    mesh.material = material;
  }
  getMaterialType() {
    return MeshStandardMaterial;
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#materials
   * @param {number} materialIndex
   * @return {Promise<Material>}
   */
  loadMaterial(materialIndex) {
    const parser = this;
    const json = this.json;
    const extensions = this.extensions;
    const materialDef = json.materials[materialIndex];
    let materialType;
    const materialParams = {};
    const materialExtensions = materialDef.extensions || {};
    const pending = [];
    if (materialExtensions[EXTENSIONS.KHR_MATERIALS_UNLIT]) {
      const kmuExtension = extensions[EXTENSIONS.KHR_MATERIALS_UNLIT];
      materialType = kmuExtension.getMaterialType();
      pending.push(kmuExtension.extendParams(materialParams, materialDef, parser));
    } else {
      const metallicRoughness = materialDef.pbrMetallicRoughness || {};
      materialParams.color = new Color(1, 1, 1);
      materialParams.opacity = 1;
      if (Array.isArray(metallicRoughness.baseColorFactor)) {
        const array = metallicRoughness.baseColorFactor;
        materialParams.color.setRGB(array[0], array[1], array[2], LinearSRGBColorSpace);
        materialParams.opacity = array[3];
      }
      if (metallicRoughness.baseColorTexture !== void 0) {
        pending.push(parser.assignTexture(materialParams, "map", metallicRoughness.baseColorTexture, SRGBColorSpace));
      }
      materialParams.metalness = metallicRoughness.metallicFactor !== void 0 ? metallicRoughness.metallicFactor : 1;
      materialParams.roughness = metallicRoughness.roughnessFactor !== void 0 ? metallicRoughness.roughnessFactor : 1;
      if (metallicRoughness.metallicRoughnessTexture !== void 0) {
        pending.push(parser.assignTexture(materialParams, "metalnessMap", metallicRoughness.metallicRoughnessTexture));
        pending.push(parser.assignTexture(materialParams, "roughnessMap", metallicRoughness.metallicRoughnessTexture));
      }
      materialType = this._invokeOne(function(ext) {
        return ext.getMaterialType && ext.getMaterialType(materialIndex);
      });
      pending.push(Promise.all(this._invokeAll(function(ext) {
        return ext.extendMaterialParams && ext.extendMaterialParams(materialIndex, materialParams);
      })));
    }
    if (materialDef.doubleSided === true) {
      materialParams.side = DoubleSide;
    }
    const alphaMode = materialDef.alphaMode || ALPHA_MODES.OPAQUE;
    if (alphaMode === ALPHA_MODES.BLEND) {
      materialParams.transparent = true;
      materialParams.depthWrite = false;
    } else {
      materialParams.transparent = false;
      if (alphaMode === ALPHA_MODES.MASK) {
        materialParams.alphaTest = materialDef.alphaCutoff !== void 0 ? materialDef.alphaCutoff : 0.5;
      }
    }
    if (materialDef.normalTexture !== void 0 && materialType !== MeshBasicMaterial) {
      pending.push(parser.assignTexture(materialParams, "normalMap", materialDef.normalTexture));
      materialParams.normalScale = new Vector2(1, 1);
      if (materialDef.normalTexture.scale !== void 0) {
        const scale = materialDef.normalTexture.scale;
        materialParams.normalScale.set(scale, scale);
      }
    }
    if (materialDef.occlusionTexture !== void 0 && materialType !== MeshBasicMaterial) {
      pending.push(parser.assignTexture(materialParams, "aoMap", materialDef.occlusionTexture));
      if (materialDef.occlusionTexture.strength !== void 0) {
        materialParams.aoMapIntensity = materialDef.occlusionTexture.strength;
      }
    }
    if (materialDef.emissiveFactor !== void 0 && materialType !== MeshBasicMaterial) {
      const emissiveFactor = materialDef.emissiveFactor;
      materialParams.emissive = new Color().setRGB(emissiveFactor[0], emissiveFactor[1], emissiveFactor[2], LinearSRGBColorSpace);
    }
    if (materialDef.emissiveTexture !== void 0 && materialType !== MeshBasicMaterial) {
      pending.push(parser.assignTexture(materialParams, "emissiveMap", materialDef.emissiveTexture, SRGBColorSpace));
    }
    return Promise.all(pending).then(function() {
      const material = new materialType(materialParams);
      if (materialDef.name) material.name = materialDef.name;
      assignExtrasToUserData(material, materialDef);
      parser.associations.set(material, { materials: materialIndex });
      if (materialDef.extensions) addUnknownExtensionsToUserData(extensions, material, materialDef);
      return material;
    });
  }
  /** When Object3D instances are targeted by animation, they need unique names. */
  createUniqueName(originalName) {
    const sanitizedName = PropertyBinding.sanitizeNodeName(originalName || "");
    if (sanitizedName in this.nodeNamesUsed) {
      return sanitizedName + "_" + ++this.nodeNamesUsed[sanitizedName];
    } else {
      this.nodeNamesUsed[sanitizedName] = 0;
      return sanitizedName;
    }
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#geometry
   *
   * Creates BufferGeometries from primitives.
   *
   * @param {Array<GLTF.Primitive>} primitives
   * @return {Promise<Array<BufferGeometry>>}
   */
  loadGeometries(primitives) {
    const parser = this;
    const extensions = this.extensions;
    const cache = this.primitiveCache;
    function createDracoPrimitive(primitive) {
      return extensions[EXTENSIONS.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(primitive, parser).then(function(geometry) {
        return addPrimitiveAttributes(geometry, primitive, parser);
      });
    }
    const pending = [];
    for (let i3 = 0, il = primitives.length; i3 < il; i3++) {
      const primitive = primitives[i3];
      const cacheKey = createPrimitiveKey(primitive);
      const cached = cache[cacheKey];
      if (cached) {
        pending.push(cached.promise);
      } else {
        let geometryPromise;
        if (primitive.extensions && primitive.extensions[EXTENSIONS.KHR_DRACO_MESH_COMPRESSION]) {
          geometryPromise = createDracoPrimitive(primitive);
        } else {
          geometryPromise = addPrimitiveAttributes(new BufferGeometry2(), primitive, parser);
        }
        cache[cacheKey] = { primitive, promise: geometryPromise };
        pending.push(geometryPromise);
      }
    }
    return Promise.all(pending);
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/blob/master/specification/2.0/README.md#meshes
   * @param {number} meshIndex
   * @return {Promise<Group|Mesh|SkinnedMesh>}
   */
  loadMesh(meshIndex) {
    const parser = this;
    const json = this.json;
    const extensions = this.extensions;
    const meshDef = json.meshes[meshIndex];
    const primitives = meshDef.primitives;
    const pending = [];
    for (let i3 = 0, il = primitives.length; i3 < il; i3++) {
      const material = primitives[i3].material === void 0 ? createDefaultMaterial(this.cache) : this.getDependency("material", primitives[i3].material);
      pending.push(material);
    }
    pending.push(parser.loadGeometries(primitives));
    return Promise.all(pending).then(function(results) {
      const materials = results.slice(0, results.length - 1);
      const geometries = results[results.length - 1];
      const meshes = [];
      for (let i3 = 0, il = geometries.length; i3 < il; i3++) {
        const geometry = geometries[i3];
        const primitive = primitives[i3];
        let mesh;
        const material = materials[i3];
        if (primitive.mode === WEBGL_CONSTANTS.TRIANGLES || primitive.mode === WEBGL_CONSTANTS.TRIANGLE_STRIP || primitive.mode === WEBGL_CONSTANTS.TRIANGLE_FAN || primitive.mode === void 0) {
          mesh = meshDef.isSkinnedMesh === true ? new SkinnedMesh(geometry, material) : new Mesh(geometry, material);
          if (mesh.isSkinnedMesh === true) {
            mesh.normalizeSkinWeights();
          }
          if (primitive.mode === WEBGL_CONSTANTS.TRIANGLE_STRIP) {
            mesh.geometry = toTrianglesDrawMode(mesh.geometry, TriangleStripDrawMode2);
          } else if (primitive.mode === WEBGL_CONSTANTS.TRIANGLE_FAN) {
            mesh.geometry = toTrianglesDrawMode(mesh.geometry, TriangleFanDrawMode2);
          }
        } else if (primitive.mode === WEBGL_CONSTANTS.LINES) {
          mesh = new LineSegments(geometry, material);
        } else if (primitive.mode === WEBGL_CONSTANTS.LINE_STRIP) {
          mesh = new Line(geometry, material);
        } else if (primitive.mode === WEBGL_CONSTANTS.LINE_LOOP) {
          mesh = new LineLoop(geometry, material);
        } else if (primitive.mode === WEBGL_CONSTANTS.POINTS) {
          mesh = new Points(geometry, material);
        } else {
          throw new Error("THREE.GLTFLoader: Primitive mode unsupported: " + primitive.mode);
        }
        if (Object.keys(mesh.geometry.morphAttributes).length > 0) {
          updateMorphTargets(mesh, meshDef);
        }
        mesh.name = parser.createUniqueName(meshDef.name || "mesh_" + meshIndex);
        assignExtrasToUserData(mesh, meshDef);
        if (primitive.extensions) addUnknownExtensionsToUserData(extensions, mesh, primitive);
        parser.assignFinalMaterial(mesh);
        meshes.push(mesh);
      }
      for (let i3 = 0, il = meshes.length; i3 < il; i3++) {
        parser.associations.set(meshes[i3], {
          meshes: meshIndex,
          primitives: i3
        });
      }
      if (meshes.length === 1) {
        if (meshDef.extensions) addUnknownExtensionsToUserData(extensions, meshes[0], meshDef);
        return meshes[0];
      }
      const group = new Group();
      if (meshDef.extensions) addUnknownExtensionsToUserData(extensions, group, meshDef);
      parser.associations.set(group, { meshes: meshIndex });
      for (let i3 = 0, il = meshes.length; i3 < il; i3++) {
        group.add(meshes[i3]);
      }
      return group;
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#cameras
   * @param {number} cameraIndex
   * @return {Promise<THREE.Camera>}
   */
  loadCamera(cameraIndex) {
    let camera;
    const cameraDef = this.json.cameras[cameraIndex];
    const params = cameraDef[cameraDef.type];
    if (!params) {
      console.warn("THREE.GLTFLoader: Missing camera parameters.");
      return;
    }
    if (cameraDef.type === "perspective") {
      camera = new PerspectiveCamera(MathUtils.radToDeg(params.yfov), params.aspectRatio || 1, params.znear || 1, params.zfar || 2e6);
    } else if (cameraDef.type === "orthographic") {
      camera = new OrthographicCamera(-params.xmag, params.xmag, params.ymag, -params.ymag, params.znear, params.zfar);
    }
    if (cameraDef.name) camera.name = this.createUniqueName(cameraDef.name);
    assignExtrasToUserData(camera, cameraDef);
    return Promise.resolve(camera);
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#skins
   * @param {number} skinIndex
   * @return {Promise<Skeleton>}
   */
  loadSkin(skinIndex) {
    const skinDef = this.json.skins[skinIndex];
    const pending = [];
    for (let i3 = 0, il = skinDef.joints.length; i3 < il; i3++) {
      pending.push(this._loadNodeShallow(skinDef.joints[i3]));
    }
    if (skinDef.inverseBindMatrices !== void 0) {
      pending.push(this.getDependency("accessor", skinDef.inverseBindMatrices));
    } else {
      pending.push(null);
    }
    return Promise.all(pending).then(function(results) {
      const inverseBindMatrices = results.pop();
      const jointNodes = results;
      const bones = [];
      const boneInverses = [];
      for (let i3 = 0, il = jointNodes.length; i3 < il; i3++) {
        const jointNode = jointNodes[i3];
        if (jointNode) {
          bones.push(jointNode);
          const mat = new Matrix4();
          if (inverseBindMatrices !== null) {
            mat.fromArray(inverseBindMatrices.array, i3 * 16);
          }
          boneInverses.push(mat);
        } else {
          console.warn('THREE.GLTFLoader: Joint "%s" could not be found.', skinDef.joints[i3]);
        }
      }
      return new Skeleton(bones, boneInverses);
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#animations
   * @param {number} animationIndex
   * @return {Promise<AnimationClip>}
   */
  loadAnimation(animationIndex) {
    const json = this.json;
    const parser = this;
    const animationDef = json.animations[animationIndex];
    const animationName = animationDef.name ? animationDef.name : "animation_" + animationIndex;
    const pendingNodes = [];
    const pendingInputAccessors = [];
    const pendingOutputAccessors = [];
    const pendingSamplers = [];
    const pendingTargets = [];
    for (let i3 = 0, il = animationDef.channels.length; i3 < il; i3++) {
      const channel = animationDef.channels[i3];
      const sampler = animationDef.samplers[channel.sampler];
      const target = channel.target;
      const name = target.node;
      const input = animationDef.parameters !== void 0 ? animationDef.parameters[sampler.input] : sampler.input;
      const output = animationDef.parameters !== void 0 ? animationDef.parameters[sampler.output] : sampler.output;
      if (target.node === void 0) continue;
      pendingNodes.push(this.getDependency("node", name));
      pendingInputAccessors.push(this.getDependency("accessor", input));
      pendingOutputAccessors.push(this.getDependency("accessor", output));
      pendingSamplers.push(sampler);
      pendingTargets.push(target);
    }
    return Promise.all([
      Promise.all(pendingNodes),
      Promise.all(pendingInputAccessors),
      Promise.all(pendingOutputAccessors),
      Promise.all(pendingSamplers),
      Promise.all(pendingTargets)
    ]).then(function(dependencies) {
      const nodes = dependencies[0];
      const inputAccessors = dependencies[1];
      const outputAccessors = dependencies[2];
      const samplers = dependencies[3];
      const targets = dependencies[4];
      const tracks = [];
      for (let i3 = 0, il = nodes.length; i3 < il; i3++) {
        const node = nodes[i3];
        const inputAccessor = inputAccessors[i3];
        const outputAccessor = outputAccessors[i3];
        const sampler = samplers[i3];
        const target = targets[i3];
        if (node === void 0) continue;
        if (node.updateMatrix) {
          node.updateMatrix();
        }
        const createdTracks = parser._createAnimationTracks(node, inputAccessor, outputAccessor, sampler, target);
        if (createdTracks) {
          for (let k4 = 0; k4 < createdTracks.length; k4++) {
            tracks.push(createdTracks[k4]);
          }
        }
      }
      return new AnimationClip(animationName, void 0, tracks);
    });
  }
  createNodeMesh(nodeIndex) {
    const json = this.json;
    const parser = this;
    const nodeDef = json.nodes[nodeIndex];
    if (nodeDef.mesh === void 0) return null;
    return parser.getDependency("mesh", nodeDef.mesh).then(function(mesh) {
      const node = parser._getNodeRef(parser.meshCache, nodeDef.mesh, mesh);
      if (nodeDef.weights !== void 0) {
        node.traverse(function(o4) {
          if (!o4.isMesh) return;
          for (let i3 = 0, il = nodeDef.weights.length; i3 < il; i3++) {
            o4.morphTargetInfluences[i3] = nodeDef.weights[i3];
          }
        });
      }
      return node;
    });
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#nodes-and-hierarchy
   * @param {number} nodeIndex
   * @return {Promise<Object3D>}
   */
  loadNode(nodeIndex) {
    const json = this.json;
    const parser = this;
    const nodeDef = json.nodes[nodeIndex];
    const nodePending = parser._loadNodeShallow(nodeIndex);
    const childPending = [];
    const childrenDef = nodeDef.children || [];
    for (let i3 = 0, il = childrenDef.length; i3 < il; i3++) {
      childPending.push(parser.getDependency("node", childrenDef[i3]));
    }
    const skeletonPending = nodeDef.skin === void 0 ? Promise.resolve(null) : parser.getDependency("skin", nodeDef.skin);
    return Promise.all([
      nodePending,
      Promise.all(childPending),
      skeletonPending
    ]).then(function(results) {
      const node = results[0];
      const children = results[1];
      const skeleton = results[2];
      if (skeleton !== null) {
        node.traverse(function(mesh) {
          if (!mesh.isSkinnedMesh) return;
          mesh.bind(skeleton, _identityMatrix);
        });
      }
      for (let i3 = 0, il = children.length; i3 < il; i3++) {
        node.add(children[i3]);
      }
      return node;
    });
  }
  // ._loadNodeShallow() parses a single node.
  // skin and child nodes are created and added in .loadNode() (no '_' prefix).
  _loadNodeShallow(nodeIndex) {
    const json = this.json;
    const extensions = this.extensions;
    const parser = this;
    if (this.nodeCache[nodeIndex] !== void 0) {
      return this.nodeCache[nodeIndex];
    }
    const nodeDef = json.nodes[nodeIndex];
    const nodeName = nodeDef.name ? parser.createUniqueName(nodeDef.name) : "";
    const pending = [];
    const meshPromise = parser._invokeOne(function(ext) {
      return ext.createNodeMesh && ext.createNodeMesh(nodeIndex);
    });
    if (meshPromise) {
      pending.push(meshPromise);
    }
    if (nodeDef.camera !== void 0) {
      pending.push(parser.getDependency("camera", nodeDef.camera).then(function(camera) {
        return parser._getNodeRef(parser.cameraCache, nodeDef.camera, camera);
      }));
    }
    parser._invokeAll(function(ext) {
      return ext.createNodeAttachment && ext.createNodeAttachment(nodeIndex);
    }).forEach(function(promise) {
      pending.push(promise);
    });
    this.nodeCache[nodeIndex] = Promise.all(pending).then(function(objects) {
      let node;
      if (nodeDef.isBone === true) {
        node = new Bone();
      } else if (objects.length > 1) {
        node = new Group();
      } else if (objects.length === 1) {
        node = objects[0];
      } else {
        node = new Object3D();
      }
      if (node !== objects[0]) {
        for (let i3 = 0, il = objects.length; i3 < il; i3++) {
          node.add(objects[i3]);
        }
      }
      if (nodeDef.name) {
        node.userData.name = nodeDef.name;
        node.name = nodeName;
      }
      assignExtrasToUserData(node, nodeDef);
      if (nodeDef.extensions) addUnknownExtensionsToUserData(extensions, node, nodeDef);
      if (nodeDef.matrix !== void 0) {
        const matrix = new Matrix4();
        matrix.fromArray(nodeDef.matrix);
        node.applyMatrix4(matrix);
      } else {
        if (nodeDef.translation !== void 0) {
          node.position.fromArray(nodeDef.translation);
        }
        if (nodeDef.rotation !== void 0) {
          node.quaternion.fromArray(nodeDef.rotation);
        }
        if (nodeDef.scale !== void 0) {
          node.scale.fromArray(nodeDef.scale);
        }
      }
      if (!parser.associations.has(node)) {
        parser.associations.set(node, {});
      }
      parser.associations.get(node).nodes = nodeIndex;
      return node;
    });
    return this.nodeCache[nodeIndex];
  }
  /**
   * Specification: https://github.com/KhronosGroup/glTF/tree/master/specification/2.0#scenes
   * @param {number} sceneIndex
   * @return {Promise<Group>}
   */
  loadScene(sceneIndex) {
    const extensions = this.extensions;
    const sceneDef = this.json.scenes[sceneIndex];
    const parser = this;
    const scene = new Group();
    if (sceneDef.name) scene.name = parser.createUniqueName(sceneDef.name);
    assignExtrasToUserData(scene, sceneDef);
    if (sceneDef.extensions) addUnknownExtensionsToUserData(extensions, scene, sceneDef);
    const nodeIds = sceneDef.nodes || [];
    const pending = [];
    for (let i3 = 0, il = nodeIds.length; i3 < il; i3++) {
      pending.push(parser.getDependency("node", nodeIds[i3]));
    }
    return Promise.all(pending).then(function(nodes) {
      for (let i3 = 0, il = nodes.length; i3 < il; i3++) {
        scene.add(nodes[i3]);
      }
      const reduceAssociations = (node) => {
        const reducedAssociations = /* @__PURE__ */ new Map();
        for (const [key, value] of parser.associations) {
          if (key instanceof Material || key instanceof Texture) {
            reducedAssociations.set(key, value);
          }
        }
        node.traverse((node2) => {
          const mappings = parser.associations.get(node2);
          if (mappings != null) {
            reducedAssociations.set(node2, mappings);
          }
        });
        return reducedAssociations;
      };
      parser.associations = reduceAssociations(scene);
      return scene;
    });
  }
  _createAnimationTracks(node, inputAccessor, outputAccessor, sampler, target) {
    const tracks = [];
    const targetName = node.name ? node.name : node.uuid;
    const targetNames = [];
    if (PATH_PROPERTIES[target.path] === PATH_PROPERTIES.weights) {
      node.traverse(function(object) {
        if (object.morphTargetInfluences) {
          targetNames.push(object.name ? object.name : object.uuid);
        }
      });
    } else {
      targetNames.push(targetName);
    }
    let TypedKeyframeTrack;
    switch (PATH_PROPERTIES[target.path]) {
      case PATH_PROPERTIES.weights:
        TypedKeyframeTrack = NumberKeyframeTrack;
        break;
      case PATH_PROPERTIES.rotation:
        TypedKeyframeTrack = QuaternionKeyframeTrack;
        break;
      case PATH_PROPERTIES.position:
      case PATH_PROPERTIES.scale:
        TypedKeyframeTrack = VectorKeyframeTrack;
        break;
      default:
        switch (outputAccessor.itemSize) {
          case 1:
            TypedKeyframeTrack = NumberKeyframeTrack;
            break;
          case 2:
          case 3:
          default:
            TypedKeyframeTrack = VectorKeyframeTrack;
            break;
        }
        break;
    }
    const interpolation = sampler.interpolation !== void 0 ? INTERPOLATION[sampler.interpolation] : InterpolateLinear;
    const outputArray = this._getArrayFromAccessor(outputAccessor);
    for (let j4 = 0, jl = targetNames.length; j4 < jl; j4++) {
      const track = new TypedKeyframeTrack(
        targetNames[j4] + "." + PATH_PROPERTIES[target.path],
        inputAccessor.array,
        outputArray,
        interpolation
      );
      if (sampler.interpolation === "CUBICSPLINE") {
        this._createCubicSplineTrackInterpolant(track);
      }
      tracks.push(track);
    }
    return tracks;
  }
  _getArrayFromAccessor(accessor) {
    let outputArray = accessor.array;
    if (accessor.normalized) {
      const scale = getNormalizedComponentScale(outputArray.constructor);
      const scaled = new Float32Array(outputArray.length);
      for (let j4 = 0, jl = outputArray.length; j4 < jl; j4++) {
        scaled[j4] = outputArray[j4] * scale;
      }
      outputArray = scaled;
    }
    return outputArray;
  }
  _createCubicSplineTrackInterpolant(track) {
    track.createInterpolant = function InterpolantFactoryMethodGLTFCubicSpline(result) {
      const interpolantType = this instanceof QuaternionKeyframeTrack ? GLTFCubicSplineQuaternionInterpolant : GLTFCubicSplineInterpolant;
      return new interpolantType(this.times, this.values, this.getValueSize() / 3, result);
    };
    track.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline = true;
  }
};
function computeBounds(geometry, primitiveDef, parser) {
  const attributes = primitiveDef.attributes;
  const box = new Box3();
  if (attributes.POSITION !== void 0) {
    const accessor = parser.json.accessors[attributes.POSITION];
    const min = accessor.min;
    const max = accessor.max;
    if (min !== void 0 && max !== void 0) {
      box.set(
        new Vector32(min[0], min[1], min[2]),
        new Vector32(max[0], max[1], max[2])
      );
      if (accessor.normalized) {
        const boxScale = getNormalizedComponentScale(WEBGL_COMPONENT_TYPES[accessor.componentType]);
        box.min.multiplyScalar(boxScale);
        box.max.multiplyScalar(boxScale);
      }
    } else {
      console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");
      return;
    }
  } else {
    return;
  }
  const targets = primitiveDef.targets;
  if (targets !== void 0) {
    const maxDisplacement = new Vector32();
    const vector = new Vector32();
    for (let i3 = 0, il = targets.length; i3 < il; i3++) {
      const target = targets[i3];
      if (target.POSITION !== void 0) {
        const accessor = parser.json.accessors[target.POSITION];
        const min = accessor.min;
        const max = accessor.max;
        if (min !== void 0 && max !== void 0) {
          vector.setX(Math.max(Math.abs(min[0]), Math.abs(max[0])));
          vector.setY(Math.max(Math.abs(min[1]), Math.abs(max[1])));
          vector.setZ(Math.max(Math.abs(min[2]), Math.abs(max[2])));
          if (accessor.normalized) {
            const boxScale = getNormalizedComponentScale(WEBGL_COMPONENT_TYPES[accessor.componentType]);
            vector.multiplyScalar(boxScale);
          }
          maxDisplacement.max(vector);
        } else {
          console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");
        }
      }
    }
    box.expandByVector(maxDisplacement);
  }
  geometry.boundingBox = box;
  const sphere = new Sphere();
  box.getCenter(sphere.center);
  sphere.radius = box.min.distanceTo(box.max) / 2;
  geometry.boundingSphere = sphere;
}
function addPrimitiveAttributes(geometry, primitiveDef, parser) {
  const attributes = primitiveDef.attributes;
  const pending = [];
  function assignAttributeAccessor(accessorIndex, attributeName) {
    return parser.getDependency("accessor", accessorIndex).then(function(accessor) {
      geometry.setAttribute(attributeName, accessor);
    });
  }
  for (const gltfAttributeName in attributes) {
    const threeAttributeName = ATTRIBUTES[gltfAttributeName] || gltfAttributeName.toLowerCase();
    if (threeAttributeName in geometry.attributes) continue;
    pending.push(assignAttributeAccessor(attributes[gltfAttributeName], threeAttributeName));
  }
  if (primitiveDef.indices !== void 0 && !geometry.index) {
    const accessor = parser.getDependency("accessor", primitiveDef.indices).then(function(accessor2) {
      geometry.setIndex(accessor2);
    });
    pending.push(accessor);
  }
  if (ColorManagement.workingColorSpace !== LinearSRGBColorSpace && "COLOR_0" in attributes) {
    console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${ColorManagement.workingColorSpace}" not supported.`);
  }
  assignExtrasToUserData(geometry, primitiveDef);
  computeBounds(geometry, primitiveDef, parser);
  return Promise.all(pending).then(function() {
    return primitiveDef.targets !== void 0 ? addMorphTargets(geometry, primitiveDef.targets, parser) : geometry;
  });
}

// node_modules/3d-tiles-renderer/build/renderer-DoMgZse-.js
var ye = class extends Se {
  constructor(e = m) {
    super(), this.manager = e, this.adjustmentTransform = new C2();
  }
  parse(e) {
    let t2 = super.parse(e), n2 = t2.glbBytes.slice().buffer;
    return new Promise((e2, r2) => {
      let i3 = this.manager, a3 = this.fetchOptions, o4 = i3.getHandler("path.gltf") || new GLTFLoader(i3);
      a3.credentials === "include" && a3.mode === "cors" && o4.setCrossOrigin("use-credentials"), "credentials" in a3 && o4.setWithCredentials(a3.credentials === "include"), a3.headers && o4.setRequestHeader(a3.headers);
      let s4 = this.workingPath;
      !/[\\/]$/.test(s4) && s4.length && (s4 += "/");
      let c4 = this.adjustmentTransform;
      o4.parse(n2, s4, (n3) => {
        let { batchTable: r3, featureTable: i4 } = t2, { scene: a4 } = n3, o5 = i4.getData("RTC_CENTER", 1, "FLOAT", "VEC3");
        o5 && (a4.position.x += o5[0], a4.position.y += o5[1], a4.position.z += o5[2]), n3.scene.updateMatrix(), n3.scene.matrix.multiply(c4), n3.scene.matrix.decompose(n3.scene.position, n3.scene.quaternion, n3.scene.scale), n3.batchTable = r3, n3.featureTable = i4, a4.batchTable = r3, a4.featureTable = i4, e2(n3);
      }, r2);
    });
  }
};
function be2(e) {
  let t2 = e >> 11, n2 = e >> 5 & 63, r2 = e & 31;
  return [
    Math.round(t2 / 31 * 255),
    Math.round(n2 / 63 * 255),
    Math.round(r2 / 31 * 255)
  ];
}
var xe2 = /* @__PURE__ */ new T2();
function Se2(e, t2, n2 = new E2()) {
  xe2.set(e, t2).divideScalar(255).multiplyScalar(2).subScalar(1), n2.set(xe2.x, xe2.y, 1 - Math.abs(xe2.x) - Math.abs(xe2.y));
  let r2 = S2.clamp(-n2.z, 0, 1);
  return n2.x >= 0 ? n2.setX(n2.x - r2) : n2.setX(n2.x + r2), n2.y >= 0 ? n2.setY(n2.y - r2) : n2.setY(n2.y + r2), n2.normalize(), n2;
}
var Ce2 = {
  RGB: "color",
  POSITION: "position"
};
var we2 = class extends we {
  constructor(e = m) {
    super(), this.manager = e;
  }
  parse(e) {
    return super.parse(e).then(async (e2) => {
      let { featureTable: t2, batchTable: n2 } = e2, r2 = new ce2(), i3 = t2.header.extensions, a3 = new E2(), o4;
      if (i3 && i3["3DTILES_draco_point_compression"]) {
        let { byteOffset: e3, byteLength: n3, properties: a4 } = i3["3DTILES_draco_point_compression"], s5 = this.manager.getHandler("draco.drc");
        if (s5 == null) throw Error("PNTSLoader: dracoLoader not available.");
        let c5 = {};
        for (let e4 in a4) if (e4 in Ce2 && e4 in a4) {
          let t3 = Ce2[e4];
          c5[t3] = a4[e4];
        }
        let l5 = {
          attributeIDs: c5,
          attributeTypes: {
            position: "Float32Array",
            color: "Uint8Array"
          },
          useUniqueIDs: true
        }, u5 = t2.getBuffer(e3, n3);
        o4 = await s5.decodeGeometry(u5, l5), o4.attributes.color && (r2.vertexColors = true);
      } else {
        let e3 = t2.getData("POINTS_LENGTH"), n3 = t2.getData("POSITION", e3, "FLOAT", "VEC3"), i4 = t2.getData("NORMAL", e3, "FLOAT", "VEC3"), s5 = t2.getData("NORMAL_OCT16P", e3, "UNSIGNED_BYTE", "VEC2"), c5 = t2.getData("RGB", e3, "UNSIGNED_BYTE", "VEC3"), l5 = t2.getData("RGBA", e3, "UNSIGNED_BYTE", "VEC4"), f3 = t2.getData("RGB565", e3, "UNSIGNED_SHORT", "SCALAR"), m3 = t2.getData("CONSTANT_RGBA", e3, "UNSIGNED_BYTE", "VEC4"), h3 = t2.getData("POSITION_QUANTIZED", e3, "UNSIGNED_SHORT", "VEC3"), g3 = t2.getData("QUANTIZED_VOLUME_SCALE", e3, "FLOAT", "VEC3"), _4 = t2.getData("QUANTIZED_VOLUME_OFFSET", e3, "FLOAT", "VEC3");
        if (o4 = new d(), h3) {
          let t3 = new Float32Array(e3 * 3);
          for (let n4 = 0; n4 < e3; n4++) for (let e4 = 0; e4 < 3; e4++) {
            let r3 = 3 * n4 + e4;
            t3[r3] = h3[r3] / 65535 * g3[e4];
          }
          a3.x = _4[0], a3.y = _4[1], a3.z = _4[2], o4.setAttribute("position", new u2(t3, 3, false));
        } else o4.setAttribute("position", new u2(n3, 3, false));
        if (i4 !== null) o4.setAttribute("normal", new u2(i4, 3, false));
        else if (s5 !== null) {
          let t3 = new Float32Array(e3 * 3), n4 = new E2();
          for (let r3 = 0; r3 < e3; r3++) {
            let e4 = Se2(s5[r3 * 2], s5[r3 * 2 + 1], n4);
            t3[r3 * 3] = e4.x, t3[r3 * 3 + 1] = e4.y, t3[r3 * 3 + 2] = e4.z;
          }
          o4.setAttribute("normal", new u2(t3, 3, false));
        }
        if (l5 !== null) o4.setAttribute("color", new u2(l5, 4, true)), r2.vertexColors = true, r2.transparent = true, r2.depthWrite = false;
        else if (c5 !== null) o4.setAttribute("color", new u2(c5, 3, true)), r2.vertexColors = true;
        else if (f3 !== null) {
          let t3 = new Uint8Array(e3 * 3);
          for (let n4 = 0; n4 < e3; n4++) {
            let e4 = be2(f3[n4]);
            for (let r3 = 0; r3 < 3; r3++) {
              let i5 = 3 * n4 + r3;
              t3[i5] = e4[r3];
            }
          }
          o4.setAttribute("color", new u2(t3, 3, true)), r2.vertexColors = true;
        } else if (m3 !== null) {
          r2.color = new p(m3[0], m3[1], m3[2]);
          let e4 = m3[3] / 255;
          e4 < 1 && (r2.opacity = e4, r2.transparent = true, r2.depthWrite = false);
        }
      }
      let s4 = new se2(o4, r2);
      s4.position.copy(a3), e2.scene = s4, e2.scene.featureTable = t2, e2.scene.batchTable = n2;
      let c4 = t2.getData("RTC_CENTER", 1, "FLOAT", "VEC3");
      return c4 && (e2.scene.position.x += c4[0], e2.scene.position.y += c4[1], e2.scene.position.z += c4[2]), e2;
    });
  }
};
function ke(e) {
  let { x: t2, y: n2, z: r2 } = e;
  e.x = r2, e.y = t2, e.z = n2;
}
function Me(e) {
  return -e + Math.PI / 2;
}
var Ie = /* @__PURE__ */ new pe2();
var Le = /* @__PURE__ */ new E2();
var D2 = /* @__PURE__ */ new E2();
var Re = /* @__PURE__ */ new E2();
var O2 = /* @__PURE__ */ new C2();
var k2 = /* @__PURE__ */ new C2();
var ze = /* @__PURE__ */ new fe();
var A2 = /* @__PURE__ */ new h();
var Be = /* @__PURE__ */ new E2();
var Ve = /* @__PURE__ */ new E2();
var He = /* @__PURE__ */ new E2();
var Ue = /* @__PURE__ */ new E2();
var We = /* @__PURE__ */ new le2();
var Ge = 1e-12;
var Ke = 0.1;
var Xe = class {
  constructor(e = 1, t2 = 1, n2 = 1) {
    this.isEllipsoid = true, this.name = "", this.radius = new E2(e, t2, n2);
  }
  intersectRay(e, t2) {
    return O2.makeScale(...this.radius).invert(), ze.center.set(0, 0, 0), ze.radius = 1, We.copy(e).applyMatrix4(O2), We.intersectSphere(ze, t2) ? (O2.makeScale(...this.radius), t2.applyMatrix4(O2), t2) : null;
  }
  getEastNorthUpFrame(e, t2, n2, r2) {
    return n2.isMatrix4 && (r2 = n2, n2 = 0, console.warn('Ellipsoid: The signature for "getEastNorthUpFrame" has changed.')), this.getEastNorthUpAxes(e, t2, Be, Ve, He), this.getCartographicToPosition(e, t2, n2, Ue), r2.makeBasis(Be, Ve, He).setPosition(Ue);
  }
  getOrientedEastNorthUpFrame(e, t2, n2, r2, i3, a3, o4) {
    return this.getObjectFrame(e, t2, n2, r2, i3, a3, o4, 0);
  }
  getObjectFrame(e, t2, n2, r2, i3, a3, o4, s4 = 2) {
    return this.getEastNorthUpFrame(e, t2, n2, O2), A2.set(i3, a3, -r2, "ZXY"), o4.makeRotationFromEuler(A2).premultiply(O2), s4 === 1 ? (A2.set(Math.PI / 2, 0, 0, "XYZ"), k2.makeRotationFromEuler(A2), o4.multiply(k2)) : s4 === 2 && (A2.set(-Math.PI / 2, 0, Math.PI, "XYZ"), k2.makeRotationFromEuler(A2), o4.multiply(k2)), o4;
  }
  getCartographicFromObjectFrame(e, t2, n2 = 2) {
    return n2 === 1 ? (A2.set(-Math.PI / 2, 0, 0, "XYZ"), k2.makeRotationFromEuler(A2).premultiply(e)) : n2 === 2 ? (A2.set(-Math.PI / 2, 0, Math.PI, "XYZ"), k2.makeRotationFromEuler(A2).premultiply(e)) : k2.copy(e), Ue.setFromMatrixPosition(k2), this.getPositionToCartographic(Ue, t2), this.getEastNorthUpFrame(t2.lat, t2.lon, 0, O2).invert(), k2.premultiply(O2), A2.setFromRotationMatrix(k2, "ZXY"), t2.azimuth = -A2.z, t2.elevation = A2.x, t2.roll = A2.y, t2;
  }
  getEastNorthUpAxes(e, t2, n2, r2, i3, a3 = Ue) {
    this.getCartographicToPosition(e, t2, 0, a3), this.getCartographicToNormal(e, t2, i3), n2.set(-a3.y, a3.x, 0).normalize(), r2.crossVectors(i3, n2).normalize();
  }
  getCartographicToPosition(e, t2, n2, r2) {
    this.getCartographicToNormal(e, t2, Le);
    let i3 = this.radius;
    D2.copy(Le), D2.x *= i3.x ** 2, D2.y *= i3.y ** 2, D2.z *= i3.z ** 2;
    let a3 = Math.sqrt(Le.dot(D2));
    return D2.divideScalar(a3), r2.copy(D2).addScaledVector(Le, n2);
  }
  getPositionToCartographic(e, t2) {
    this.getPositionToSurfacePoint(e, D2), this.getPositionToNormal(D2, Le);
    let n2 = Re.subVectors(e, D2);
    return t2.lon = Math.atan2(Le.y, Le.x), t2.lat = Math.asin(Le.z), t2.height = Math.sign(n2.dot(e)) * n2.length(), t2;
  }
  getCartographicToNormal(e, t2, n2) {
    return Ie.set(1, Me(e), t2), n2.setFromSpherical(Ie).normalize(), ke(n2), n2;
  }
  getPositionToNormal(e, t2) {
    let n2 = this.radius;
    return t2.copy(e), t2.x /= n2.x ** 2, t2.y /= n2.y ** 2, t2.z /= n2.z ** 2, t2.normalize(), t2;
  }
  getPositionToSurfacePoint(e, t2) {
    let n2 = this.radius, r2 = 1 / n2.x ** 2, i3 = 1 / n2.y ** 2, a3 = 1 / n2.z ** 2, o4 = e.x * e.x * r2, s4 = e.y * e.y * i3, c4 = e.z * e.z * a3, l5 = o4 + s4 + c4, u5 = Math.sqrt(1 / l5), d4 = D2.copy(e).multiplyScalar(u5);
    if (l5 < Ke) return isFinite(u5) ? t2.copy(d4) : null;
    let f3 = Re.set(d4.x * r2 * 2, d4.y * i3 * 2, d4.z * a3 * 2), p3 = (1 - u5) * e.length() / (0.5 * f3.length()), m3 = 0, h3, g3, _4, v5, y5, ee4, b5, x5, S5, te4, C5;
    do {
      p3 -= m3, _4 = 1 / (1 + p3 * r2), v5 = 1 / (1 + p3 * i3), y5 = 1 / (1 + p3 * a3), ee4 = _4 * _4, b5 = v5 * v5, x5 = y5 * y5, S5 = ee4 * _4, te4 = b5 * v5, C5 = x5 * y5, h3 = o4 * ee4 + s4 * b5 + c4 * x5 - 1, g3 = o4 * S5 * r2 + s4 * te4 * i3 + c4 * C5 * a3;
      let e2 = -2 * g3;
      m3 = h3 / e2;
    } while (Math.abs(h3) > Ge);
    return t2.set(e.x * _4, e.y * v5, e.z * y5);
  }
  calculateHorizonDistance(e, t2) {
    let n2 = this.calculateEffectiveRadius(e);
    return Math.sqrt(2 * n2 * t2 + t2 ** 2);
  }
  calculateEffectiveRadius(e) {
    let t2 = this.radius.x, n2 = 1 - this.radius.z ** 2 / t2 ** 2, r2 = e * S2.DEG2RAD, i3 = Math.sin(r2) ** 2;
    return t2 / Math.sqrt(1 - n2 * i3);
  }
  getPositionElevation(e) {
    this.getPositionToSurfacePoint(e, D2);
    let t2 = Re.subVectors(e, D2);
    return Math.sign(t2.dot(e)) * t2.length();
  }
  closestPointToRayEstimate(e, t2) {
    return this.intersectRay(e, t2) ? t2 : (O2.makeScale(...this.radius).invert(), We.copy(e).applyMatrix4(O2), D2.set(0, 0, 0), We.closestPointToPoint(D2, t2).normalize(), O2.makeScale(...this.radius), t2.applyMatrix4(O2));
  }
  copy(e) {
    return this.radius.copy(e.radius), this;
  }
  clone() {
    return new this.constructor().copy(this);
  }
};
var Ze = new Xe(...ee);
Ze.name = "WGS84 Earth";
var Qe = /* @__PURE__ */ new E2();
var $e = /* @__PURE__ */ new E2();
var et = /* @__PURE__ */ new E2();
var tt = /* @__PURE__ */ new E2();
var nt = /* @__PURE__ */ new w2();
var rt = /* @__PURE__ */ new E2();
var it = /* @__PURE__ */ new C2();
var at = /* @__PURE__ */ new C2();
var ot = /* @__PURE__ */ new E2();
var st = /* @__PURE__ */ new C2();
var ct = /* @__PURE__ */ new w2();
var lt = {};
function ut(e, t2, n2, r2) {
  if (e = e / n2 * 2 - 1, t2 = t2 / n2 * 2 - 1, r2.x = e, r2.y = t2, r2.z = 1 - Math.abs(e) - Math.abs(t2), r2.z < 0) {
    let e2 = r2.x;
    r2.x = (1 - Math.abs(r2.y)) * (e2 >= 0 ? 1 : -1), r2.y = (1 - Math.abs(e2)) * (r2.y >= 0 ? 1 : -1);
  }
  return r2.normalize(), r2;
}
var dt = class extends Ce {
  constructor(e = m) {
    super(), this.manager = e, this.adjustmentTransform = new C2(), this.ellipsoid = Ze.clone();
  }
  resolveExternalURL(e) {
    return this.manager.resolveURL(super.resolveExternalURL(e));
  }
  parse(e) {
    return super.parse(e).then((e2) => {
      let { featureTable: t2, batchTable: n2 } = e2, r2 = e2.glbBytes.slice().buffer;
      return new Promise((i3, a3) => {
        let o4 = this.fetchOptions, s4 = this.manager, c4 = s4.getHandler("path.gltf") || new GLTFLoader(s4);
        o4.credentials === "include" && o4.mode === "cors" && c4.setCrossOrigin("use-credentials"), "credentials" in o4 && c4.setWithCredentials(o4.credentials === "include"), o4.headers && c4.setRequestHeader(o4.headers);
        let l5 = e2.gltfWorkingPath ?? this.workingPath;
        /[\\/]$/.test(l5) || (l5 += "/");
        let u5 = this.adjustmentTransform;
        c4.parse(r2, l5, (e3) => {
          let r3 = t2.getData("INSTANCES_LENGTH"), a4 = t2.getData("POSITION", r3, "FLOAT", "VEC3"), o5 = t2.getData("POSITION_QUANTIZED", r3, "UNSIGNED_SHORT", "VEC3"), s5 = t2.getData("QUANTIZED_VOLUME_OFFSET", 1, "FLOAT", "VEC3"), c5 = t2.getData("QUANTIZED_VOLUME_SCALE", 1, "FLOAT", "VEC3"), l6 = t2.getData("NORMAL_UP", r3, "FLOAT", "VEC3"), d4 = t2.getData("NORMAL_RIGHT", r3, "FLOAT", "VEC3"), f3 = t2.getData("NORMAL_UP_OCT32P", r3, "UNSIGNED_SHORT", "VEC2"), p3 = t2.getData("NORMAL_RIGHT_OCT32P", r3, "UNSIGNED_SHORT", "VEC2"), m3 = t2.getData("SCALE_NON_UNIFORM", r3, "FLOAT", "VEC3"), h3 = t2.getData("SCALE", r3, "FLOAT", "SCALAR"), g3 = t2.getData("RTC_CENTER", 1, "FLOAT", "VEC3"), _4 = t2.getData("EAST_NORTH_UP");
          if (!a4 && o5) {
            a4 = new Float32Array(r3 * 3);
            for (let e4 = 0; e4 < r3; e4++) a4[e4 * 3 + 0] = s5[0] + o5[e4 * 3 + 0] / 65535 * c5[0], a4[e4 * 3 + 1] = s5[1] + o5[e4 * 3 + 1] / 65535 * c5[1], a4[e4 * 3 + 2] = s5[2] + o5[e4 * 3 + 2] / 65535 * c5[2];
          }
          let v5 = new E2();
          for (let e4 = 0; e4 < r3; e4++) v5.x += a4[e4 * 3 + 0] / r3, v5.y += a4[e4 * 3 + 1] / r3, v5.z += a4[e4 * 3 + 2] / r3;
          let y5 = [], b5 = [];
          e3.scene.updateMatrixWorld(), e3.scene.traverse((e4) => {
            if (e4.isMesh) {
              b5.push(e4);
              let { geometry: t3, material: n3 } = e4, i4 = new ee2(t3, n3, r3);
              i4.position.copy(v5), g3 && (i4.position.x += g3[0], i4.position.y += g3[1], i4.position.z += g3[2]), y5.push(i4);
            }
          });
          for (let e4 = 0; e4 < r3; e4++) {
            tt.set(a4[e4 * 3 + 0] - v5.x, a4[e4 * 3 + 1] - v5.y, a4[e4 * 3 + 2] - v5.z), nt.identity(), l6 && d4 ? ($e.set(l6[e4 * 3 + 0], l6[e4 * 3 + 1], l6[e4 * 3 + 2]), et.set(d4[e4 * 3 + 0], d4[e4 * 3 + 1], d4[e4 * 3 + 2]), Qe.crossVectors(et, $e).normalize(), it.makeBasis(et, $e, Qe), nt.setFromRotationMatrix(it)) : f3 && p3 && (ut(f3[e4 * 2 + 0], f3[e4 * 2 + 1], 65535, $e), ut(p3[e4 * 2 + 0], p3[e4 * 2 + 1], 65535, et), Qe.crossVectors(et, $e).normalize(), it.makeBasis(et, $e, Qe), nt.setFromRotationMatrix(it)), rt.set(1, 1, 1), m3 && rt.set(m3[e4 * 3 + 0], m3[e4 * 3 + 1], m3[e4 * 3 + 2]), h3 && rt.multiplyScalar(h3[e4]);
            for (let t3 = 0, n3 = y5.length; t3 < n3; t3++) {
              let n4 = y5[t3];
              ct.copy(nt), _4 && (n4.updateMatrixWorld(), ot.copy(tt).applyMatrix4(n4.matrixWorld), this.ellipsoid.getPositionToCartographic(ot, lt), this.ellipsoid.getEastNorthUpFrame(lt.lat, lt.lon, st), ct.setFromRotationMatrix(st)), it.compose(tt, ct, rt).multiply(u5);
              let r4 = b5[t3];
              at.multiplyMatrices(it, r4.matrixWorld), n4.setMatrixAt(e4, at);
            }
          }
          e3.scene.clear(), e3.scene.add(...y5), e3.batchTable = n2, e3.featureTable = t2, e3.scene.batchTable = n2, e3.scene.featureTable = t2, i3(e3);
        }, a3);
      });
    });
  }
};
var ft = class extends Te {
  constructor(e = m) {
    super(), this.manager = e, this.adjustmentTransform = new C2(), this.ellipsoid = Ze.clone();
  }
  parse(e) {
    let t2 = super.parse(e), { manager: n2, ellipsoid: r2, adjustmentTransform: i3 } = this, a3 = [];
    for (let e2 in t2.tiles) {
      let { type: o4, buffer: s4 } = t2.tiles[e2];
      switch (o4) {
        case "b3dm": {
          let e3 = s4.slice(), t3 = new ye(n2);
          t3.workingPath = this.workingPath, t3.fetchOptions = this.fetchOptions, t3.adjustmentTransform.copy(i3);
          let r3 = t3.parse(e3.buffer);
          a3.push(r3);
          break;
        }
        case "pnts": {
          let e3 = s4.slice(), t3 = new we2(n2);
          t3.workingPath = this.workingPath, t3.fetchOptions = this.fetchOptions;
          let r3 = t3.parse(e3.buffer);
          a3.push(r3);
          break;
        }
        case "i3dm": {
          let e3 = s4.slice(), t3 = new dt(n2);
          t3.workingPath = this.workingPath, t3.fetchOptions = this.fetchOptions, t3.ellipsoid.copy(r2), t3.adjustmentTransform.copy(i3);
          let o5 = t3.parse(e3.buffer);
          a3.push(o5);
          break;
        }
      }
    }
    return Promise.all(a3).then((e2) => {
      let t3 = new v2();
      return e2.forEach((e3) => {
        t3.add(e3.scene);
      }), {
        tiles: e2,
        scene: t3
      };
    });
  }
};
var pt = /* @__PURE__ */ new C2();
var mt = class extends v2 {
  constructor(e) {
    super(), this.isTilesGroup = true, this.name = "TilesRenderer.TilesGroup", this.tilesRenderer = e, this.matrixWorldInverse = new C2();
  }
  raycast(e, t2) {
    return this.tilesRenderer.raycast(e, t2), false;
  }
  updateMatrixWorld(e) {
    if (this.matrixAutoUpdate && this.updateMatrix(), this.matrixWorldNeedsUpdate || e) {
      this.parent === null ? pt.copy(this.matrix) : pt.multiplyMatrices(this.parent.matrixWorld, this.matrix), this.matrixWorldNeedsUpdate = false;
      let e2 = pt.elements, t2 = this.matrixWorld.elements, n2 = false;
      for (let r2 = 0; r2 < 16; r2++) {
        let i3 = e2[r2], a3 = t2[r2];
        if (Math.abs(i3 - a3) > 2 ** -52) {
          n2 = true;
          break;
        }
      }
      if (n2) {
        this.matrixWorld.copy(pt), this.matrixWorldInverse.copy(pt).invert();
        let e3 = this.children;
        for (let t4 = 0, n4 = e3.length; t4 < n4; t4++) e3[t4].updateMatrixWorld(true);
        let { tilesRenderer: t3 } = this, { activeTiles: n3, visibleTiles: r2 } = t3;
        n3.forEach((e4) => {
          r2.has(e4) || e4.engineData.scene.updateMatrixWorld(true);
        });
      }
    }
  }
  updateWorldMatrix(e, t2) {
    this.parent && e && this.parent.updateWorldMatrix(e, false), this.updateMatrixWorld(true);
  }
};
var ht = /* @__PURE__ */ new le2();
function gt(e, t2, n2, r2) {
  let { scene: i3 } = e.engineData;
  n2.invokeOnePlugin((n3) => n3.raycastTile && n3.raycastTile(e, i3, t2, r2)) || t2.intersectObject(i3, true, r2);
}
function _t(e) {
  return "traversal" in e;
}
function vt(e, t2, n2, r2, i3 = null) {
  if (!_t(t2)) return;
  let { group: a3, activeTiles: o4 } = e, { boundingVolume: s4 } = t2.engineData;
  if (i3 === null && (i3 = ht, i3.copy(n2.ray).applyMatrix4(a3.matrixWorldInverse)), !t2.traversal.used || !s4.intersectsRay(i3)) return;
  o4.has(t2) && gt(t2, n2, e, r2);
  let c4 = t2.children;
  for (let t3 = 0, a4 = c4.length; t3 < a4; t3++) vt(e, c4[t3], n2, r2, i3);
}
var yt = /* @__PURE__ */ new E2();
var bt = /* @__PURE__ */ new E2();
var j2 = /* @__PURE__ */ new E2();
var xt = /* @__PURE__ */ new le2();
var St = class {
  constructor(e = new l2(), t2 = new C2()) {
    this.box = e.clone(), this.transform = t2.clone(), this.inverseTransform = new C2(), this.points = Array(8).fill().map(() => new E2()), this.planes = [
      ,
      ,
      ,
      ,
      ,
      ,
    ].fill().map(() => new ae2());
  }
  copy(e) {
    return this.box.copy(e.box), this.transform.copy(e.transform), this.update(), this;
  }
  clone() {
    return new this.constructor().copy(this);
  }
  clampPoint(e, t2) {
    return t2.copy(e).applyMatrix4(this.inverseTransform).clamp(this.box.min, this.box.max).applyMatrix4(this.transform);
  }
  distanceToPoint(e) {
    return this.clampPoint(e, j2).distanceTo(e);
  }
  containsPoint(e) {
    return j2.copy(e).applyMatrix4(this.inverseTransform), this.box.containsPoint(j2);
  }
  intersectsRay(e) {
    return xt.copy(e).applyMatrix4(this.inverseTransform), xt.intersectsBox(this.box);
  }
  intersectRay(e, t2) {
    return xt.copy(e).applyMatrix4(this.inverseTransform), xt.intersectBox(this.box, t2) ? (t2.applyMatrix4(this.transform), t2) : null;
  }
  update() {
    let { points: e, inverseTransform: t2, transform: n2, box: r2 } = this;
    t2.copy(n2).invert();
    let { min: i3, max: a3 } = r2, o4 = 0;
    for (let t3 = -1; t3 <= 1; t3 += 2) for (let r3 = -1; r3 <= 1; r3 += 2) for (let s4 = -1; s4 <= 1; s4 += 2) e[o4].set(t3 < 0 ? i3.x : a3.x, r3 < 0 ? i3.y : a3.y, s4 < 0 ? i3.z : a3.z).applyMatrix4(n2), o4++;
    this.updatePlanes();
  }
  updatePlanes() {
    yt.copy(this.box.min).applyMatrix4(this.transform), bt.copy(this.box.max).applyMatrix4(this.transform), j2.set(0, 0, 1).transformDirection(this.transform), this.planes[0].setFromNormalAndCoplanarPoint(j2, yt), this.planes[1].setFromNormalAndCoplanarPoint(j2, bt).negate(), j2.set(0, 1, 0).transformDirection(this.transform), this.planes[2].setFromNormalAndCoplanarPoint(j2, yt), this.planes[3].setFromNormalAndCoplanarPoint(j2, bt).negate(), j2.set(1, 0, 0).transformDirection(this.transform), this.planes[4].setFromNormalAndCoplanarPoint(j2, yt), this.planes[5].setFromNormalAndCoplanarPoint(j2, bt).negate();
  }
  intersectsSphere(e) {
    return this.clampPoint(e.center, j2), j2.distanceToSquared(e.center) <= e.radius * e.radius;
  }
  intersectsFrustum(e) {
    return this._intersectsPlaneShape(e.planes, e.points);
  }
  intersectsOBB(e) {
    return this._intersectsPlaneShape(e.planes, e.points);
  }
  _intersectsPlaneShape(e, t2) {
    let n2 = this.points, r2 = this.planes;
    for (let t3 = 0; t3 < 6; t3++) {
      let r3 = e[t3], i3 = -Infinity;
      for (let e2 = 0; e2 < 8; e2++) {
        let t4 = n2[e2], a3 = r3.distanceToPoint(t4);
        i3 = i3 < a3 ? a3 : i3;
      }
      if (i3 < 0) return false;
    }
    for (let e2 = 0; e2 < 6; e2++) {
      let n3 = r2[e2], i3 = -Infinity;
      for (let e3 = 0; e3 < 8; e3++) {
        let r3 = t2[e3], a3 = n3.distanceToPoint(r3);
        i3 = i3 < a3 ? a3 : i3;
      }
      if (i3 < 0) return false;
    }
    return true;
  }
};
var Ct = Math.PI;
var wt = Ct / 2;
var Tt = /* @__PURE__ */ new E2();
var Et = /* @__PURE__ */ new E2();
var M2 = /* @__PURE__ */ new E2();
var N2 = /* @__PURE__ */ new E2();
var P2 = /* @__PURE__ */ new C2();
var Dt = /* @__PURE__ */ new l2();
var Ot = /* @__PURE__ */ new C2();
function kt(e, t2) {
  t2.radius = Math.max(t2.radius, e.distanceToSquared(t2.center));
}
function At(e) {
  return e.x !== e.y;
}
var jt = class extends Xe {
  constructor(e = 1, t2 = 1, n2 = 1, r2 = -wt, i3 = wt, a3 = 0, o4 = 2 * Ct, s4 = 0, c4 = 0) {
    super(e, t2, n2), this.latStart = r2, this.latEnd = i3, this.lonStart = a3, this.lonEnd = o4, this.heightStart = s4, this.heightEnd = c4;
  }
  getBoundingBox(e, t2) {
    At(this.radius) && console.warn("EllipsoidRegion: Triaxial ellipsoids are not supported.");
    let { latStart: n2, latEnd: r2, lonStart: i3, lonEnd: a3, heightStart: o4, heightEnd: s4 } = this, c4 = (n2 + r2) * 0.5, l5 = (i3 + a3) * 0.5, u5 = n2 > 0, d4 = r2 < 0, f3;
    f3 = u5 ? n2 : d4 ? r2 : 0;
    let { min: p3, max: m3 } = e;
    p3.setScalar(Infinity), m3.setScalar(-Infinity), a3 - i3 <= Ct ? (this.getCartographicToNormal(c4, l5, M2), Et.set(0, 0, 1), Tt.crossVectors(Et, M2).normalize(), Et.crossVectors(M2, Tt).normalize(), t2.makeBasis(Tt, Et, M2), P2.copy(t2).invert(), this.getCartographicToPosition(f3, i3, s4, N2).applyMatrix4(P2), m3.x = Math.abs(N2.x), p3.x = -m3.x, this.getCartographicToPosition(r2, i3, s4, N2).applyMatrix4(P2), m3.y = N2.y, this.getCartographicToPosition(r2, l5, s4, N2).applyMatrix4(P2), m3.y = Math.max(N2.y, m3.y), this.getCartographicToPosition(n2, i3, s4, N2).applyMatrix4(P2), p3.y = N2.y, this.getCartographicToPosition(n2, l5, s4, N2).applyMatrix4(P2), p3.y = Math.min(N2.y, p3.y), this.getCartographicToPosition(c4, l5, s4, N2).applyMatrix4(P2), m3.z = N2.z, this.getCartographicToPosition(n2, i3, o4, N2).applyMatrix4(P2), p3.z = N2.z, this.getCartographicToPosition(r2, i3, o4, N2).applyMatrix4(P2), p3.z = Math.min(N2.z, p3.z)) : (this.getCartographicToPosition(f3, l5, s4, M2), M2.z = 0, M2.length() < 1e-10 ? M2.set(1, 0, 0) : M2.normalize(), Et.set(0, 0, 1), Tt.crossVectors(M2, Et).normalize(), t2.makeBasis(Tt, Et, M2), P2.copy(t2).invert(), this.getCartographicToPosition(f3, l5 + wt, s4, N2).applyMatrix4(P2), m3.x = Math.abs(N2.x), p3.x = -m3.x, this.getCartographicToPosition(r2, 0, d4 ? o4 : s4, N2).applyMatrix4(P2), m3.y = N2.y, this.getCartographicToPosition(n2, 0, u5 ? o4 : s4, N2).applyMatrix4(P2), p3.y = N2.y, this.getCartographicToPosition(f3, l5, s4, N2).applyMatrix4(P2), m3.z = N2.z, this.getCartographicToPosition(f3, a3, s4, N2).applyMatrix4(P2), p3.z = N2.z), e.getCenter(N2), e.min.sub(N2).multiplyScalar(1.0000000000001), e.max.sub(N2).multiplyScalar(1.0000000000001), N2.applyMatrix4(t2), t2.setPosition(N2);
  }
  getBoundingSphere(e) {
    At(this.radius) && console.warn("EllipsoidRegion: Triaxial ellipsoids are not supported."), this.getBoundingBox(Dt, Ot), e.center.setFromMatrixPosition(Ot), e.radius = 0;
    let { latStart: t2, latEnd: n2, lonStart: r2, lonEnd: i3, heightStart: a3, heightEnd: o4 } = this, s4 = (t2 + n2) * 0.5, c4 = (r2 + i3) * 0.5, l5 = t2 > 0, u5 = n2 < 0, d4;
    d4 = l5 ? t2 : u5 ? n2 : 0, this.getCartographicToPosition(d4, r2, o4, N2), kt(N2, e), this.getCartographicToPosition(n2, r2, o4, N2), kt(N2, e), this.getCartographicToPosition(n2, c4, o4, N2), kt(N2, e), this.getCartographicToPosition(t2, r2, o4, N2), kt(N2, e), this.getCartographicToPosition(t2, c4, o4, N2), kt(N2, e), this.getCartographicToPosition(s4, c4, o4, N2), kt(N2, e), this.getCartographicToPosition(t2, r2, a3, N2), kt(N2, e), i3 - r2 > Ct && (this.getCartographicToPosition(d4, c4 + Ct, o4, N2), kt(N2, e)), e.radius = Math.sqrt(e.radius) * 1.0000000000001;
  }
};
var F2 = /* @__PURE__ */ new E2();
var I2 = /* @__PURE__ */ new E2();
var L2 = /* @__PURE__ */ new E2();
var Mt = /* @__PURE__ */ new E2();
var Nt = /* @__PURE__ */ new E2();
var Pt = class {
  constructor() {
    this.sphere = null, this.obb = null, this.region = null, this.regionObb = null;
  }
  intersectsRay(e) {
    let t2 = this.sphere, n2 = this.obb || this.regionObb;
    return !(t2 && !e.intersectsSphere(t2) || n2 && !n2.intersectsRay(e));
  }
  intersectRay(e, t2 = null) {
    let n2 = this.sphere, r2 = this.obb || this.regionObb, i3 = -Infinity, a3 = -Infinity;
    n2 && e.intersectSphere(n2, Mt) && (i3 = n2.containsPoint(e.origin) ? 0 : e.origin.distanceToSquared(Mt)), r2 && r2.intersectRay(e, Nt) && (a3 = r2.containsPoint(e.origin) ? 0 : e.origin.distanceToSquared(Nt));
    let o4 = Math.max(i3, a3);
    return o4 === -Infinity ? null : (e.at(Math.sqrt(o4), t2), t2);
  }
  distanceToPoint(e) {
    let t2 = this.sphere, n2 = this.obb || this.regionObb, r2 = -Infinity, i3 = -Infinity;
    return t2 && (r2 = Math.max(t2.distanceToPoint(e), 0)), n2 && (i3 = n2.distanceToPoint(e)), r2 > i3 ? r2 : i3;
  }
  intersectsFrustum(e) {
    let t2 = this.obb || this.regionObb, n2 = this.sphere;
    return n2 && !e.intersectsSphere(n2) || t2 && !t2.intersectsFrustum(e) ? false : !!(n2 || t2);
  }
  intersectsSphere(e) {
    let t2 = this.obb || this.regionObb, n2 = this.sphere;
    return n2 && !n2.intersectsSphere(e) || t2 && !t2.intersectsSphere(e) ? false : !!(n2 || t2);
  }
  intersectsOBB(e) {
    let t2 = this.obb || this.regionObb, n2 = this.sphere;
    return n2 && !e.intersectsSphere(n2) || t2 && !t2.intersectsOBB(e) ? false : !!(n2 || t2);
  }
  getOBB(e, t2) {
    let n2 = this.obb || this.regionObb;
    n2 ? (e.copy(n2.box), t2.copy(n2.transform)) : (this.getAABB(e), t2.identity());
  }
  getAABB(e) {
    if (this.sphere) this.sphere.getBoundingBox(e);
    else {
      let t2 = this.obb || this.regionObb;
      e.copy(t2.box).applyMatrix4(t2.transform);
    }
  }
  getSphere(e) {
    if (this.sphere) e.copy(this.sphere);
    else if (this.region) this.region.getBoundingSphere(e);
    else {
      let t2 = this.obb || this.regionObb;
      t2.box.getBoundingSphere(e), e.applyMatrix4(t2.transform);
    }
  }
  setObbData(e, t2) {
    let n2 = new St();
    F2.set(e[3], e[4], e[5]), I2.set(e[6], e[7], e[8]), L2.set(e[9], e[10], e[11]);
    let r2 = F2.length(), i3 = I2.length(), a3 = L2.length();
    F2.normalize(), I2.normalize(), L2.normalize(), r2 === 0 && F2.crossVectors(I2, L2), i3 === 0 && I2.crossVectors(F2, L2), a3 === 0 && L2.crossVectors(F2, I2), n2.transform.set(F2.x, I2.x, L2.x, e[0], F2.y, I2.y, L2.y, e[1], F2.z, I2.z, L2.z, e[2], 0, 0, 0, 1).premultiply(t2), n2.box.min.set(-r2, -i3, -a3), n2.box.max.set(r2, i3, a3), n2.update(), this.obb = n2;
  }
  setSphereData(e, t2, n2, r2, i3) {
    let a3 = new fe();
    a3.center.set(e, t2, n2), a3.radius = r2, a3.applyMatrix4(i3), this.sphere = a3;
  }
  setRegionData(e, t2, n2, r2, i3, a3, o4) {
    let s4 = new jt(...e.radius, n2, i3, t2, r2, a3, o4), c4 = new St();
    s4.getBoundingBox(c4.box, c4.transform), c4.update(), this.region = s4, this.regionObb = c4;
  }
};
var Ft = /* @__PURE__ */ new te2();
function It(e, t2, n2, r2) {
  let i3 = Ft.set(e.normal.x, e.normal.y, e.normal.z, t2.normal.x, t2.normal.y, t2.normal.z, n2.normal.x, n2.normal.y, n2.normal.z);
  return r2.set(-e.constant, -t2.constant, -n2.constant), r2.applyMatrix3(i3.invert()), r2;
}
var Lt = class extends _2 {
  constructor() {
    super(), this.points = Array(8).fill().map(() => new E2());
  }
  setFromProjectionMatrix(...e) {
    return super.setFromProjectionMatrix(...e), this.calculateFrustumPoints(), this;
  }
  calculateFrustumPoints() {
    let { planes: e, points: t2 } = this;
    [
      [
        e[0],
        e[3],
        e[4]
      ],
      [
        e[1],
        e[3],
        e[4]
      ],
      [
        e[0],
        e[2],
        e[4]
      ],
      [
        e[1],
        e[2],
        e[4]
      ],
      [
        e[0],
        e[3],
        e[5]
      ],
      [
        e[1],
        e[3],
        e[5]
      ],
      [
        e[0],
        e[2],
        e[5]
      ],
      [
        e[1],
        e[2],
        e[5]
      ]
    ].forEach((e2, n2) => {
      It(e2[0], e2[1], e2[2], t2[n2]);
    });
  }
};
var zt = 0;
function Bt(e, t2, n2, r2) {
  try {
    return ge2.getByteLength(e, t2, n2, r2);
  } catch {
    return zt;
  }
}
function Vt(e) {
  if (!e) return 0;
  if (e.isExternalTexture) return e.userData?.byteLength ?? zt;
  let { format: t2, type: n2, image: r2, mipmaps: i3 } = e;
  if (e.isCompressedTexture && Array.isArray(i3) && i3.length > 0) {
    let e2 = 0;
    for (let r3 of i3) r3?.data?.byteLength ? e2 += r3.data.byteLength : e2 += Bt(r3.width, r3.height, t2, n2);
    return e2;
  }
  if (!r2) return zt;
  let a3 = Bt(r2.width, r2.height, t2, n2);
  return a3 *= e.generateMipmaps ? 4 / 3 : 1, a3;
}
var Ut = /^(?!data:|blob:).*\.(png|jpe?g|webp|avif|gif|bmp)([?#].*)?$/i;
function Wt(e) {
  try {
    let t2 = typeof location < "u" ? location.href : void 0;
    return new URL(e, t2).href;
  } catch {
    return e;
  }
}
function Gt() {
  if (typeof createImageBitmap > "u") return false;
  if (typeof navigator < "u") {
    let { userAgent: e } = navigator, t2 = e.match(/Version\/(\d+)/);
    if (/^((?!chrome|android).)*safari/i.test(e) && t2 && parseInt(t2[1], 10) < 17) return false;
    let n2 = e.match(/Firefox\/([0-9]+)\./);
    if (n2 && parseInt(n2[1], 10) < 98) return false;
  }
  return true;
}
var Kt = class extends b2 {
  constructor(e, t2) {
    super(e), this.cache = t2, this.imageLoader = Gt() ? new y2(e) : new he2(e);
  }
  load(e, t2, n2, r2) {
    let { imageLoader: i3 } = this;
    i3.setRequestHeader(this.requestHeader), i3.setCrossOrigin(this.crossOrigin), this.cache.load(e, i3, t2, r2);
  }
};
var qt = class {
  constructor() {
    this.cache = /* @__PURE__ */ new Map(), this.sources = /* @__PURE__ */ new WeakMap(), this.activeParses = 0, this.unused = /* @__PURE__ */ new Set();
  }
  beginParse() {
    this.activeParses++;
  }
  endParse() {
    this.activeParses--, this.disposeUnused();
  }
  load(e, t2, n2, r2) {
    e = Wt(e);
    let i3 = this.cache.get(e);
    i3 || (i3 = {
      url: e,
      locked: /* @__PURE__ */ new Set(),
      promise: null
    }, i3.promise = t2.loadAsync(e).then((e2) => {
      let t3 = e2.isTexture ? e2 : new me2(e2);
      return this.sources.set(t3.source, i3), t3;
    }), this.cache.set(e, i3), this.unused.add(i3)), i3.promise.then((e2) => n2(e2.clone())).catch((t3) => {
      this.cache.get(e) === i3 && (this.cache.delete(e), this.unused.delete(i3)), r2(t3);
    });
  }
  lockTexture(e) {
    let t2 = this.sources.get(e.source);
    t2 && (t2.locked.add(e), this.unused.delete(t2));
  }
  releaseTexture(e) {
    let t2 = this.sources.get(e.source);
    return !t2 || (t2.locked.delete(e), t2.locked.size === 0 && (this.unused.add(t2), this.disposeUnused()), false);
  }
  disposeUnused() {
    this.activeParses === 0 && (this.unused.forEach((e) => {
      this.cache.get(e.url) === e && this.cache.delete(e.url), e.promise.then((e2) => {
        e2.image instanceof ImageBitmap && e2.image.close(), e2.dispose();
      }).catch(() => {
      });
    }), this.unused.clear());
  }
};
var Jt = /* @__PURE__ */ Symbol("INITIAL_FRUSTUM_CULLED");
var Yt = /* @__PURE__ */ new C2();
var Xt = /* @__PURE__ */ new E2();
var Zt = /* @__PURE__ */ new T2();
var Qt = /* @__PURE__ */ new E2(1, 0, 0);
var $t = /* @__PURE__ */ new E2(0, 1, 0);
var en = () => null;
var tn = /* @__PURE__ */ new qt();
var nn = (e) => {
  e.dispose();
};
var rn = (e) => {
  tn.releaseTexture(e) && e.image instanceof ImageBitmap && e.image.close(), e.dispose();
};
function an(e, t2) {
  e.traverse((e2) => {
    e2.frustumCulled = e2[Jt] && t2;
  });
}
var on = class extends ve {
  get autoDisableRendererCulling() {
    return this._autoDisableRendererCulling;
  }
  set autoDisableRendererCulling(e) {
    this._autoDisableRendererCulling !== e && (super._autoDisableRendererCulling = e, this.forEachLoadedModel((t2) => {
      an(t2, !e);
    }));
  }
  constructor(...e) {
    super(...e), this.accelerateRaycast = true, this.group = new mt(this), this.ellipsoid = Ze.clone(), this.surface = this.ellipsoid, this.cameras = [], this.cameraMap = /* @__PURE__ */ new Map(), this.cameraInfo = [], this._upRotationMatrix = new C2(), this._autoDisableRendererCulling = true, this.manager = new x2(), this._sharedImageLoader = new Kt(this.manager, tn), this.manager.addHandler(Ut, this._sharedImageLoader), this._listeners = {};
  }
  addEventListener(e, t2) {
    g.prototype.addEventListener.call(this, e, t2);
  }
  hasEventListener(e, t2) {
    return g.prototype.hasEventListener.call(this, e, t2);
  }
  removeEventListener(e, t2) {
    g.prototype.removeEventListener.call(this, e, t2);
  }
  dispatchEvent(e) {
    g.prototype.dispatchEvent.call(this, e);
  }
  getBoundingBox(e) {
    if (!this.root) return false;
    let t2 = this.root.engineData.boundingVolume;
    return t2 ? (t2.getAABB(e), true) : false;
  }
  getOrientedBoundingBox(e, t2) {
    if (!this.root) return false;
    let n2 = this.root.engineData.boundingVolume;
    return n2 ? (n2.getOBB(e, t2), true) : false;
  }
  getBoundingSphere(e) {
    if (!this.root) return false;
    let t2 = this.root.engineData.boundingVolume;
    return t2 ? (t2.getSphere(e), true) : false;
  }
  forEachLoadedModel(e) {
    this.traverse((t2) => {
      let n2 = t2.engineData && t2.engineData.scene;
      n2 && e(n2, t2);
    }, null, false);
  }
  raycast(e, t2) {
    if (this.root) {
      if (this.accelerateRaycast) vt(this, this.root, e, t2);
      else {
        let n2 = e.firstHitOnly ? [] : t2;
        for (let t3 of this.activeTiles) {
          let { scene: r2 } = t3.engineData;
          this.invokeOnePlugin((i3) => i3.raycastTile && i3.raycastTile(t3, r2, e, n2)) || e.intersectObject(r2, true, n2);
        }
        e.firstHitOnly && n2.length > 0 && (n2.sort((e2, t3) => e2.distance - t3.distance), t2.push(n2[0]));
      }
      this.invokeAllPlugins((n2) => n2 !== this && n2.raycast && n2.raycast(e, t2));
    }
  }
  hasCamera(e) {
    return this.cameraMap.has(e);
  }
  setCamera(e) {
    let t2 = this.cameras, n2 = this.cameraMap;
    return !n2.has(e) && (n2.set(e, new T2()), t2.push(e), this.dispatchEvent({
      type: "add-camera",
      camera: e
    }), true);
  }
  setResolution(e, t2, n2) {
    let r2 = this.cameraMap;
    if (!r2.has(e)) return false;
    let i3 = t2.isVector2 ? t2.x : t2, a3 = t2.isVector2 ? t2.y : n2, o4 = r2.get(e);
    return (o4.width !== i3 || o4.height !== a3) && (o4.set(i3, a3), this.dispatchEvent({ type: "camera-resolution-change" })), true;
  }
  getResolution(e, t2) {
    let n2 = this.cameraMap.get(e);
    return n2 ? t2.copy(n2) : null;
  }
  setResolutionFromRenderer(e, t2) {
    return t2.getSize(Zt), this.setResolution(e, Zt.x, Zt.y);
  }
  deleteCamera(e) {
    let t2 = this.cameras, n2 = this.cameraMap;
    if (n2.has(e)) {
      let r2 = t2.indexOf(e);
      return t2.splice(r2, 1), n2.delete(e), this.dispatchEvent({
        type: "delete-camera",
        camera: e
      }), true;
    }
    return false;
  }
  loadRootTileset(...e) {
    return super.loadRootTileset(...e).then((e2) => {
      let { asset: t2, extensions: n2 = {} } = e2;
      switch ((t2 && t2.gltfUpAxis || "y").toLowerCase()) {
        case "x":
          this._upRotationMatrix.makeRotationAxis($t, -Math.PI / 2);
          break;
        case "y":
          this._upRotationMatrix.makeRotationAxis(Qt, Math.PI / 2);
      }
      if ("3DTILES_ellipsoid" in n2) {
        let e3 = n2["3DTILES_ellipsoid"], { ellipsoid: t3 } = this;
        t3.name = e3.body, e3.radii ? t3.radius.set(...e3.radii) : t3.radius.set(1, 1, 1);
      }
      return e2;
    });
  }
  prepareForTraversal() {
    let e = this.group, t2 = this.cameras, n2 = this.cameraMap, r2 = this.cameraInfo;
    for (; r2.length > t2.length; ) r2.pop();
    for (; r2.length < t2.length; ) r2.push({
      frustum: new Lt(),
      isOrthographic: false,
      sseDenominator: -1,
      position: new E2(),
      invScale: -1,
      pixelSize: 0
    });
    Xt.setFromMatrixScale(e.matrixWorldInverse), Math.abs(Math.max(Xt.x - Xt.y, Xt.x - Xt.z)) > 1e-6 && console.warn("ThreeTilesRenderer : Non uniform scale used for tile which may cause issues when calculating screen space error.");
    for (let i3 = 0, a3 = r2.length; i3 < a3; i3++) {
      let a4 = t2[i3], o4 = r2[i3], s4 = o4.frustum, c4 = o4.position, l5 = n2.get(a4);
      (l5.width === 0 || l5.height === 0) && console.warn("TilesRenderer: resolution for camera error calculation is not set.");
      let u5 = a4.projectionMatrix.elements;
      if (o4.isOrthographic = u5[15] === 1, o4.isOrthographic) {
        let e2 = 2 / u5[0], t3 = 2 / u5[5];
        o4.pixelSize = Math.max(t3 / l5.height, e2 / l5.width);
      } else o4.sseDenominator = 2 / u5[5] / l5.height;
      Yt.copy(e.matrixWorld), Yt.premultiply(a4.matrixWorldInverse), Yt.premultiply(a4.projectionMatrix), s4.setFromProjectionMatrix(Yt, a4.coordinateSystem, a4.reversedDepth), c4.set(0, 0, 0), c4.applyMatrix4(a4.matrixWorld), c4.applyMatrix4(e.matrixWorldInverse);
    }
  }
  update() {
    if (super.update(), this.cameras.length === 0 && this.root) {
      let e = false;
      this.invokeAllPlugins((t2) => e ||= !!(t2 !== this && t2.calculateTileViewError)), e === false && console.warn("TilesRenderer: no cameras defined. Cannot update 3d tiles.");
    }
  }
  preprocessNode(e, t2, n2 = null) {
    super.preprocessNode(e, t2, n2);
    let r2 = new C2();
    if (e.transform) {
      let t3 = e.transform;
      for (let e2 = 0; e2 < 16; e2++) r2.elements[e2] = t3[e2];
    }
    n2 && r2.premultiply(n2.engineData.transform);
    let i3 = new C2().copy(r2).invert(), a3 = new Pt();
    "sphere" in e.boundingVolume && a3.setSphereData(...e.boundingVolume.sphere, r2), "box" in e.boundingVolume && a3.setObbData(e.boundingVolume.box, r2), "region" in e.boundingVolume && a3.setRegionData(this.ellipsoid, ...e.boundingVolume.region), e.engineData.transform = r2, e.engineData.transformInverse = i3, e.engineData.boundingVolume = a3, e.toJSON = en;
  }
  async parseTile(e, t2, n2, r2, i3) {
    tn.beginParse();
    try {
      await this._parseTile(e, t2, n2, r2, i3);
    } finally {
      tn.endParse();
    }
  }
  async _parseTile(e, t2, n2, r2, a3) {
    let s4 = t2.engineData, c4 = R(r2), l5 = this.fetchOptions, u5 = l5.credentials === "include" && l5.mode === "cors" ? "use-credentials" : "anonymous", d4 = this._sharedImageLoader;
    d4.setRequestHeader(l5.headers || {}), d4.setCrossOrigin(u5);
    let f3 = this.manager, p3 = null, m3 = s4.transform, h3 = this._upRotationMatrix, g3 = (I(e) || n2).toLowerCase();
    switch (g3) {
      case "b3dm": {
        let t3 = new ye(f3);
        t3.workingPath = c4, t3.fetchOptions = l5, t3.adjustmentTransform.copy(h3), p3 = t3.parse(e);
        break;
      }
      case "pnts": {
        let t3 = new we2(f3);
        t3.workingPath = c4, t3.fetchOptions = l5, p3 = t3.parse(e);
        break;
      }
      case "i3dm": {
        let t3 = new dt(f3);
        t3.workingPath = c4, t3.fetchOptions = l5, t3.adjustmentTransform.copy(h3), t3.ellipsoid.copy(this.ellipsoid), p3 = t3.parse(e);
        break;
      }
      case "cmpt": {
        let t3 = new ft(f3);
        t3.workingPath = c4, t3.fetchOptions = l5, t3.adjustmentTransform.copy(h3), t3.ellipsoid.copy(this.ellipsoid), p3 = t3.parse(e).then((e2) => e2.scene);
        break;
      }
      case "gltf":
      case "glb": {
        let t3 = f3.getHandler("path.gltf") || f3.getHandler("path.glb") || new GLTFLoader(f3);
        t3.setWithCredentials(l5.credentials === "include"), t3.setRequestHeader(l5.headers || {}), t3.setCrossOrigin(u5);
        let n3 = t3.resourcePath || t3.path || c4;
        !/[\\/]$/.test(n3) && n3.length && (n3 += "/"), p3 = t3.parseAsync(e, n3).then((e2) => {
          e2.scene = e2.scene || new v2();
          let { scene: t4 } = e2;
          return t4.updateMatrix(), t4.matrix.multiply(h3).decompose(t4.position, t4.quaternion, t4.scale), t4.matrixAutoUpdate = false, e2;
        });
        break;
      }
      default:
        p3 = this.invokeOnePlugin((i3) => i3.parseToMesh && i3.parseToMesh(e, t2, n2, r2, a3));
    }
    let _4 = await p3;
    if (_4 === null) throw Error(`TilesRenderer: Content type "${g3}" not supported.`);
    let y5, ee4;
    _4.isObject3D ? (y5 = _4, ee4 = null) : (y5 = _4.scene, ee4 = _4), y5.matrixAutoUpdate && y5.updateMatrix(), y5.matrix.premultiply(m3), y5.matrix.decompose(y5.position, y5.quaternion, y5.scale), y5.matrixAutoUpdate = false, y5.matrixWorldNeedsUpdate = true, await this.invokeAllPlugins((e2) => e2.processTileModel && e2.processTileModel(y5, t2)), y5.traverse((e2) => {
      e2[Jt] = e2.frustumCulled, e2.userData.tile = t2;
    }), an(y5, !this.autoDisableRendererCulling);
    let { resourceTracker: b5 } = this, x5 = a3.aborted ? {} : t2, S5 = [];
    y5.traverse((e2) => {
      if (e2.geometry && b5.track(x5, e2.geometry, {
        label: "geometry",
        bytes: estimateBytesUsed(e2.geometry),
        dispose: nn
      }), e2.material) {
        let t4 = e2.material;
        b5.track(x5, t4, {
          label: "material",
          dispose: nn
        });
        for (let e3 in t4) {
          let n4 = t4[e3];
          n4 && n4.isTexture && S5.push(n4);
        }
      }
      let { meshFeatures: t3, structuralMetadata: n3 } = e2.userData;
      t3 && S5.push(...t3.textures.filter((e3) => e3)), n3 && S5.push(...n3.textures.filter((e3) => e3));
    });
    for (let e2 = 0, t3 = S5.length; e2 < t3; e2++) {
      let t4 = S5[e2];
      tn.lockTexture(t4), b5.track(x5, t4, {
        label: "texture",
        dispose: rn
      }), b5.track(x5, t4.source, {
        label: "texture",
        bytes: Vt(t4)
      });
    }
    a3.aborted ? b5.releaseAll(x5) : (s4.scene = y5, s4.metadata = ee4);
  }
  disposeTile(e) {
    super.disposeTile(e);
    let t2 = e.engineData;
    if (t2.scene) {
      let e2 = t2.scene.parent;
      e2 && e2.remove(t2.scene), t2.scene = null, t2.metadata = null;
    }
  }
  setTileActive(e, t2) {
    super.setTileActive(e, t2);
    let n2 = e.engineData.scene;
    n2 && (t2 ? (n2.parent = this.group, n2.updateMatrixWorld(true)) : this.visibleTiles.has(e) || (n2.parent = null));
  }
  setTileVisible(e, t2) {
    let n2 = e.engineData.scene, { activeTiles: r2, group: i3 } = this;
    n2 && (t2 ? i3.add(n2) : (i3.remove(n2), r2.has(e) && (n2.parent = i3))), super.setTileVisible(e, t2);
  }
  calculateTileViewError(e, t2) {
    let n2 = e.engineData, r2 = this.cameras, i3 = this.cameraInfo, a3 = n2.boundingVolume, o4 = false, s4 = 0, c4 = Infinity, l5 = 0, u5 = Infinity;
    for (let t3 = 0, n3 = r2.length; t3 < n3; t3++) {
      let n4 = i3[t3], r3, d4;
      if (n4.isOrthographic) {
        let t4 = n4.pixelSize;
        r3 = e.geometricError / t4, d4 = Infinity;
      } else {
        let t4 = n4.sseDenominator;
        d4 = a3.distanceToPoint(n4.position), r3 = d4 === 0 ? Infinity : e.geometricError / (d4 * t4);
      }
      let f3 = i3[t3].frustum;
      a3.intersectsFrustum(f3) && (o4 = true, s4 = Math.max(s4, r3), c4 = Math.min(c4, d4)), l5 = Math.max(l5, r3), u5 = Math.min(u5, d4);
    }
    o4 ? (t2.inView = true, t2.error = s4, t2.distanceFromCamera = c4) : (t2.inView = false, t2.error = l5, t2.distanceFromCamera = u5);
  }
  dispose() {
    super.dispose(), this.group.removeFromParent();
  }
};

// node_modules/3d-tiles-renderer/build/plugins-DA5b54_J.js
var i2 = class {
  constructor(e = {}) {
    let { apiToken: t2, autoRefreshToken: n2 = false } = e;
    this.apiToken = t2, this.autoRefreshToken = n2, this.authURL = null, this._tokenRefreshPromise = null, this._bearerToken = null, this._bearerHostname = null;
  }
  async fetch(e, t2) {
    await this._tokenRefreshPromise;
    let n2 = { ...t2 }, r2 = this._bearerHostname !== null && new URL(e).host === this._bearerHostname;
    r2 && (n2.headers = {
      ...n2.headers,
      Authorization: this._bearerToken
    });
    let i3 = await fetch(e, n2);
    return r2 && i3.status >= 400 && i3.status <= 499 && this.autoRefreshToken ? (await this.refreshToken(t2), n2.headers.Authorization = this._bearerToken, fetch(e, n2)) : i3;
  }
  refreshToken(e) {
    if (this._tokenRefreshPromise === null) {
      let t2 = new URL(this.authURL);
      t2.searchParams.set("access_token", this.apiToken), this._tokenRefreshPromise = fetch(t2, e).then((e2) => {
        if (!e2.ok) throw Error(`CesiumIonAuthPlugin: Failed to load data with error code ${e2.status}`);
        return e2.json();
      }).then((e2) => (e2.accessToken && e2.url && (this._bearerToken = `Bearer ${e2.accessToken}`, this._bearerHostname = new URL(e2.url).host), this._tokenRefreshPromise = null, e2));
    }
    return this._tokenRefreshPromise;
  }
};
var a2 = "https://tile.googleapis.com/v1/createSession";
var o2 = class {
  get isMapTilesSession() {
    return this.authURL === a2;
  }
  constructor(e = {}) {
    let { apiToken: t2, sessionOptions: n2 = null, autoRefreshToken: r2 = false } = e;
    this.apiToken = t2, this.autoRefreshToken = r2, this.authURL = a2, this.sessionToken = null, this.sessionOptions = n2, this._tokenRefreshPromise = null, this._authHostname = null;
  }
  async fetch(e, t2) {
    this.sessionToken === null && this.isMapTilesSession && this.refreshToken(t2), await this._tokenRefreshPromise, this._authHostname === null && (this._authHostname = new URL(this.authURL).host);
    let n2 = new URL(e), r2 = n2.host === this._authHostname;
    r2 && (n2.searchParams.set("key", this.apiToken), this.sessionToken && n2.searchParams.set("session", this.sessionToken));
    let i3 = await fetch(n2, t2);
    return r2 && i3.status >= 400 && i3.status <= 499 && this.autoRefreshToken && (await this.refreshToken(t2), this.sessionToken && n2.searchParams.set("session", this.sessionToken), i3 = await fetch(n2, t2)), this.sessionToken === null && !this.isMapTilesSession ? i3.json().then((e2) => (this.sessionToken = s2(e2), e2)) : i3;
  }
  refreshToken(e) {
    if (this._tokenRefreshPromise === null) {
      let t2 = new URL(this.authURL);
      t2.searchParams.set("key", this.apiToken);
      let n2 = { ...e };
      this.isMapTilesSession && (n2.method = "POST", n2.body = JSON.stringify(this.sessionOptions), n2.headers = n2.headers || {}, n2.headers = {
        ...n2.headers,
        "Content-Type": "application/json"
      }), this._tokenRefreshPromise = fetch(t2, n2).then((e2) => {
        if (!e2.ok) throw Error(`GoogleCloudAuth: Failed to load data with error code ${e2.status}`);
        return e2.json();
      }).then((e2) => (this.sessionToken = s2(e2), this._tokenRefreshPromise = null, e2));
    }
    return this._tokenRefreshPromise;
  }
};
function s2(t2) {
  if ("session" in t2) return t2.session;
  {
    let n2 = null, r2 = t2.root;
    return k(r2, (e) => {
      if (e.content && e.content.uri) {
        let [, t3] = e.content.uri.split("?");
        return n2 = new URLSearchParams(t3).get("session"), true;
      }
      return false;
    }), n2;
  }
}
var c2 = class {
  constructor() {
    this.creditsCount = {};
  }
  _adjustAttributions(e, t2) {
    let n2 = this.creditsCount, r2 = e.split(/;/g);
    for (let e2 = 0, i3 = r2.length; e2 < i3; e2++) {
      let i4 = r2[e2];
      i4 in n2 || (n2[i4] = 0), n2[i4] += t2 ? 1 : -1, n2[i4] <= 0 && delete n2[i4];
    }
  }
  addAttributions(e) {
    this._adjustAttributions(e, true);
  }
  removeAttributions(e) {
    this._adjustAttributions(e, false);
  }
  toString() {
    return Object.entries(this.creditsCount).sort((e, t2) => {
      let n2 = e[1];
      return t2[1] - n2;
    }).map((e) => e[0]).join("; ");
  }
};
var l3 = "https://tile.googleapis.com/v1/3dtiles/root.json";
var u3 = class {
  constructor({ apiToken: e, sessionOptions: t2 = null, autoRefreshToken: n2 = false, logoUrl: r2 = null, useRecommendedSettings: i3 = true }) {
    this.name = "GOOGLE_CLOUD_AUTH_PLUGIN", this.apiToken = e, this.useRecommendedSettings = i3, this.logoUrl = r2, this.auth = new o2({
      apiToken: e,
      autoRefreshToken: n2,
      sessionOptions: t2
    }), this.tiles = null, this._visibilityChangeCallback = null, this._attributionsManager = new c2(), this._logoAttribution = {
      value: "",
      type: "image",
      collapsible: false
    }, this._attribution = {
      value: "",
      type: "string",
      collapsible: true
    };
  }
  init(e) {
    let { useRecommendedSettings: t2, auth: n2 } = this;
    e.resetFailedTiles(), e.rootURL ??= l3, n2.sessionOptions || (n2.authURL = e.rootURL), t2 && !n2.isMapTilesSession && (e.errorTarget = 20), this.tiles = e, this._visibilityChangeCallback = ({ tile: e2, visible: t3 }) => {
      let n3 = e2.engineData.metadata?.asset?.copyright || "";
      t3 ? this._attributionsManager.addAttributions(n3) : this._attributionsManager.removeAttributions(n3);
    }, e.addEventListener("tile-visibility-change", this._visibilityChangeCallback);
  }
  getAttributions(e) {
    this.tiles.visibleTiles.size > 0 && (this.logoUrl && (this._logoAttribution.value = this.logoUrl, e.push(this._logoAttribution)), this._attribution.value = this._attributionsManager.toString(), e.push(this._attribution));
  }
  dispose() {
    this.tiles.removeEventListener("tile-visibility-change", this._visibilityChangeCallback);
  }
  async fetchData(e, t2) {
    return this.auth.fetch(e, t2);
  }
};
var d2 = class {
  get apiToken() {
    return this.auth.apiToken;
  }
  set apiToken(e) {
    this.auth.apiToken = e;
  }
  get autoRefreshToken() {
    return this.auth.autoRefreshToken;
  }
  set autoRefreshToken(e) {
    this.auth.autoRefreshToken = e;
  }
  constructor(e = {}) {
    let { apiToken: t2, assetId: n2 = null, autoRefreshToken: r2 = false, useRecommendedSettings: a3 = true, assetTypeHandler: o4 = (e2, t3, n3) => {
      console.warn(`CesiumIonAuthPlugin: Cesium Ion asset type "${e2}" unhandled.`);
    } } = e;
    this.name = "CESIUM_ION_AUTH_PLUGIN", this.auth = new i2({
      apiToken: t2,
      autoRefreshToken: r2
    }), this.assetId = n2, this.autoRefreshToken = r2, this.useRecommendedSettings = a3, this.assetTypeHandler = o4, this.tiles = null, this._tileSetVersion = -1, this._attributions = [];
  }
  init(e) {
    this.assetId !== null && (e.rootURL = `https://api.cesium.com/v1/assets/${this.assetId}/endpoint`), this.tiles = e, this.auth.authURL = e.rootURL, e.resetFailedTiles();
  }
  loadRootTileset() {
    return this.auth.refreshToken().then((e) => (this._initializeFromAsset(e), this.tiles.invokeOnePlugin((e2) => e2 !== this && e2.loadRootTileset && e2.loadRootTileset()))).catch((e) => {
      this.tiles.dispatchEvent({
        type: "load-error",
        tile: null,
        error: e,
        url: this.auth.authURL
      });
    });
  }
  preprocessURL(e) {
    return e = new URL(e), /^http/.test(e.protocol) && this._tileSetVersion != -1 && e.searchParams.set("v", this._tileSetVersion), e.toString();
  }
  fetchData(e, t2) {
    return this.tiles.getPluginByName("GOOGLE_CLOUD_AUTH_PLUGIN") === null ? this.auth.fetch(e, t2) : null;
  }
  getAttributions(e) {
    this.tiles.visibleTiles.size > 0 && e.push(...this._attributions);
  }
  _initializeFromAsset(e) {
    let t2 = this.tiles;
    if ("externalType" in e) {
      let n2 = new URL(e.options.url);
      t2.rootURL = e.options.url, t2.registerPlugin(new u3({
        apiToken: n2.searchParams.get("key"),
        autoRefreshToken: this.autoRefreshToken,
        useRecommendedSettings: this.useRecommendedSettings
      }));
    } else {
      e.type !== "3DTILES" && this.assetTypeHandler(e.type, t2, e), t2.rootURL = e.url;
      let n2 = new URL(e.url);
      n2.searchParams.has("v") && this._tileSetVersion === -1 && (this._tileSetVersion = n2.searchParams.get("v")), e.attributions && (this._attributions = e.attributions.map((e2) => ({
        value: e2.html,
        type: "html",
        collapsible: e2.collapsible
      })));
    }
  }
};
var b3 = (e, t2, n2) => Math.max(t2, Math.min(n2, e));
var x3 = class {
  constructor() {
    this.duration = 250, this.fadeCount = 0, this._lastTick = -1, this._fadeState = /* @__PURE__ */ new Map(), this.onFadeComplete = null, this.onFadeStart = null, this.onFadeSetComplete = null, this.onFadeSetStart = null;
  }
  deleteObject(e) {
    e && this.completeFade(e);
  }
  guaranteeState(e) {
    let t2 = this._fadeState;
    return !t2.has(e) && (t2.set(e, {
      fadeInTarget: 0,
      fadeOutTarget: 0,
      fadeIn: 0,
      fadeOut: 0
    }), true);
  }
  completeFade(e) {
    let t2 = this._fadeState;
    if (!t2.has(e)) return;
    let n2 = t2.get(e).fadeOutTarget === 0;
    t2.delete(e), this.fadeCount--, this.onFadeComplete && this.onFadeComplete(e, n2), this.fadeCount === 0 && this.onFadeSetComplete && this.onFadeSetComplete();
  }
  completeAllFades() {
    this._fadeState.forEach((e, t2) => {
      this.completeFade(t2);
    });
  }
  forEachObject(e) {
    this._fadeState.forEach((t2, n2) => {
      e(n2, t2);
    });
  }
  fadeIn(e) {
    let t2 = this.guaranteeState(e), n2 = this._fadeState.get(e);
    n2.fadeInTarget = 1, n2.fadeOutTarget = 0, n2.fadeOut = 0, t2 && (this.fadeCount++, this.fadeCount === 1 && this.onFadeSetStart && this.onFadeSetStart(), this.onFadeStart && this.onFadeStart(e));
  }
  fadeOut(e) {
    let t2 = this.guaranteeState(e), n2 = this._fadeState.get(e);
    n2.fadeOutTarget = 1, t2 && (n2.fadeInTarget = 1, n2.fadeIn = 1, this.fadeCount++, this.fadeCount === 1 && this.onFadeSetStart && this.onFadeSetStart(), this.onFadeStart && this.onFadeStart(e));
  }
  isFading(e) {
    return this._fadeState.has(e);
  }
  isFadingOut(e) {
    let t2 = this._fadeState.get(e);
    return t2 && t2.fadeOutTarget === 1;
  }
  update() {
    let e = globalThis.performance.now();
    this._lastTick === -1 && (this._lastTick = e);
    let t2 = this.duration === 0 ? 1 : b3((e - this._lastTick) / this.duration, 0, 1);
    this._lastTick = e, this._fadeState.forEach((e2, n2) => {
      let { fadeOutTarget: r2, fadeInTarget: i3 } = e2, { fadeOut: a3, fadeIn: o4 } = e2, s4 = Math.sign(i3 - o4);
      o4 = b3(o4 + s4 * t2, 0, 1);
      let c4 = Math.sign(r2 - a3);
      a3 = b3(a3 + c4 * t2, 0, 1), e2.fadeIn = o4, e2.fadeOut = a3, (a3 === r2 && o4 === i3 || r2 === 1 && a3 >= o4) && this.completeFade(n2);
    });
  }
};
var S3 = /* @__PURE__ */ Symbol("HAS_POPPED_IN");
function C3(e) {
  let t2 = e;
  for (; t2; ) {
    if (t2.traversal.wasSetActive) return t2.traversal.wasInFrustum;
    t2 = t2.parent;
  }
  return false;
}
var w3 = class {
  get fadeDuration() {
    return this._fadeManager.duration;
  }
  set fadeDuration(e) {
    this._fadeManager.duration = Number(e);
  }
  get fadingTiles() {
    return this._fadeManager.fadeCount;
  }
  constructor(e) {
    e = {
      maximumFadeOutTiles: 50,
      fadeRootTiles: false,
      fadeDuration: 250,
      ...e
    }, this.name = "FADE_TILES_PLUGIN", this.priority = -2, this.tiles = null, this.maximumFadeOutTiles = e.maximumFadeOutTiles, this.fadeRootTiles = e.fadeRootTiles, this._quickFadeTiles = /* @__PURE__ */ new Set(), this._fadeManager = new x3(), this._fadingOutCount = 0, this._fadingBefore = 0, this.fadeDuration = e.fadeDuration;
  }
  init(e) {
    this.tiles = e, this._onLoadModel = ({ scene: e2, tile: t3 }) => {
      this.prepareTileScene(e2, t3);
    }, this._onDisposeModel = ({ tile: t3, scene: n2 }) => {
      e.visibleTiles.has(t3) && t3.parent && this._quickFadeTiles.add(t3.parent), this._fadeManager.deleteObject(t3), this.releaseTileScene(n2, t3);
    }, this._onUpdateBefore = () => {
      this._fadingBefore = this._fadeManager.fadeCount;
    }, this._onUpdateAfter = () => this._updateAfter(), e.addEventListener("load-model", this._onLoadModel), e.addEventListener("dispose-model", this._onDisposeModel), e.addEventListener("update-before", this._onUpdateBefore), e.addEventListener("update-after", this._onUpdateAfter);
    let t2 = this._fadeManager;
    t2.onFadeSetStart = () => {
      e.dispatchEvent({ type: "fade-start" }), e.dispatchEvent({ type: "needs-render" });
    }, t2.onFadeSetComplete = () => {
      e.dispatchEvent({ type: "fade-end" }), e.dispatchEvent({ type: "needs-render" });
    }, t2.onFadeComplete = (t3, n2) => {
      this.resetFadeState(t3, n2), n2 || (e.invokeOnePlugin((e2) => e2 !== this && e2.setTileVisible && e2.setTileVisible(t3, false)), this._fadingOutCount--);
    }, this._forEachLoadedModel((e2, t3) => this.prepareTileScene(e2, t3));
  }
  _updateAfter() {
    let e = this._fadeManager, t2 = this.tiles;
    e.update();
    let n2 = e.fadeCount;
    this._fadingBefore !== 0 && n2 !== 0 && (t2.dispatchEvent({ type: "fade-change" }), t2.dispatchEvent({ type: "needs-render" }));
    let r2 = this.maximumFadeOutTiles < this._fadingOutCount, i3 = this.updateCameraState(r2);
    r2 && i3 && e.completeAllFades(), e.forEachObject((e2, { fadeIn: n3, fadeOut: r3 }) => {
      t2.markTileUsed(e2), this.setFadeState(e2, n3, r3);
    });
  }
  setTileVisible(e, t2) {
    let n2 = this._fadeManager, r2 = n2.isFading(e);
    return C3(e) ? (n2.isFadingOut(e) && this._fadingOutCount--, t2 ? e.internal.depthFromRenderedParent === 1 ? ((e[S3] || this.fadeRootTiles) && n2.fadeIn(e), e[S3] = true) : n2.fadeIn(e) : (this._fadingOutCount++, n2.fadeOut(e)), this._quickFadeTiles.has(e) && (n2.completeFade(e), this._quickFadeTiles.delete(e)), r2 ? true : !t2 && n2.isFading(e)) : (r2 && n2.completeFade(e), false);
  }
  dispose() {
    let e = this.tiles;
    this._fadeManager.completeAllFades(), e.removeEventListener("load-model", this._onLoadModel), e.removeEventListener("dispose-model", this._onDisposeModel), e.removeEventListener("update-before", this._onUpdateBefore), e.removeEventListener("update-after", this._onUpdateAfter), this._forEachLoadedModel((e2, t2) => {
      this._fadeManager.deleteObject(t2), this.releaseTileScene(e2, t2);
    }), this._fadeManager.onFadeSetStart = null, this._fadeManager.onFadeSetComplete = null, this._fadeManager.onFadeComplete = null, this._quickFadeTiles.clear(), this.tiles = null;
  }
  _forEachLoadedModel(e) {
    this.tiles.traverse((t2) => {
      let n2 = t2.engineData?.scene;
      return n2 && e(n2, t2), false;
    }, null, false);
  }
  prepareTileScene() {
    throw Error("TilesFadePluginBase: prepareTileScene must be implemented.");
  }
  releaseTileScene() {
    throw Error("TilesFadePluginBase: releaseTileScene must be implemented.");
  }
  setFadeState() {
    throw Error("TilesFadePluginBase: setFadeState must be implemented.");
  }
  resetFadeState() {
    throw Error("TilesFadePluginBase: resetFadeState must be implemented.");
  }
  updateCameraState() {
    throw Error("TilesFadePluginBase: updateCameraState must be implemented.");
  }
};

// node_modules/3d-tiles-renderer/build/plugins-Ch6kIg5v.js
import { BatchedMesh as o3, Box2 as s3, Box3 as c3, Box3Helper as l4, BoxGeometry as u4, BufferAttribute as d3, BufferGeometry as f2, CanvasTexture as p2, Color as m2, CustomBlending as h2, DataTexture as g2, DefaultLoadingManager as _3, DoubleSide as v4, EventDispatcher as y4, ExtrudeGeometry as b4, FileLoader as x4, FloatType as S4, Frustum as C4, GreaterDepth as w4, Group as T3, LineBasicMaterial as E4, LineSegments as D3, LinearFilter as O3, LinearMipMapLinearFilter as ee3, LoaderUtils as k3, MathUtils as A3, Matrix2 as j3, Matrix3 as te3, Matrix4 as M3, Mesh as ne3, MeshBasicMaterial as N3, MeshLambertMaterial as re3, MeshStandardMaterial as ie3, MirroredRepeatWrapping as ae3, NearestFilter as oe3, OneFactor as se3, Path as ce3, PlaneGeometry as le3, Points as ue3, PointsMaterial as de2, Quaternion as fe2, REVISION as pe3, RGBAIntegerFormat as me3, RGFormat as he3, Ray as ge3, Raycaster as _e2, RedFormat as ve2, RepeatWrapping as ye2, SRGBColorSpace as be3, ShaderMaterial as xe3, Shape as Se3, ShapeUtils as Ce3, Source as we3, Sphere as P3, SphereGeometry as Te3, Texture as Ee, TextureUtils as De2, Triangle as Oe, UnsignedByteType as ke2, Vector2 as F3, Vector3 as I3, Vector4 as Ae, WebGLArrayRenderTarget as je, WebGLRenderTarget as Me2, WebGLRenderer as Ne, ZeroFactor as Pe } from "three";

// node_modules/three/examples/jsm/postprocessing/Pass.js
import {
  BufferGeometry as BufferGeometry3,
  Float32BufferAttribute as Float32BufferAttribute2,
  OrthographicCamera as OrthographicCamera2,
  Mesh as Mesh2
} from "three";
var _camera = new OrthographicCamera2(-1, 1, 1, -1, 0, 1);
var FullscreenTriangleGeometry = class extends BufferGeometry3 {
  constructor() {
    super();
    this.setAttribute("position", new Float32BufferAttribute2([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3));
    this.setAttribute("uv", new Float32BufferAttribute2([0, 2, 0, 0, 2, 0], 2));
  }
};
var _geometry = new FullscreenTriangleGeometry();
var FullScreenQuad = class {
  constructor(material) {
    this._mesh = new Mesh2(_geometry, material);
  }
  dispose() {
    this._mesh.geometry.dispose();
  }
  render(renderer) {
    renderer.render(this._mesh, _camera);
  }
  get material() {
    return this._mesh.material;
  }
  set material(value) {
    this._mesh.material = value;
  }
};

// node_modules/3d-tiles-renderer/build/plugins-Ch6kIg5v.js
var $e2 = 1.340264;
var et2 = -0.081106;
var tt2 = 893e-6;
var nt2 = 3796e-6;
var rt2 = Math.sqrt(3) / 2;
function ot2(e, t2, n2) {
  let r2 = Math.asin(rt2 * Math.sin(t2)), i3 = r2 * r2, a3 = i3 * i3 * i3;
  return n2[0] = e * Math.cos(r2) / (rt2 * ($e2 + 3 * et2 * i3 + a3 * (7 * tt2 + 9 * nt2 * i3))), n2[1] = r2 * ($e2 + et2 * i3 + a3 * (tt2 + nt2 * i3)), n2;
}
var ct2 = ot2(Math.PI, 0, [0, 0])[0];
var lt2 = ot2(0, Math.PI / 2, [0, 0])[1];
var on2 = Object.freeze({
  fill: "#cccccc",
  stroke: "transparent",
  strokeWidth: 1,
  radius: 2,
  order: 0,
  visible: true
});
var wn = /* @__PURE__ */ new l();
wn.maxJobs = 10, wn.priorityCallback = (e, t2) => {
  let n2 = e.tile, r2 = t2.tile, i3 = n2.internal.renderer, a3 = r2.internal.renderer, o4 = i3.visibleTiles.has(n2);
  return o4 === a3.visibleTiles.has(r2) ? j(n2, r2) : o4 ? 1 : -1;
};
function G(e, t2, n2) {
  return e && t2 in e ? e[t2] : n2;
}
function yr(e, t2) {
  return Array.isArray(e) ? e[t2] : e;
}
function br(e) {
  return e !== "BOOLEAN" && e !== "STRING" && e !== "ENUM";
}
function xr(e) {
  return /^FLOAT/.test(e);
}
function Sr(e) {
  return /^VEC/.test(e);
}
function Cr(e) {
  return /^MAT/.test(e);
}
function wr(e, t2, n2, r2 = null) {
  return Cr(n2) || Sr(n2) ? r2.fromArray(e, t2) : e[t2];
}
function Tr(e) {
  let { type: t2, componentType: n2 } = e;
  switch (t2) {
    case "SCALAR":
      return n2 === "INT64" ? 0n : 0;
    case "VEC2":
      return new F3();
    case "VEC3":
      return new I3();
    case "VEC4":
      return new Ae();
    case "MAT2":
      return new j3();
    case "MAT3":
      return new te3();
    case "MAT4":
      return new M3();
    case "BOOLEAN":
      return false;
    case "STRING":
      return "";
    case "ENUM":
      return 0;
  }
}
function Er(e, t2) {
  if (t2 == null) return false;
  switch (e) {
    case "SCALAR":
      return typeof t2 == "number" || typeof t2 == "bigint";
    case "VEC2":
      return t2.isVector2;
    case "VEC3":
      return t2.isVector3;
    case "VEC4":
      return t2.isVector4;
    case "MAT2":
      return t2.isMatrix2;
    case "MAT3":
      return t2.isMatrix3;
    case "MAT4":
      return t2.isMatrix4;
    case "BOOLEAN":
      return typeof t2 == "boolean";
    case "STRING":
      return typeof t2 == "string";
    case "ENUM":
      return typeof t2 == "number" || typeof t2 == "bigint";
  }
  throw Error("ClassProperty: invalid type.");
}
function Dr(e, t2 = null) {
  switch (e) {
    case "INT8":
      return Int8Array;
    case "INT16":
      return Int16Array;
    case "INT32":
      return Int32Array;
    case "INT64":
      return BigInt64Array;
    case "UINT8":
      return Uint8Array;
    case "UINT16":
      return Uint16Array;
    case "UINT32":
      return Uint32Array;
    case "UINT64":
      return BigUint64Array;
    case "FLOAT32":
      return Float32Array;
    case "FLOAT64":
      return Float64Array;
  }
  switch (t2) {
    case "BOOLEAN":
    case "STRING":
      return Uint8Array;
  }
  throw Error("ClassProperty: invalid type.");
}
function Or(e, t2 = null) {
  if (e.array) {
    let n2 = e.default;
    t2 = t2 && Array.isArray(t2) ? t2 : [], t2.length = n2 === null ? e.count : n2.length;
    for (let r2 = 0, i3 = t2.length; r2 < i3; r2++) t2[r2] = kr(e, t2[r2], n2 === null ? null : n2[r2]);
  } else t2 = kr(e, t2);
  return t2;
}
function kr(e, t2 = null, n2 = e.default) {
  let r2 = e.type;
  if (t2 ||= Tr(e), n2 === null) {
    switch (r2) {
      case "SCALAR":
        return 0;
      case "VEC2":
        return t2.set(0, 0);
      case "VEC3":
        return t2.set(0, 0, 0);
      case "VEC4":
        return t2.set(0, 0, 0, 0);
      case "MAT2":
      case "MAT3":
      case "MAT4":
        return t2.identity();
      case "BOOLEAN":
        return false;
      case "STRING":
      case "ENUM":
        return "";
    }
    throw Error("ClassProperty: invalid type.");
  }
  return Cr(r2) || Sr(r2) ? t2.fromArray(n2) : n2;
}
function Ar(e, t2) {
  let { noData: n2, type: r2 } = e;
  if (n2 === null) return false;
  if (e.array) {
    if (t2.length !== n2.length) return false;
    for (let e2 = 0, r3 = t2.length; e2 < r3; e2++) if (!i3(t2[e2], n2[e2])) return false;
    return true;
  }
  return i3(t2, n2);
  function i3(e2, t3) {
    if (Cr(r2)) {
      let n3 = e2.elements;
      for (let e3 = 0, r3 = t3.length; e3 < r3; e3++) if (t3[e3] !== n3[e3]) return false;
      return true;
    }
    if (Sr(r2)) {
      for (let n3 = 0, r3 = t3.length; n3 < r3; n3++) if (t3[n3] !== e2.getComponent(n3)) return false;
      return true;
    }
    return t3 === e2;
  }
}
function jr(e, t2) {
  switch (e) {
    case "INT8":
      return Math.max(t2 / 127, -1);
    case "INT16":
      return Math.max(t2 / 32767, -1);
    case "INT32":
      return Math.max(t2 / 2147483647, -1);
    case "INT64":
      return Math.max(Number(t2) / 9223372036854776e3, -1);
    case "UINT8":
      return t2 / 255;
    case "UINT16":
      return t2 / 65535;
    case "UINT32":
      return t2 / 4294967295;
    case "UINT64":
      return Number(t2) / 18446744073709552e3;
  }
}
function Mr(e, t2) {
  let { type: n2, componentType: r2, scale: i3, offset: a3, normalized: o4 } = e;
  if (Array.isArray(t2)) for (let e2 = 0, n3 = t2.length; e2 < n3; e2++) t2[e2] = s4(t2[e2], yr(a3, e2), yr(i3, e2));
  else t2 = s4(t2, a3, i3);
  return t2;
  function s4(e2, t3, r3) {
    return e2 = Cr(n2) ? l5(e2, t3, r3) : Sr(n2) ? c4(e2, t3, r3) : u5(e2, t3, r3), e2;
  }
  function c4(e2, t3, r3) {
    for (let i4 = 0, a4 = Fr(n2); i4 < a4; i4++) e2.setComponent(i4, u5(e2.getComponent(i4), yr(t3, i4), yr(r3, i4)));
    return e2;
  }
  function l5(e2, t3, n3) {
    let r3 = e2.elements;
    for (let e3 = 0, i4 = r3.length; e3 < i4; e3++) r3[e3] = u5(r3[e3], yr(t3, e3), yr(n3, e3));
    return e2;
  }
  function u5(e2, t3, n3) {
    return o4 && (e2 = jr(r2, e2)), (o4 || xr(r2)) && (e2 = e2 * n3 + t3), e2;
  }
}
function Nr(e, t2, n2 = null) {
  if (e.array) {
    Array.isArray(t2) || (t2 = Array(e.count || 0)), t2.length = n2 === null ? e.count : n2;
    for (let n3 = 0, r2 = t2.length; n3 < r2; n3++) Er(e.type, t2[n3]) || (t2[n3] = Tr(e));
  } else Er(e.type, t2) || (t2 = Tr(e));
  return t2;
}
function Pr(e, t2) {
  for (let n2 in t2) n2 in e || delete t2[n2];
  for (let n2 in e) t2[n2] = Nr(e[n2], t2[n2]);
}
function Fr(e) {
  switch (e) {
    case "ENUM":
    case "SCALAR":
      return 1;
    case "VEC2":
      return 2;
    case "VEC3":
      return 3;
    case "VEC4":
    case "MAT2":
      return 4;
    case "MAT3":
      return 9;
    case "MAT4":
      return 16;
    default:
      return -1;
  }
}
var Ir = class {
  constructor(e, t2, n2 = null) {
    this.name = t2.name || null, this.description = t2.description || null, this.type = t2.type, this.componentType = t2.componentType || null, this.enumType = t2.enumType || null, this.array = t2.array || false, this.count = t2.count || 0, this.normalized = t2.normalized || false, this.offset = t2.offset || 0, this.scale = G(t2, "scale", 1), this.max = G(t2, "max", Infinity), this.min = G(t2, "min", -Infinity), this.required = t2.required || false, this.noData = G(t2, "noData", null), this.default = G(t2, "default", null), this.semantic = G(t2, "semantic", null), this.enumSet = null, this.accessorProperty = n2, n2 && (this.offset = G(n2, "offset", this.offset), this.scale = G(n2, "scale", this.scale), this.max = G(n2, "max", this.max), this.min = G(n2, "min", this.min)), t2.type === "ENUM" && (this.enumSet = e[this.enumType], this.componentType === null && (this.componentType = G(this.enumSet, "valueType", "UINT16")));
  }
  shapeToProperty(e, t2 = null) {
    return Nr(this, e, t2);
  }
  resolveDefaultElement(e) {
    return kr(this, e);
  }
  resolveDefault(e) {
    return Or(this, e);
  }
  isNoData(e) {
    return Ar(this, e);
  }
  resolveEnumsToStrings(e) {
    let t2 = this.enumSet;
    if (this.type === "ENUM") {
      if (Array.isArray(e)) for (let t3 = 0, r2 = e.length; t3 < r2; t3++) e[t3] = n2(e[t3]);
      else e = n2(e);
    }
    return e;
    function n2(e2) {
      let n3 = t2.values.find((t3) => t3.value === e2);
      return n3 ? n3.name : "";
    }
  }
  adjustValueScaleOffset(e) {
    return br(this.type) ? Mr(this, e) : e;
  }
};
var Lr = class {
  constructor(e, t2 = {}, n2 = {}, r2 = null) {
    this.definition = e, this.class = t2[e.class], this.className = e.class, this.enums = n2, this.data = r2, this.name = "name" in e ? e.name : null, this.properties = null;
  }
  getPropertyNames() {
    return Object.keys(this.class.properties);
  }
  includesData(e) {
    return e in this.definition.properties;
  }
  dispose() {
  }
  _initProperties(e = Ir) {
    let t2 = {};
    for (let n2 in this.class.properties) t2[n2] = new e(this.enums, this.class.properties[n2], this.definition.properties[n2]);
    this.properties = t2;
  }
};
function Rr(e, t2, n2) {
  if (e.isInterleavedBufferAttribute) {
    let { data: r2, offset: i3 } = e;
    return r2.array[t2 * r2.stride + i3 + n2];
  }
  return e.array[t2 * e.itemSize + n2];
}
var zr = class extends Ir {
  constructor(e, t2, n2 = null) {
    super(e, t2, n2), this.attribute = n2?.attribute ?? null;
  }
};
var Br = class extends Lr {
  constructor(...e) {
    super(...e), this.isPropertyAttributeAccessor = true, this._initProperties(zr);
  }
  getData(e, t2, n2 = {}) {
    let r2 = this.properties;
    Pr(r2, n2);
    for (let i3 in r2) n2[i3] = this.getPropertyValue(i3, e, t2, n2[i3]);
    return n2;
  }
  getPropertyValue(e, t2, n2, r2 = null) {
    let i3 = this.properties[e];
    if (!i3) throw Error("PropertyAttributeAccessor: Requested class property does not exist.");
    if (!this.definition.properties[e]) return i3.resolveDefault(r2);
    let a3 = i3.type, o4 = n2.getAttribute(i3.attribute.toLowerCase());
    if (t2 >= o4.count) throw Error("PropertyAttributeAccessor: Requested index is outside the range of the buffer.");
    if (r2 = i3.shapeToProperty(r2), Cr(a3)) {
      let e2 = r2.elements;
      for (let n3 = 0, r3 = e2.length; n3 < r3; n3++) e2[n3] = Rr(o4, t2, n3);
    } else if (Sr(a3)) for (let e2 = 0, n3 = Fr(a3); e2 < n3; e2++) r2.setComponent(e2, Rr(o4, t2, e2));
    else if (a3 === "SCALAR" || a3 === "ENUM") r2 = Rr(o4, t2, 0);
    else throw Error("StructuredMetadata.PropertyAttributeAccessor: BOOLEAN and STRING types are not supported by property attributes.");
    return r2 = i3.resolveEnumsToStrings(r2), r2 = i3.isNoData(r2) ? i3.resolveDefault(r2) : i3.adjustValueScaleOffset(r2), r2;
  }
};
var Vr = class extends Ir {
  constructor(e, t2, n2 = null) {
    super(e, t2, n2), this.values = n2?.values ?? null, this.valueLength = Fr(this.type), this.arrayOffsets = G(n2, "arrayOffsets", null), this.stringOffsets = G(n2, "stringOffsets", null), this.arrayOffsetType = G(n2, "arrayOffsetType", "UINT32"), this.stringOffsetType = G(n2, "stringOffsetType", "UINT32");
  }
  getArrayLengthFromId(e, t2) {
    let n2 = this.count;
    if (this.arrayOffsets !== null) {
      let { arrayOffsets: r2, arrayOffsetType: i3 } = this, a3 = new (Dr(i3))(e[r2]);
      n2 = a3[t2 + 1] - a3[t2];
    }
    return n2;
  }
  getIndexOffsetFromId(e, t2) {
    let n2 = t2;
    if (this.arrayOffsets) {
      let { arrayOffsets: t3, arrayOffsetType: r2 } = this;
      n2 = new (Dr(r2))(e[t3])[n2];
    } else this.array && (n2 *= this.count);
    return n2;
  }
};
var Hr = class extends Lr {
  constructor(...e) {
    super(...e), this.isPropertyTableAccessor = true, this.count = this.definition.count, this._initProperties(Vr);
  }
  getData(e, t2 = {}) {
    let n2 = this.properties;
    Pr(n2, t2);
    for (let r2 in n2) t2[r2] = this.getPropertyValue(r2, e, t2[r2]);
    return t2;
  }
  _readValueAtIndex(e, t2, n2, r2 = null) {
    let i3 = this.properties[e], { componentType: a3, type: o4 } = i3, s4 = this.data, c4 = s4[i3.values], l5 = new (Dr(a3, o4))(c4), u5 = i3.getIndexOffsetFromId(s4, t2);
    if (br(o4) || o4 === "ENUM") return wr(l5, (u5 + n2) * i3.valueLength, o4, r2);
    if (o4 === "STRING") {
      let e2 = u5 + n2, t3 = 0;
      if (i3.stringOffsets !== null) {
        let { stringOffsets: n3, stringOffsetType: r3 } = i3, a5 = new (Dr(r3))(s4[n3]);
        t3 = a5[e2 + 1] - a5[e2], e2 = a5[e2];
      }
      let a4 = new Uint8Array(l5.buffer, e2, t3);
      r2 = new TextDecoder().decode(a4);
    } else if (o4 === "BOOLEAN") {
      let e2 = u5 + n2, t3 = Math.floor(e2 / 8), i4 = e2 % 8;
      r2 = (l5[t3] >> i4 & 1) == 1;
    }
    return r2;
  }
  getPropertyValue(e, t2, n2 = null) {
    if (t2 >= this.count) throw Error("PropertyTableAccessor: Requested index is outside the range of the table.");
    let r2 = this.properties[e];
    if (!r2) throw Error("PropertyTableAccessor: Requested property does not exist.");
    if (!this.definition.properties[e]) return r2.resolveDefault(n2);
    let i3 = r2.array, a3 = this.data, o4 = r2.getArrayLengthFromId(a3, t2);
    if (n2 = r2.shapeToProperty(n2, o4), i3) for (let r3 = 0, i4 = n2.length; r3 < i4; r3++) n2[r3] = this._readValueAtIndex(e, t2, r3, n2[r3]);
    else n2 = this._readValueAtIndex(e, t2, 0, n2);
    return n2 = r2.resolveEnumsToStrings(n2), n2 = r2.isNoData(n2) ? r2.resolveDefault(n2) : r2.adjustValueScaleOffset(n2), n2;
  }
};
var Ur = /* @__PURE__ */ new s3();
var Wr = class {
  constructor() {
    this._renderer = new Ne(), this._target = new Me2(1, 1), this._texTarget = new Me2(), this._quad = new FullScreenQuad(new xe3({
      blending: h2,
      blendDst: Pe,
      blendSrc: se3,
      uniforms: {
        map: { value: null },
        pixel: { value: new F3() }
      },
      vertexShader: "\n				void main() {\n\n					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );\n\n				}\n			",
      fragmentShader: "\n				uniform sampler2D map;\n				uniform ivec2 pixel;\n\n				void main() {\n\n					gl_FragColor = texelFetch( map, pixel, 0 );\n\n				}\n			"
    }));
  }
  increaseSizeTo(e) {
    this._target.setSize(Math.max(this._target.width, e), 1);
  }
  readDataAsync(e) {
    let { _renderer: t2, _target: n2 } = this;
    return t2.readRenderTargetPixelsAsync(n2, 0, 0, e.length / 4, 1, e);
  }
  readData(e) {
    let { _renderer: t2, _target: n2 } = this;
    t2.readRenderTargetPixels(n2, 0, 0, e.length / 4, 1, e);
  }
  renderPixelToTarget(e, t2, n2) {
    let { _renderer: r2, _target: i3 } = this;
    Ur.min.copy(t2), Ur.max.copy(t2), Ur.max.x += 1, Ur.max.y += 1, r2.initRenderTarget(i3), r2.copyTextureToTexture(e, i3.texture, Ur, n2, 0);
  }
};
var Gr = /* @__PURE__ */ new class {
  constructor() {
    let e = null;
    Object.getOwnPropertyNames(Wr.prototype).forEach((t2) => {
      t2 !== "constructor" && (this[t2] = (...n2) => (e ||= new Wr(), e[t2](...n2)));
    });
  }
}();
var Kr = /* @__PURE__ */ new F3();
var qr = /* @__PURE__ */ new F3();
var Jr = /* @__PURE__ */ new F3();
function Yr(e, t2) {
  return t2 === 0 ? e.getAttribute("uv") : e.getAttribute(`uv${t2}`);
}
function Xr(e, t2, n2 = [
  ,
  ,
  ,
]) {
  let r2 = 3 * t2, i3 = 3 * t2 + 1, a3 = 3 * t2 + 2;
  return e.index && (r2 = e.index.getX(r2), i3 = e.index.getX(i3), a3 = e.index.getX(a3)), n2[0] = r2, n2[1] = i3, n2[2] = a3, n2;
}
function Zr(e, t2, n2, r2, i3) {
  let [a3, o4, s4] = r2, c4 = Yr(e, t2);
  Kr.fromBufferAttribute(c4, a3), qr.fromBufferAttribute(c4, o4), Jr.fromBufferAttribute(c4, s4), i3.set(0, 0, 0).addScaledVector(Kr, n2.x).addScaledVector(qr, n2.y).addScaledVector(Jr, n2.z);
}
function Qr(e, t2) {
  if (t2 === ye2) return e - Math.floor(e);
  if (t2 === ae3) {
    let t3 = e - 2 * Math.floor(e / 2);
    return t3 > 1 ? 2 - t3 : t3;
  }
  return A3.clamp(e, 0, 1);
}
function $r(e, t2, n2) {
  let { width: r2, height: i3 } = t2.image, a3 = Math.min(Math.floor(Qr(e.x, t2.wrapS) * r2), r2 - 1), o4 = Math.min(Math.floor(Qr(e.y, t2.wrapT) * i3), i3 - 1);
  return n2.set(a3, o4), n2;
}
var ei = /* @__PURE__ */ new F3();
var ti = /* @__PURE__ */ new F3();
var ni = /* @__PURE__ */ new F3();
var ri = class extends Ir {
  constructor(e, t2, n2 = null) {
    super(e, t2, n2), this.channels = G(n2, "channels", [0]), this.index = G(n2, "index", null), this.texCoord = G(n2, "texCoord", 0), this.valueLength = Math.max(Fr(this.type), 1);
  }
  readDataFromBuffer(e, t2, n2 = null) {
    let r2 = this.type;
    if (r2 === "BOOLEAN" || r2 === "STRING") throw Error("PropertyTextureAccessor: BOOLEAN and STRING types not supported.");
    return wr(e, t2 * this.valueLength, r2, n2);
  }
};
var ii = class extends Lr {
  constructor(...e) {
    super(...e), this.isPropertyTextureAccessor = true, this._asyncRead = false, this._initProperties(ri);
  }
  getData(e, t2, n2, r2 = {}) {
    let i3 = this.properties;
    Pr(i3, r2);
    let a3 = Object.keys(i3), o4 = a3.map((e2) => r2[e2]);
    return this.getPropertyValuesAtTexel(a3, e, t2, n2, o4), a3.forEach((e2, t3) => r2[e2] = o4[t3]), r2;
  }
  async getDataAsync(e, t2, n2, r2 = {}) {
    let i3 = this.properties;
    Pr(i3, r2);
    let a3 = Object.keys(i3), o4 = a3.map((e2) => r2[e2]);
    return await this.getPropertyValuesAtTexelAsync(a3, e, t2, n2, o4), a3.forEach((e2, t3) => r2[e2] = o4[t3]), r2;
  }
  getPropertyValuesAtTexelAsync(...e) {
    this._asyncRead = true;
    let t2 = this.getPropertyValuesAtTexel(...e);
    return this._asyncRead = false, t2;
  }
  getPropertyValuesAtTexel(e, t2, n2, r2, i3 = []) {
    for (; i3.length < e.length; ) i3.push(null);
    i3.length = e.length, Gr.increaseSizeTo(i3.length);
    let a3 = this.data, o4 = this.definition.properties, s4 = this.properties, c4 = Xr(r2, t2);
    for (let t3 = 0, i4 = e.length; t3 < i4; t3++) {
      let i5 = e[t3];
      if (!o4[i5]) continue;
      let l6 = s4[i5], u6 = a3[l6.index];
      Zr(r2, l6.texCoord, n2, c4, ei), $r(ei, u6, ti), ni.set(t3, 0), Gr.renderPixelToTarget(u6, ti, ni);
    }
    let l5 = new Uint8Array(e.length * 4);
    return this._asyncRead ? Gr.readDataAsync(l5).then(() => (u5.call(this), i3)) : (Gr.readData(l5), u5.call(this), i3);
    function u5() {
      for (let t3 = 0, n3 = e.length; t3 < n3; t3++) {
        let n4 = e[t3], r3 = s4[n4];
        if (!r3) throw Error("PropertyTextureAccessor: Requested property does not exist.");
        if (!o4[n4]) {
          i3[t3] = r3.resolveDefault(i3[t3]);
          continue;
        }
        let a4 = r3.type;
        i3[t3] = Nr(r3, i3[t3]);
        let c5 = r3.valueLength * (r3.count || 1), u6 = r3.channels.map((e2) => l5[4 * t3 + e2]), d4 = new (Dr(r3.componentType, a4))(c5);
        if (new Uint8Array(d4.buffer).set(u6), r3.array) {
          let e2 = i3[t3];
          for (let t4 = 0, n5 = e2.length; t4 < n5; t4++) e2[t4] = r3.readDataFromBuffer(d4, t4, e2[t4]);
        } else i3[t3] = r3.readDataFromBuffer(d4, 0, i3[t3]);
        i3[t3] = r3.resolveEnumsToStrings(i3[t3]), r3.isNoData(i3[t3]) ? i3[t3] = r3.resolveDefault(i3[t3]) : i3[t3] = r3.adjustValueScaleOffset(i3[t3]);
      }
    }
  }
  dispose() {
    this.data.forEach((e) => {
      e && (e.dispose(), e.image instanceof ImageBitmap && e.image.close());
    });
  }
};
var ai = class {
  constructor(e, t2, n2, r2 = null, i3 = null) {
    let { schema: a3, propertyTables: o4 = [], propertyTextures: s4 = [], propertyAttributes: c4 = [] } = e, { enums: l5, classes: u5 } = a3, d4 = o4.map((e2) => new Hr(e2, u5, l5, n2)), f3 = [], p3 = [];
    r2 && (r2.propertyTextures && (f3 = r2.propertyTextures.map((e2) => new ii(s4[e2], u5, l5, t2))), r2.propertyAttributes && (p3 = r2.propertyAttributes.map((e2) => new Br(c4[e2], u5, l5)))), this.schema = a3, this.tableAccessors = d4, this.textureAccessors = f3, this.attributeAccessors = p3, this.object = i3, this.textures = t2, this.nodeMetadata = r2;
  }
  getPropertyTableData(e, t2, n2 = null) {
    if (Array.isArray(e) !== Array.isArray(t2) || n2 !== null && Array.isArray(e) !== Array.isArray(n2)) throw Error("StructuralMetadata: Scalar and array inputs cannot be mixed.");
    if (!Array.isArray(e)) n2 ||= {}, n2 = this.tableAccessors[e].getData(t2, n2);
    else {
      n2 ||= [];
      let r2 = Math.min(e.length, t2.length);
      n2.length = r2;
      for (let i3 = 0; i3 < r2; i3++) {
        let r3 = this.tableAccessors[e[i3]];
        n2[i3] = r3.getData(t2[i3], n2[i3]);
      }
    }
    return n2;
  }
  getPropertyTableInfo(e = null) {
    if (e === null && (e = this.tableAccessors.map((e2, t2) => t2)), Array.isArray(e)) return e.map((e2) => {
      let t2 = this.tableAccessors[e2];
      return {
        name: t2.name,
        className: t2.definition.class
      };
    });
    {
      let t2 = this.tableAccessors[e];
      return {
        name: t2.name,
        className: t2.definition.class
      };
    }
  }
  getPropertyTextureData(e, t2, n2 = []) {
    let r2 = this.textureAccessors;
    n2.length = r2.length;
    for (let i3 = 0; i3 < r2.length; i3++) {
      let a3 = r2[i3];
      n2[i3] = a3.getData(e, t2, this.object.geometry, n2[i3]);
    }
    return n2;
  }
  async getPropertyTextureDataAsync(e, t2, n2 = []) {
    let r2 = this.textureAccessors;
    n2.length = r2.length;
    let i3 = [];
    for (let a3 = 0; a3 < r2.length; a3++) {
      let o4 = r2[a3].getDataAsync(e, t2, this.object.geometry, n2[a3]).then((e2) => {
        n2[a3] = e2;
      });
      i3.push(o4);
    }
    return await Promise.all(i3), n2;
  }
  getPropertyTextureInfo() {
    return this.textureAccessors;
  }
  getPropertyAttributeData(e, t2 = []) {
    let n2 = this.attributeAccessors;
    t2.length = n2.length;
    for (let r2 = 0; r2 < n2.length; r2++) {
      let i3 = n2[r2];
      t2[r2] = i3.getData(e, this.object.geometry, t2[r2]);
    }
    return t2;
  }
  getPropertyAttributeInfo() {
    return this.attributeAccessors.map((e) => ({
      name: e.name,
      className: e.definition.class
    }));
  }
  dispose() {
    this.textureAccessors.forEach((e) => e.dispose()), this.tableAccessors.forEach((e) => e.dispose()), this.attributeAccessors.forEach((e) => e.dispose());
  }
};
var oi = "EXT_structural_metadata";
function si(e, t2 = []) {
  let n2 = e.json.textures?.length || 0, r2 = Array(n2).fill(null);
  return t2.forEach(({ properties: t3 }) => {
    for (let n3 in t3) {
      let { index: i3 } = t3[n3];
      r2[i3] === null && (r2[i3] = e.loadTexture(i3));
    }
  }), Promise.all(r2);
}
function ci(e, t2 = []) {
  let n2 = e.json.bufferViews?.length || 0, r2 = Array(n2).fill(null);
  return t2.forEach(({ properties: t3 }) => {
    for (let n3 in t3) {
      let { values: i3, arrayOffsets: a3, stringOffsets: o4 } = t3[n3];
      r2[i3] === null && (r2[i3] = e.getDependency("bufferView", i3)), r2[a3] === null && (r2[a3] = e.getDependency("bufferView", a3)), r2[o4] === null && (r2[o4] = e.getDependency("bufferView", o4));
    }
  }), Promise.all(r2);
}
var li = class {
  constructor(e) {
    this.parser = e, this.name = oi;
  }
  async afterRoot({ scene: e, parser: t2 }) {
    let n2 = t2.json.extensionsUsed;
    if (!n2 || !n2.includes(oi)) return;
    let r2 = null, i3 = t2.json.extensions[oi];
    if (i3.schemaUri) {
      let { manager: e2, path: n3, requestHeader: a4, crossOrigin: o5 } = t2.options, s5 = k3.resolveURL(i3.schemaUri, n3), c4 = new x4(e2);
      c4.setCrossOrigin(o5), c4.setWithCredentials(o5 === "use-credentials"), c4.setResponseType("json"), c4.setRequestHeader(a4), r2 = c4.loadAsync(s5).then((e3) => {
        i3 = {
          ...i3,
          schema: e3
        };
      });
    }
    let [a3, o4] = await Promise.all([
      si(t2, i3.propertyTextures),
      ci(t2, i3.propertyTables),
      r2
    ]), s4 = new ai(i3, a3, o4);
    e.userData.structuralMetadata = s4, e.traverse((e2) => {
      if (t2.associations.has(e2)) {
        let { meshes: n3, primitives: r3 } = t2.associations.get(e2), c4 = t2.json.meshes[n3]?.primitives[r3];
        if (c4 && c4.extensions && c4.extensions[oi]) {
          let t3 = c4.extensions[oi];
          e2.userData.structuralMetadata = new ai(i3, a3, o4, t3, e2);
        } else e2.userData.structuralMetadata = s4;
      }
    });
  }
};
var ui = /* @__PURE__ */ new F3();
var di = /* @__PURE__ */ new F3();
var fi = /* @__PURE__ */ new F3();
function pi(e) {
  return e.x > e.y && e.x > e.z ? 0 : e.y > e.z ? 1 : 2;
}
var mi = class {
  constructor(e, t2, n2) {
    this.geometry = e, this.textures = t2, this.data = n2, this._asyncRead = false, this.featureIds = n2.featureIds.map((e2) => {
      let { texture: t3, ...n3 } = e2, r2 = {
        label: null,
        propertyTable: null,
        nullFeatureId: null,
        ...n3
      };
      return t3 && (r2.texture = {
        texCoord: 0,
        channels: [0],
        ...t3
      }), r2;
    });
  }
  getTextures() {
    return this.textures;
  }
  getFeatureInfo() {
    return this.featureIds;
  }
  getFeaturesAsync(...e) {
    this._asyncRead = true;
    let t2 = this.getFeatures(...e);
    return this._asyncRead = false, t2;
  }
  getFeatures(e, t2) {
    let { geometry: n2, textures: r2, featureIds: i3 } = this, a3 = Array(i3.length).fill(null), o4 = i3.length;
    Gr.increaseSizeTo(o4);
    let s4 = Xr(n2, e), c4 = s4[pi(t2)];
    for (let e2 = 0, o5 = i3.length; e2 < o5; e2++) {
      let o6 = i3[e2], l6 = "nullFeatureId" in o6 ? o6.nullFeatureId : null;
      if ("texture" in o6) {
        let i4 = r2[o6.texture.index];
        Zr(n2, o6.texture.texCoord, t2, s4, ui), $r(ui, i4, di), fi.set(e2, 0), Gr.renderPixelToTarget(r2[o6.texture.index], di, fi);
      } else if ("attribute" in o6) {
        let t3 = n2.getAttribute(`_feature_id_${o6.attribute}`).getX(c4);
        t3 !== l6 && (a3[e2] = t3);
      } else {
        let t3 = c4;
        t3 !== l6 && (a3[e2] = t3);
      }
    }
    let l5 = new Uint8Array(o4 * 4);
    return this._asyncRead ? Gr.readDataAsync(l5).then(() => (u5(), a3)) : (Gr.readData(l5), u5(), a3);
    function u5() {
      let e2 = /* @__PURE__ */ new Uint32Array(1);
      for (let t3 = 0, n3 = i3.length; t3 < n3; t3++) {
        let n4 = i3[t3], r3 = "nullFeatureId" in n4 ? n4.nullFeatureId : null;
        if ("texture" in n4) {
          let { channels: i4 } = n4.texture, o5 = i4.map((e3) => l5[4 * t3 + e3]);
          e2[0] = 0, new Uint8Array(e2.buffer).set(o5);
          let s5 = e2[0];
          s5 !== r3 && (a3[t3] = s5);
        }
      }
    }
  }
  dispose() {
    this.textures.forEach((e) => {
      e && (e.dispose(), e.image instanceof ImageBitmap && e.image.close());
    });
  }
};
var hi = "EXT_mesh_features";
function gi(e, t2, n2) {
  e.traverse((e2) => {
    if (t2.associations.has(e2)) {
      let { meshes: r2, primitives: i3 } = t2.associations.get(e2), a3 = t2.json.meshes[r2]?.primitives[i3];
      a3 && a3.extensions && a3.extensions[hi] && n2(e2, a3.extensions[hi]);
    }
  });
}
var _i = class {
  constructor(e) {
    this.parser = e, this.name = hi;
  }
  async afterRoot({ scene: e, parser: t2 }) {
    let n2 = t2.json.extensionsUsed;
    if (!n2 || !n2.includes(hi)) return;
    let r2 = t2.json.textures?.length || 0, i3 = Array(r2).fill(null);
    gi(e, t2, (e2, { featureIds: n3 }) => {
      n3.forEach((e3) => {
        if (e3.texture && i3[e3.texture.index] === null) {
          let n4 = e3.texture.index;
          i3[n4] = t2.loadTexture(n4);
        }
      });
    });
    let a3 = await Promise.all(i3);
    gi(e, t2, (e2, t3) => {
      e2.userData.meshFeatures = new mi(e2.geometry, a3, t3);
    });
  }
};
var vi = class {
  constructor() {
    this.name = "CESIUM_RTC";
  }
  afterRoot(e) {
    if (e.parser.json.extensions && e.parser.json.extensions.CESIUM_RTC) {
      let { center: t2 } = e.parser.json.extensions.CESIUM_RTC;
      t2 && (e.scene.position.x += t2[0], e.scene.position.y += t2[1], e.scene.position.z += t2[2]);
    }
  }
};
var yi = class {
  constructor(e) {
    e = {
      metadata: true,
      rtc: true,
      plugins: [],
      dracoLoader: null,
      ktxLoader: null,
      meshoptDecoder: null,
      autoDispose: true,
      ...e
    }, this.tiles = null, this.metadata = e.metadata, this.rtc = e.rtc, this.plugins = e.plugins, this.dracoLoader = e.dracoLoader, this.ktxLoader = e.ktxLoader, this.meshoptDecoder = e.meshoptDecoder, this._gltfRegex = /\.(gltf|glb)$/g, this._dracoRegex = /\.drc$/g, this._loader = null;
  }
  init(e) {
    let t2 = new GLTFLoader(e.manager);
    this.dracoLoader && (t2.setDRACOLoader(this.dracoLoader), e.manager.addHandler(this._dracoRegex, this.dracoLoader)), this.ktxLoader && t2.setKTX2Loader(this.ktxLoader), this.meshoptDecoder && t2.setMeshoptDecoder(this.meshoptDecoder), this.rtc && t2.register(() => new vi()), this.metadata && (t2.register(() => new li()), t2.register(() => new _i())), this.plugins.forEach((e2) => t2.register(e2)), e.manager.addHandler(this._gltfRegex, t2), this.tiles = e, this._loader = t2;
  }
  dispose() {
    this.tiles.manager.removeHandler(this._gltfRegex), this.tiles.manager.removeHandler(this._dracoRegex), this.autoDispose && (this.ktxLoader.dispose(), this.dracoLoader.dispose());
  }
};
var wi = /* @__PURE__ */ Symbol("FADE_PARAMS");
function Ti(e, t2) {
  if (e[wi]) return e[wi];
  let n2 = {
    fadeIn: { value: 0 },
    fadeOut: { value: 0 },
    fadeTexture: { value: null }
  };
  return e[wi] = n2, e.defines = {
    ...e.defines || {},
    FEATURE_FADE: 0
  }, e.onBeforeCompile = (e2) => {
    t2 && t2(e2), e2.uniforms = {
      ...e2.uniforms,
      ...n2
    }, e2.vertexShader = e2.vertexShader.replace(/void\s+main\(\)\s+{/, (e3) => `
					#ifdef USE_BATCHING_FRAG

					varying float vBatchId;

					#endif

					${e3}

						#ifdef USE_BATCHING_FRAG

						// add 0.5 to the value to avoid floating error that may cause flickering
						vBatchId = getIndirectIndex( gl_DrawID ) + 0.5;

						#endif
				`), e2.fragmentShader = e2.fragmentShader.replace(/void main\(/, (e3) => `
				#if FEATURE_FADE

				// adapted from https://www.shadertoy.com/view/Mlt3z8
				float bayerDither2x2( vec2 v ) {

					return mod( 3.0 * v.y + 2.0 * v.x, 4.0 );

				}

				float bayerDither4x4( vec2 v ) {

					vec2 P1 = mod( v, 2.0 );
					vec2 P2 = floor( 0.5 * mod( v, 4.0 ) );
					return 4.0 * bayerDither2x2( P1 ) + bayerDither2x2( P2 );

				}

				// the USE_BATCHING define is not available in fragment shaders
				#ifdef USE_BATCHING_FRAG

				// functions for reading the fade state of a given batch id
				uniform sampler2D fadeTexture;
				varying float vBatchId;
				vec2 getFadeValues( const in float i ) {

					int size = textureSize( fadeTexture, 0 ).x;
					int j = int( i );
					int x = j % size;
					int y = j / size;
					return texelFetch( fadeTexture, ivec2( x, y ), 0 ).rg;

				}

				#else

				uniform float fadeIn;
				uniform float fadeOut;

				#endif

				#endif

				${e3}
			`).replace(/#include <dithering_fragment>/, (e3) => `

				${e3}

				#if FEATURE_FADE

				#ifdef USE_BATCHING_FRAG

				vec2 fadeValues = getFadeValues( vBatchId );
				float fadeIn = fadeValues.r;
				float fadeOut = fadeValues.g;

				#endif

				float bayerValue = bayerDither4x4( floor( mod( gl_FragCoord.xy, 4.0 ) ) );
				float bayerBins = 16.0;
				float dither = ( 0.5 + bayerValue ) / bayerBins;
				if ( dither >= fadeIn ) {

					discard;

				}

				if ( dither < fadeOut ) {

					discard;

				}

				#endif

			`);
  }, n2;
}
var Ei = class {
  constructor() {
    this._fadeParams = /* @__PURE__ */ new WeakMap(), this.fading = 0;
  }
  setFade(e, t2, n2) {
    if (!e) return;
    let r2 = this._fadeParams;
    e.traverse((e2) => {
      let i3 = e2.material;
      if (i3 && r2.has(i3)) {
        let e3 = r2.get(i3);
        e3.fadeIn.value = t2, e3.fadeOut.value = n2;
        let a3 = Number(t2 !== 0 && t2 !== 1 || n2 !== 0 && n2 !== 1);
        i3.defines.FEATURE_FADE !== a3 && (this.fading += a3 === 1 ? 1 : -1, i3.defines.FEATURE_FADE = a3, i3.needsUpdate = true);
      }
    });
  }
  prepareScene(e) {
    e.traverse((e2) => {
      e2.material && this.prepareMaterial(e2.material);
    });
  }
  deleteScene(e) {
    if (!e) return;
    this.setFade(e, 1, 0);
    let t2 = this._fadeParams;
    e.traverse((e2) => {
      let n2 = e2.material;
      n2 && t2.delete(n2);
    });
  }
  prepareMaterial(e) {
    let t2 = this._fadeParams;
    t2.has(e) || t2.set(e, Ti(e, e.onBeforeCompile));
  }
};
var Di = class {
  constructor(e, t2 = new N3()) {
    this.other = e, this.material = t2, this.visible = true, this.parent = null, this._instanceInfo = [], this._visibilityChanged = true;
    let n2 = new Proxy(this, {
      get(t3, r2) {
        if (r2 in t3) return t3[r2];
        {
          let i3 = e[r2];
          return i3 instanceof Function ? (...e2) => (t3.syncInstances(), i3.call(n2, ...e2)) : e[r2];
        }
      },
      set(t3, n3, r2) {
        return n3 in t3 ? t3[n3] = r2 : e[n3] = r2, true;
      },
      deleteProperty(t3, n3) {
        return n3 in t3 ? delete t3[n3] : delete e[n3];
      }
    });
    return n2;
  }
  syncInstances() {
    let e = this._instanceInfo, t2 = this.other._instanceInfo;
    for (; t2.length > e.length; ) {
      let n2 = e.length;
      e.push(new Proxy({ visible: false }, {
        get(e2, r2) {
          return r2 in e2 ? e2[r2] : t2[n2][r2];
        },
        set(e2, r2, i3) {
          return r2 in e2 ? e2[r2] = i3 : t2[n2][r2] = i3, true;
        }
      }));
    }
  }
};
var Oi = class extends Di {
  constructor(...e) {
    super(...e);
    let t2 = this.material, n2 = Ti(t2, t2.onBeforeCompile);
    t2.defines.FEATURE_FADE = 1, t2.defines.USE_BATCHING_FRAG = 1, t2.needsUpdate = true, this.fadeTexture = null, this._fadeParams = n2;
  }
  setFadeAt(e, t2, n2) {
    this._initFadeTexture(), this.fadeTexture.setValueAt(e, t2 * 255, n2 * 255);
  }
  _initFadeTexture() {
    let e = Math.sqrt(this._maxInstanceCount);
    e = Math.ceil(e);
    let t2 = e * e * 2, n2 = this.fadeTexture;
    if (!n2 || n2.image.data.length !== t2) {
      let r2 = new ki(new Uint8Array(t2), e, e, he3, ke2);
      if (n2) {
        n2.dispose();
        let e2 = n2.image.data, t3 = this.fadeTexture.image.data, r3 = Math.min(e2.length, t3.length);
        t3.set(new e2.constructor(e2.buffer, 0, r3));
      }
      this.fadeTexture = r2, this._fadeParams.fadeTexture.value = r2, r2.needsUpdate = true;
    }
  }
  dispose() {
    this.fadeTexture && this.fadeTexture.dispose();
  }
};
var ki = class extends g2 {
  setValueAt(e, ...t2) {
    let { data: n2, width: r2, height: i3 } = this.image, a3 = Math.floor(n2.length / (r2 * i3)), o4 = false;
    for (let r3 = 0; r3 < a3; r3++) {
      let i4 = e * a3 + r3, s4 = n2[i4], c4 = t2[r3] || 0;
      s4 !== c4 && (n2[i4] = c4, o4 = true);
    }
    o4 && (this.needsUpdate = true);
  }
};
var Ai = /* @__PURE__ */ new I3();
var ji = /* @__PURE__ */ new I3();
var Mi = /* @__PURE__ */ new fe2();
var Ni = /* @__PURE__ */ new fe2();
var Pi = /* @__PURE__ */ new I3();
var Fi = class extends w3 {
  constructor(e) {
    super(e), this.batchedMesh = null, this._fadeMaterialManager = new Ei(), this._prevCameraTransforms = null;
  }
  init(e) {
    this._prevCameraTransforms = /* @__PURE__ */ new Map(), e.cameras.forEach((e2) => {
      this._prevCameraTransforms.set(e2, new M3());
    }), super.init(e), this._onAddCamera = ({ camera: e2 }) => {
      this._prevCameraTransforms.set(e2, new M3());
    }, this._onDeleteCamera = ({ camera: e2 }) => {
      this._prevCameraTransforms.delete(e2);
    }, this._onTileVisibilityChange = ({ tile: e2 }) => {
      this.forEachBatchIds(e2, (e3, t2, n2) => {
        t2.setFadeAt(e3, 0, 0), t2.setVisibleAt(e3, false), n2.batchedMesh.setVisibleAt(e3, false);
      });
    }, e.addEventListener("add-camera", this._onAddCamera), e.addEventListener("delete-camera", this._onDeleteCamera), e.addEventListener("tile-visibility-change", this._onTileVisibilityChange);
  }
  prepareTileScene(e) {
    this._fadeMaterialManager.prepareScene(e);
  }
  releaseTileScene(e) {
    this._fadeMaterialManager.deleteScene(e);
  }
  setFadeState(e, t2, n2) {
    let r2 = e.engineData?.scene;
    r2 && this._fadeMaterialManager.setFade(r2, t2, n2), this.forEachBatchIds(e, (e2, r3, i3) => {
      r3.setFadeAt(e2, t2, n2), r3.setVisibleAt(e2, true), i3.batchedMesh.setVisibleAt(e2, false);
    });
  }
  resetFadeState(e, t2) {
    this._fadeMaterialManager.setFade(e.engineData?.scene, 0, 0), this.forEachBatchIds(e, (e2, n2, r2) => {
      n2.setFadeAt(e2, 0, 0), n2.setVisibleAt(e2, false), r2.batchedMesh.setVisibleAt(e2, t2);
    });
  }
  updateCameraState(e) {
    let { cameras: t2 } = this.tiles, n2 = this._prevCameraTransforms, r2 = true;
    return e && t2.forEach((e2) => {
      if (!n2.has(e2)) return;
      let t3 = e2.matrixWorld, i3 = n2.get(e2);
      t3.decompose(ji, Ni, Pi), i3.decompose(Ai, Mi, Pi), r2 &&= Ni.angleTo(Mi) > 0.25 || ji.distanceTo(Ai) > 0.1;
    }), t2.forEach((e2) => {
      n2.get(e2).copy(e2.matrixWorld);
    }), r2;
  }
  _updateAfter() {
    if (super._updateAfter(), this.batchedMesh) {
      let e = this.tiles.getPluginByName("BATCHED_TILES_PLUGIN").batchedMesh.material;
      this.batchedMesh.material.map = e.map;
    }
  }
  initBatchedMesh() {
    let e = this.tiles.getPluginByName("BATCHED_TILES_PLUGIN")?.batchedMesh;
    if (e) {
      if (this.batchedMesh === null) {
        this._onBatchedMeshDispose = () => {
          this.batchedMesh.dispose(), this.batchedMesh.removeFromParent(), this.batchedMesh = null, e.removeEventListener("dispose", this._onBatchedMeshDispose);
        };
        let t2 = e.material.clone();
        t2.onBeforeCompile = e.material.onBeforeCompile, this.batchedMesh = new Oi(e, t2), this.tiles.group.add(this.batchedMesh);
      }
    } else this.batchedMesh !== null && (this._onBatchedMeshDispose(), this._onBatchedMeshDispose = null);
  }
  dispose() {
    let e = this.tiles;
    super.dispose(), this.batchedMesh !== null && this._onBatchedMeshDispose(), e.removeEventListener("add-camera", this._onAddCamera), e.removeEventListener("delete-camera", this._onDeleteCamera), e.removeEventListener("tile-visibility-change", this._onTileVisibilityChange), this._prevCameraTransforms = null;
  }
  forEachBatchIds(e, t2) {
    if (this.initBatchedMesh(), this.batchedMesh) {
      let n2 = this.tiles.getPluginByName("BATCHED_TILES_PLUGIN"), r2 = n2.getTileBatchIds(e);
      r2 && r2.forEach((e2) => t2(e2, this.batchedMesh, n2));
    }
  }
};
var Wi = new FullScreenQuad(new N3());
var Gi = new g2(new Uint8Array([
  255,
  255,
  255,
  255
]), 1, 1);
Gi.needsUpdate = true;
var Aa = 0;
var ja = 1;
var Ma = 2;
var Na = 3;
var Pa = 4;
var Fa = 5;
var Ia = 6;
var La = 7;
var Ra = 8;
var za = 9;
var Ba = 10;
var Va = 11;
var Ha = Object.freeze({
  NONE: Aa,
  SCREEN_ERROR: ja,
  GEOMETRIC_ERROR: Ma,
  DISTANCE: Na,
  DEPTH: Pa,
  RELATIVE_DEPTH: Fa,
  IS_LEAF: Ia,
  RANDOM_COLOR: La,
  RANDOM_NODE_COLOR: Ra,
  CUSTOM_COLOR: za,
  LOAD_ORDER: Ba,
  INDEXED_COLOR: Va
});
var go = Object.freeze({
  height: 10,
  minHeight: 0,
  fill: "#ffffff",
  baseFill: "#ffffff"
});
var zo = Math.PI / 4;
var Y = {
  NONE: 0,
  NOT_READY: 1,
  NO_FIT: 2,
  DEPTH: 3,
  OCCUPANCY: 4,
  SPACING: 5,
  ANGLE: 6,
  FACING: 7
};
var $o = new class {
  constructor() {
    this._cache = {};
  }
  getColor(...e) {
    let t2 = e.pop(), n2 = e.join("_"), { _cache: r2 } = this;
    return n2 in r2 || (t2.setHSL(Math.random(), 1, 0.5), r2[n2] = t2.getHex()), t2.set(r2[n2]);
  }
}();
var ts = {
  [Y.NONE]: 16777215,
  [Y.NOT_READY]: 7829367,
  [Y.NO_FIT]: 2250239,
  [Y.DEPTH]: 4473924,
  [Y.OCCUPANCY]: 65535,
  [Y.SPACING]: 16776960,
  [Y.ANGLE]: 16711680,
  [Y.FACING]: 16711935
};
var Lc = 64;
var Rc = 2;
var zc = Lc / Rc;
var ll = Math.PI / 180;
var _l = _ * Math.PI * 2;
var Fl = _ * Math.PI * 2;

// node_modules/three/examples/jsm/loaders/DRACOLoader.js
import {
  BufferAttribute as BufferAttribute3,
  BufferGeometry as BufferGeometry4,
  Color as Color2,
  ColorManagement as ColorManagement2,
  FileLoader as FileLoader2,
  Loader as Loader2,
  LinearSRGBColorSpace as LinearSRGBColorSpace2,
  SRGBColorSpace as SRGBColorSpace2
} from "three";
var _taskCache = /* @__PURE__ */ new WeakMap();
var DRACOLoader = class extends Loader2 {
  constructor(manager) {
    super(manager);
    this.decoderPath = "";
    this.decoderConfig = {};
    this.decoderBinary = null;
    this.decoderPending = null;
    this.workerLimit = 4;
    this.workerPool = [];
    this.workerNextTaskID = 1;
    this.workerSourceURL = "";
    this.defaultAttributeIDs = {
      position: "POSITION",
      normal: "NORMAL",
      color: "COLOR",
      uv: "TEX_COORD"
    };
    this.defaultAttributeTypes = {
      position: "Float32Array",
      normal: "Float32Array",
      color: "Float32Array",
      uv: "Float32Array"
    };
  }
  setDecoderPath(path) {
    this.decoderPath = path;
    return this;
  }
  setDecoderConfig(config) {
    this.decoderConfig = config;
    return this;
  }
  setWorkerLimit(workerLimit) {
    this.workerLimit = workerLimit;
    return this;
  }
  load(url, onLoad, onProgress, onError) {
    const loader = new FileLoader2(this.manager);
    loader.setPath(this.path);
    loader.setResponseType("arraybuffer");
    loader.setRequestHeader(this.requestHeader);
    loader.setWithCredentials(this.withCredentials);
    loader.load(url, (buffer) => {
      this.parse(buffer, onLoad, onError);
    }, onProgress, onError);
  }
  parse(buffer, onLoad, onError = () => {
  }) {
    this.decodeDracoFile(buffer, onLoad, null, null, SRGBColorSpace2, onError).catch(onError);
  }
  decodeDracoFile(buffer, callback, attributeIDs, attributeTypes, vertexColorSpace = LinearSRGBColorSpace2, onError = () => {
  }) {
    const taskConfig = {
      attributeIDs: attributeIDs || this.defaultAttributeIDs,
      attributeTypes: attributeTypes || this.defaultAttributeTypes,
      useUniqueIDs: !!attributeIDs,
      vertexColorSpace
    };
    return this.decodeGeometry(buffer, taskConfig).then(callback).catch(onError);
  }
  decodeGeometry(buffer, taskConfig) {
    const taskKey = JSON.stringify(taskConfig);
    if (_taskCache.has(buffer)) {
      const cachedTask = _taskCache.get(buffer);
      if (cachedTask.key === taskKey) {
        return cachedTask.promise;
      } else if (buffer.byteLength === 0) {
        throw new Error(
          "THREE.DRACOLoader: Unable to re-decode a buffer with different settings. Buffer has already been transferred."
        );
      }
    }
    let worker;
    const taskID = this.workerNextTaskID++;
    const taskCost = buffer.byteLength;
    const geometryPending = this._getWorker(taskID, taskCost).then((_worker) => {
      worker = _worker;
      return new Promise((resolve, reject) => {
        worker._callbacks[taskID] = { resolve, reject };
        worker.postMessage({ type: "decode", id: taskID, taskConfig, buffer }, [buffer]);
      });
    }).then((message) => this._createGeometry(message.geometry));
    geometryPending.catch(() => true).then(() => {
      if (worker && taskID) {
        this._releaseTask(worker, taskID);
      }
    });
    _taskCache.set(buffer, {
      key: taskKey,
      promise: geometryPending
    });
    return geometryPending;
  }
  _createGeometry(geometryData) {
    const geometry = new BufferGeometry4();
    if (geometryData.index) {
      geometry.setIndex(new BufferAttribute3(geometryData.index.array, 1));
    }
    for (let i3 = 0; i3 < geometryData.attributes.length; i3++) {
      const result = geometryData.attributes[i3];
      const name = result.name;
      const array = result.array;
      const itemSize = result.itemSize;
      const attribute = new BufferAttribute3(array, itemSize);
      if (name === "color") {
        this._assignVertexColorSpace(attribute, result.vertexColorSpace);
        attribute.normalized = array instanceof Float32Array === false;
      }
      geometry.setAttribute(name, attribute);
    }
    return geometry;
  }
  _assignVertexColorSpace(attribute, inputColorSpace) {
    if (inputColorSpace !== SRGBColorSpace2) return;
    const _color = new Color2();
    for (let i3 = 0, il = attribute.count; i3 < il; i3++) {
      _color.fromBufferAttribute(attribute, i3);
      ColorManagement2.toWorkingColorSpace(_color, SRGBColorSpace2);
      attribute.setXYZ(i3, _color.r, _color.g, _color.b);
    }
  }
  _loadLibrary(url, responseType) {
    const loader = new FileLoader2(this.manager);
    loader.setPath(this.decoderPath);
    loader.setResponseType(responseType);
    loader.setWithCredentials(this.withCredentials);
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, void 0, reject);
    });
  }
  preload() {
    this._initDecoder();
    return this;
  }
  _initDecoder() {
    if (this.decoderPending) return this.decoderPending;
    const useJS = typeof WebAssembly !== "object" || this.decoderConfig.type === "js";
    const librariesPending = [];
    if (useJS) {
      librariesPending.push(this._loadLibrary("draco_decoder.js", "text"));
    } else {
      librariesPending.push(this._loadLibrary("draco_wasm_wrapper.js", "text"));
      librariesPending.push(this._loadLibrary("draco_decoder.wasm", "arraybuffer"));
    }
    this.decoderPending = Promise.all(librariesPending).then((libraries) => {
      const jsContent = libraries[0];
      if (!useJS) {
        this.decoderConfig.wasmBinary = libraries[1];
      }
      const fn = DRACOWorker.toString();
      const body = [
        "/* draco decoder */",
        jsContent,
        "",
        "/* worker */",
        fn.substring(fn.indexOf("{") + 1, fn.lastIndexOf("}"))
      ].join("\n");
      this.workerSourceURL = URL.createObjectURL(new Blob([body]));
    });
    return this.decoderPending;
  }
  _getWorker(taskID, taskCost) {
    return this._initDecoder().then(() => {
      if (this.workerPool.length < this.workerLimit) {
        const worker2 = new Worker(this.workerSourceURL);
        worker2._callbacks = {};
        worker2._taskCosts = {};
        worker2._taskLoad = 0;
        worker2.postMessage({ type: "init", decoderConfig: this.decoderConfig });
        worker2.onmessage = function(e) {
          const message = e.data;
          switch (message.type) {
            case "decode":
              worker2._callbacks[message.id].resolve(message);
              break;
            case "error":
              worker2._callbacks[message.id].reject(message);
              break;
            default:
              console.error('THREE.DRACOLoader: Unexpected message, "' + message.type + '"');
          }
        };
        this.workerPool.push(worker2);
      } else {
        this.workerPool.sort(function(a3, b5) {
          return a3._taskLoad > b5._taskLoad ? -1 : 1;
        });
      }
      const worker = this.workerPool[this.workerPool.length - 1];
      worker._taskCosts[taskID] = taskCost;
      worker._taskLoad += taskCost;
      return worker;
    });
  }
  _releaseTask(worker, taskID) {
    worker._taskLoad -= worker._taskCosts[taskID];
    delete worker._callbacks[taskID];
    delete worker._taskCosts[taskID];
  }
  debug() {
    console.log("Task load: ", this.workerPool.map((worker) => worker._taskLoad));
  }
  dispose() {
    for (let i3 = 0; i3 < this.workerPool.length; ++i3) {
      this.workerPool[i3].terminate();
    }
    this.workerPool.length = 0;
    if (this.workerSourceURL !== "") {
      URL.revokeObjectURL(this.workerSourceURL);
    }
    return this;
  }
};
function DRACOWorker() {
  let decoderConfig;
  let decoderPending;
  onmessage = function(e) {
    const message = e.data;
    switch (message.type) {
      case "init":
        decoderConfig = message.decoderConfig;
        decoderPending = new Promise(function(resolve) {
          decoderConfig.onModuleLoaded = function(draco) {
            resolve({ draco });
          };
          DracoDecoderModule(decoderConfig);
        });
        break;
      case "decode":
        const buffer = message.buffer;
        const taskConfig = message.taskConfig;
        decoderPending.then((module) => {
          const draco = module.draco;
          const decoder = new draco.Decoder();
          try {
            const geometry = decodeGeometry(draco, decoder, new Int8Array(buffer), taskConfig);
            const buffers = geometry.attributes.map((attr) => attr.array.buffer);
            if (geometry.index) buffers.push(geometry.index.array.buffer);
            self.postMessage({ type: "decode", id: message.id, geometry }, buffers);
          } catch (error) {
            console.error(error);
            self.postMessage({ type: "error", id: message.id, error: error.message });
          } finally {
            draco.destroy(decoder);
          }
        });
        break;
    }
  };
  function decodeGeometry(draco, decoder, array, taskConfig) {
    const attributeIDs = taskConfig.attributeIDs;
    const attributeTypes = taskConfig.attributeTypes;
    let dracoGeometry;
    let decodingStatus;
    const geometryType = decoder.GetEncodedGeometryType(array);
    if (geometryType === draco.TRIANGULAR_MESH) {
      dracoGeometry = new draco.Mesh();
      decodingStatus = decoder.DecodeArrayToMesh(array, array.byteLength, dracoGeometry);
    } else if (geometryType === draco.POINT_CLOUD) {
      dracoGeometry = new draco.PointCloud();
      decodingStatus = decoder.DecodeArrayToPointCloud(array, array.byteLength, dracoGeometry);
    } else {
      throw new Error("THREE.DRACOLoader: Unexpected geometry type.");
    }
    if (!decodingStatus.ok() || dracoGeometry.ptr === 0) {
      throw new Error("THREE.DRACOLoader: Decoding failed: " + decodingStatus.error_msg());
    }
    const geometry = { index: null, attributes: [] };
    for (const attributeName in attributeIDs) {
      const attributeType = self[attributeTypes[attributeName]];
      let attribute;
      let attributeID;
      if (taskConfig.useUniqueIDs) {
        attributeID = attributeIDs[attributeName];
        attribute = decoder.GetAttributeByUniqueId(dracoGeometry, attributeID);
      } else {
        attributeID = decoder.GetAttributeId(dracoGeometry, draco[attributeIDs[attributeName]]);
        if (attributeID === -1) continue;
        attribute = decoder.GetAttribute(dracoGeometry, attributeID);
      }
      const attributeResult = decodeAttribute(draco, decoder, dracoGeometry, attributeName, attributeType, attribute);
      if (attributeName === "color") {
        attributeResult.vertexColorSpace = taskConfig.vertexColorSpace;
      }
      geometry.attributes.push(attributeResult);
    }
    if (geometryType === draco.TRIANGULAR_MESH) {
      geometry.index = decodeIndex(draco, decoder, dracoGeometry);
    }
    draco.destroy(dracoGeometry);
    return geometry;
  }
  function decodeIndex(draco, decoder, dracoGeometry) {
    const numFaces = dracoGeometry.num_faces();
    const numIndices = numFaces * 3;
    const byteLength = numIndices * 4;
    const ptr = draco._malloc(byteLength);
    decoder.GetTrianglesUInt32Array(dracoGeometry, byteLength, ptr);
    const index = new Uint32Array(draco.HEAPF32.buffer, ptr, numIndices).slice();
    draco._free(ptr);
    return { array: index, itemSize: 1 };
  }
  function decodeAttribute(draco, decoder, dracoGeometry, attributeName, attributeType, attribute) {
    const numComponents = attribute.num_components();
    const numPoints = dracoGeometry.num_points();
    const numValues = numPoints * numComponents;
    const byteLength = numValues * attributeType.BYTES_PER_ELEMENT;
    const dataType = getDracoDataType(draco, attributeType);
    const ptr = draco._malloc(byteLength);
    decoder.GetAttributeDataArrayForAllPoints(dracoGeometry, attribute, dataType, byteLength, ptr);
    const array = new attributeType(draco.HEAPF32.buffer, ptr, numValues).slice();
    draco._free(ptr);
    return {
      name: attributeName,
      array,
      itemSize: numComponents
    };
  }
  function getDracoDataType(draco, attributeType) {
    switch (attributeType) {
      case Float32Array:
        return draco.DT_FLOAT32;
      case Int8Array:
        return draco.DT_INT8;
      case Int16Array:
        return draco.DT_INT16;
      case Int32Array:
        return draco.DT_INT32;
      case Uint8Array:
        return draco.DT_UINT8;
      case Uint16Array:
        return draco.DT_UINT16;
      case Uint32Array:
        return draco.DT_UINT32;
    }
  }
}
export {
  d2 as CesiumIonAuthPlugin,
  DRACOLoader,
  yi as GLTFExtensionsPlugin,
  u3 as GoogleCloudAuthPlugin,
  Fi as TilesFadePlugin,
  on as TilesRenderer
};
