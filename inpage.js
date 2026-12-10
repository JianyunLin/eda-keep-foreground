/* EDA 前台保持 + HLS 分片修补 —— 运行在页面的 MAIN world，document_start 注入 */
(() => {
  "use strict";
  if (window.__edaKeepForeground) return;
  window.__edaKeepForeground = true;

  /* ---------------------------------------------------------------
   * 1) 前台 / 可见性伪装
   *    把 Page Visibility API 与焦点判断固定成“可见 + 聚焦”，
   *    并吞掉 visibilitychange / blur / pagehide 这类事件，
   *    这样窗口被别的程序挡住、切到别的标签页，站点仍然认为在前台。
   * ------------------------------------------------------------- */
  const BLOCKED = new Set([
    "visibilitychange",
    "webkitvisibilitychange",
    "mozvisibilitychange",
    "blur",
    "pagehide",
    "freeze",
  ]);
  const noop = () => {};
  const defineGetter = (obj, prop, getter) => {
    try {
      Object.defineProperty(obj, prop, { configurable: true, get: getter });
    } catch (e) {}
  };

  const D = Document.prototype;
  defineGetter(D, "hidden", () => false);
  defineGetter(D, "visibilityState", () => "visible");
  defineGetter(D, "webkitHidden", () => false);
  defineGetter(D, "webkitVisibilityState", () => "visible");
  defineGetter(D, "mozVisibilityState", () => "visible");
  try {
    Object.defineProperty(D, "onvisibilitychange", {
      configurable: true,
      get: () => null,
      set: noop,
    });
  } catch (e) {}
  try {
    D.hasFocus = () => true;
  } catch (e) {}

  const origAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (BLOCKED.has(type) && (this === document || this === window)) return;
    return origAdd.call(this, type, listener, options);
  };

  const origRemove = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    if (BLOCKED.has(type) && (this === document || this === window)) return;
    return origRemove.call(this, type, listener, options);
  };

  const origDispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event) {
    try {
      if (event && BLOCKED.has(event.type) && (this === document || this === window)) {
        return true;
      }
    } catch (e) {}
    return origDispatch.call(this, event);
  };

  /* ---------------------------------------------------------------
   * 2) HLS 分片请求修补
   *    cdncs.eda.ndhy.com 上个别 .ts 分片在某些 CDN 边缘节点稳定返回
   *    504，播放器拿到坏分片就停在原地。给分片 URL 加一个随机参数
   *    可以绕到正常节点上（同一个分片换个缓存键就能取到）。
   * ------------------------------------------------------------- */
  const isValidEdaSegment = (url) => {
    if (typeof url !== "string" || !/\.ts(\?|$)/i.test(url)) return false;
    if (url.indexOf("edar=") >= 0) return false;
    // 只处理本站 / 本 CDN 的分片，相对地址交给浏览器按当前页解析
    return /^(https?:)?\/\//i.test(url)
      ? /^https?:\/\/[^/]*eda\.ndhy\.com/i.test(url)
      : true;
  };

  const withBust = (url) =>
    url + (url.indexOf("?") >= 0 ? "&" : "?") + "edar=" + Math.random().toString(36).slice(2, 8);

  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    const args = Array.prototype.slice.call(arguments);
    try {
      if (isValidEdaSegment(url)) args[1] = withBust(url);
    } catch (e) {}
    return origOpen.apply(this, args);
  };

  if (typeof window.fetch === "function") {
    const origFetch = window.fetch;
    window.fetch = function (input, init) {
      try {
        if (typeof input === "string" && isValidEdaSegment(input)) {
          input = withBust(input);
        } else if (input && typeof input.url === "string" && isValidEdaSegment(input.url)) {
          input = new Request(withBust(input.url), input);
        }
      } catch (e) {}
      return origFetch.call(this, input, init);
    };
  }
})();
