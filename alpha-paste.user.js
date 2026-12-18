// ==UserScript==
// @name         阿尔法答题平台粘贴解锁
// @namespace    https://github.com/SixConStar/alpha-paste
// @version      1.1
// @description  解除 alphacoding.cn 代码区禁止粘贴：CM5 beforeChange(origin==="paste") 改走 +input、Vue props disablePaste 置 false、清除内联 onpaste
// @author       六连星港AI破解
// @homepageURL  https://github.com/SixConStar/alpha-paste
// @supportURL   https://github.com/SixConStar/alpha-paste/issues
// @updateURL    https://raw.githubusercontent.com/SixConStar/alpha-paste/main/alpha-paste.user.js
// @downloadURL  https://raw.githubusercontent.com/SixConStar/alpha-paste/main/alpha-paste.user.js
// @license      MIT
// @match        *://*.alphacoding.cn/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const LOG = '[alpha-paste]';
  const seen = new WeakMap(); // wrap -> true（已处理过）
  let propFlipped = 0;

  /* ---------- 0. 让题目文字可选中（部分页面挂了 user-select:none） ---------- */
  function allowSelect() {
    try {
      const s = document.createElement('style');
      s.textContent = '*, body, .exercise, .RichContent { user-select: text !important; -webkit-user-select: text !important; }';
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { /* ignore */ }
  }

  /* ---------- 1. 关闭 Vue 组件上的 disablePaste prop ----------
     CodeMirrorEditor 的拦截条件是 te.disablePaste，
     te 是 shallowReadonly(instance.props)，改 instance.props（响应式原对象）即可生效。 */
  function flipProps(el) {
    let inst = el && el.__vueParentComponent;
    let guard = 0;
    while (inst && guard++ < 40) {
      const p = inst.props;
      if (p && Object.prototype.hasOwnProperty.call(p, 'disablePaste')) {
        try {
          if (p.disablePaste) {
            p.disablePaste = false;
            propFlipped++;
            console.log(LOG, 'disablePaste -> false', inst);
          }
          return true;
        } catch (e) { /* readonly 时忽略，靠第 2 步 */ }
      }
      inst = inst.parent;
    }
    return false;
  }

  /* ---------- 2. 取出粘贴文本 ---------- */
  function clipText(e) {
    try {
      const dt = e.clipboardData || window.clipboardData;
      if (dt) return dt.getData('text/plain') || dt.getData('Text') || dt.getData('text') || '';
    } catch (_) {}
    return '';
  }

  /* ---------- 3. 往 CodeMirror 5 里插入（origin 用 +input，绕过 beforeChange 的 paste 判定） ---------- */
  function insertIntoCM(wrap, text) {
    const cm = wrap && wrap.CodeMirror;
    if (cm && typeof cm.replaceSelection === 'function') {
      cm.focus();
      // 有选区就替换选区，无选区就插在光标处；collapse="end" 让光标停在文本末尾
      cm.replaceSelection(text, 'end', '+input');
      // 触发一次 change 通知（replaceSelection 已内部触发，这里只是保底）
      return true;
    }
    return false;
  }

  /* ---------- 4. 兜底：非 CM 的输入框 / contenteditable ---------- */
  function nativeInsert(target, text) {
    if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
      const proto = target.tagName === 'TEXTAREA'
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      const start = target.selectionStart, end = target.selectionEnd;
      const v = target.value;
      setter.call(target, v.slice(0, start) + text + v.slice(end));
      target.selectionStart = target.selectionEnd = start + text.length;
      target.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
    try { return document.execCommand('insertText', false, text); } catch (_) { return false; }
  }

  /* ---------- 5. 捕获阶段接管 paste ---------- */
  function onPaste(e) {
    const target = e.target;
    const wrap = target && target.closest ? target.closest('.CodeMirror') : null;
    const text = clipText(e);

    if (wrap) {
      // 代码区：页面永远收不到这次 paste，浏览器默认动作也取消，改由我们以 +input 写入
      e.preventDefault();
      e.stopImmediatePropagation();
      if (text) {
        if (!insertIntoCM(wrap, text)) nativeInsert(wrap.querySelector('textarea'), text);
      }
      return;
    }

    const editable = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    if (editable || (target && target.closest && target.closest('input, textarea, [contenteditable]'))) {
      // 普通输入框（填空题）：只把事件截住，不 preventDefault —— 浏览器照常粘，Vue 从 input 事件同步
      e.stopImmediatePropagation();
    }
  }

  /* ---------- 6. 清掉内联处理器（onpaste / oncopy / oncut ...） ---------- */
  const INLINE = ['onpaste', 'oncopy', 'oncut', 'ondragstart', 'ondragenter', 'ondragover'];
  function strip(el) {
    if (!el || el.nodeType !== 1) return;
    for (const k of INLINE) { try { if (el[k]) el[k] = null; } catch (_) {} }
  }
  function sweep(root) {
    if (!root || root.nodeType !== 1) return;
    strip(root);
    try {
      root.querySelectorAll('input, textarea, [contenteditable], [onpaste], [oncopy], [oncut]').forEach(strip);
    } catch (_) {}
  }

  /* ---------- 7. 编辑器挂载后立即关 prop（进一步放开 CM 原生粘贴） ---------- */
  function hookEditors() {
    document.querySelectorAll('.CodeMirror').forEach(function (wrap) {
      if (seen.has(wrap)) return;
      seen.set(wrap, true);
      flipProps(wrap.parentElement || wrap);
      console.log(LOG, '编辑器已接管', wrap);
    });
  }

  /* ---------- 8. 手动改名：window.alphaPaste('代码') / Alt+V ---------- */
  window.alphaPaste = function (text) {
    const wrap = document.querySelector('.CodeMirror');
    if (!wrap) return console.warn(LOG, '未找到编辑器，点一下代码区再试');
    if (text == null) text = '';
    insertIntoCM(wrap, String(text));
    console.log(LOG, '已写入 ' + String(text).length + ' 字符');
    return true;
  };

  function onKeydown(e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'v' || e.key === 'V')) {
      const wrap = document.querySelector('.CodeMirror');
      if (!wrap) return;
      e.preventDefault();
      navigator.clipboard.readText().then(function (t) {
        if (t) insertIntoCM(wrap, t);
      }).catch(function () {
        console.warn(LOG, '读不到剪贴板，直接用 Ctrl+V');
      });
    }
  }

  /* ---------- 9. 装配 ---------- */
  function boot() {
    allowSelect();
    document.addEventListener('paste', onPaste, true);
    document.addEventListener('copy', function (e) { e.stopImmediatePropagation(); }, true); // 允许复制自己的代码
    document.addEventListener('cut', function (e) { e.stopImmediatePropagation(); }, true);
    document.addEventListener('focusin', function (e) { strip(e.target); }, true);
    document.addEventListener('keydown', onKeydown, true);
    sweep(document.body || document.documentElement);

    const mo = new MutationObserver(function () {
      sweep(document.body || document.documentElement);
      hookEditors();
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });

    // 兜底轮询：路由切换、重新挂载组件时再关一次 prop
    setInterval(function () { sweep(document.body); hookEditors(); }, 1500);

    console.log(LOG, '已启用：Ctrl+V 直接粘，Alt+V 也可以，window.alphaPaste("...") 可用');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
    // document-start 阶段就挂 paste 捕获，避免首屏漏掉
    document.addEventListener('paste', onPaste, true);
  } else {
    boot();
  }
})();
const LOG = '[alpha-paste]';
  // ↓↓↓ 加这三行：填空 input 优先，且抢在 document 之前
  window.addEventListener('paste', function (e) {
    if (e.target && e.target.tagName === 'INPUT') e.stopImmediatePropagation();
  }, true);
  // ↑↑↑