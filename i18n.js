/* G&S GymLogs languages.
 * The app is written in English. In French, i18n-fr.js supplies the words and this file applies them to
 * the text and labels as each screen is drawn, so the app's own logic keeps working in English.
 * Lookup order: exact phrase, labels (muscle groups, equipment, muscles, levels), exercise names,
 * labels joined by " · " or " — ", then phrase patterns where {n} is a number and {x} is text.
 *
 *   GymlogI18n.lang    'en' or 'fr'
 *   GymlogI18n.locale  for dates and numbers (undefined = the phone's own format)
 *   GymlogI18n.t(text) the text in the current language
 *   GymlogI18n.name(exerciseName)
 *   GymlogI18n.fold(text)  lower case without accents, for search
 *   GymlogI18n.setLang('fr' | 'en')  saves the choice and reloads
 */
(function (root) {
  'use strict';
  var KEY = 'gymlog_pwa_v1';
  var NAMES = {en: 'English', fr: 'Français'};

  function chosen() {
    try {
      var s = (JSON.parse(root.localStorage.getItem(KEY) || '{}').settings) || {};
      if (s.lang === 'fr' || s.lang === 'en') return s.lang;
    } catch (e) { /* first launch or private mode */ }
    var nav = root.navigator || {}, first = (nav.languages && nav.languages[0]) || nav.language || '';
    return /^fr\b/i.test(first) ? 'fr' : 'en';
  }

  var lang = chosen(), D = null, patterns = null, cache = new Map();

  function fold(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  // ---------------------------------------------------------------- dictionary
  function data() {
    if (D || lang !== 'fr') return D;
    D = root.GYMLOG_FR || null;
    if (!D) return null;
    patterns = [];
    Object.keys(D.ui).forEach(function (key) {
      if (key.indexOf('{n}') < 0 && key.indexOf('{x}') < 0) return;
      var kinds = [], src = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{(n|x)\\\}/g, function (m, k) {
        kinds.push(k);
        return k === 'n' ? '([+\\-−]?\\d+(?:[.,:  ]\\d+)*)' : '(.+?)';
      });
      patterns.push({re: new RegExp('^' + src + '$'), kinds: kinds, out: D.ui[key], weight: key.replace(/\{[nx]\}/g, '').length});
    });
    patterns.sort(function (a, b) { return b.weight - a.weight; });
    return D;
  }

  function cap(t, like) { return like && like[0] !== like[0].toLowerCase() ? t.charAt(0).toUpperCase() + t.slice(1) : t; }

  function term(k) {
    var v = D.groups[k] || D.equipment[k] || D.difficulty[k];
    if (v) return v;
    var m = D.muscles[k.toLowerCase()];
    return m ? cap(m, k) : null;
  }

  function exerciseName(k) {
    var m = /^(.*?)(?: — (.+)| \(([^()]+)\))?$/.exec(k);
    if (!m) return null;
    var base = D.names[m[1]];
    if (!base) return null;
    if (m[2]) return base + ' — ' + (D.qual[m[2]] || term(m[2]) || core(m[2]));
    if (m[3]) return base + ' (' + (D.qual[m[3]] || term(m[3]) || core(m[3])) + ')';
    return base;
  }

  function number(s) { return s.replace(/(\d)\.(\d)/g, '$1,$2'); }

  function list(s) {
    if (s.indexOf(', ') > 0) {
      var parts = s.split(', '), out = parts.map(core);
      if (out.some(function (p, i) { return p !== parts[i]; })) return out.join(', ');
    }
    return core(s);
  }

  function joined(k, sep) {
    if (k.indexOf(sep) < 0) return null;
    var parts = k.split(sep), out = parts.map(core);
    return out.some(function (p, i) { return p !== parts[i]; }) ? out.join(sep) : null;
  }

  function core(k) {
    if (!k) return k;
    var u = D.ui[k];
    if (u != null) return u;
    // A label cut at a separator, e.g. "Barbell ·" before a highlighted part.
    var edge = /^(\u00b7 )?(.*?)( \u00b7)?$/.exec(k);
    if (edge && (edge[1] || edge[3]) && edge[2]) return (edge[1] || '') + core(edge[2]) + (edge[3] || '');
    var v = term(k) || exerciseName(k) || joined(k, ' · ') || joined(k, ' — ');
    if (v) return v;
    for (var i = 0; i < patterns.length; i++) {
      var p = patterns[i], m = p.re.exec(k);
      if (!m) continue;
      var vals = p.kinds.map(function (kind, j) { return kind === 'n' ? number(m[j + 1]) : list(m[j + 1]); }), next = 0;
      return p.out.replace(/\{(\d|n|x)\}/g, function (t, w) {
        if (/\d/.test(w)) return vals[+w - 1] != null ? vals[+w - 1] : t;
        return vals[next] != null ? vals[next++] : t;
      });
    }
    return k;
  }

  function t(s) {
    if (lang === 'en' || s == null || !data()) return s;
    s = String(s);
    var hit = cache.get(s);
    if (hit != null) return hit;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), out = m[2] && /[A-Za-z]/.test(m[2]) ? m[1] + core(m[2]) + m[3] : s;
    if (cache.size > 6000) cache.clear();
    cache.set(s, out);
    return out;
  }

  function name(s) { return lang === 'en' || !data() ? s : (exerciseName(String(s)) || s); }

  // ---------------------------------------------------------------- the page
  var SKIP = {SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1};
  var ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
  var written = new WeakMap();

  function blocked(el, forAttrs) { return !el || (forAttrs ? (el.nodeName === 'SCRIPT' || el.nodeName === 'STYLE') : SKIP[el.nodeName]) || (el.closest && el.closest('[translate="no"]')); }

  function text(node) {
    var v = node.nodeValue;
    if (!v || written.get(node) === v || !/[A-Za-z]/.test(v) || blocked(node.parentNode)) return;
    var out = t(v);
    written.set(node, out);
    if (out !== v) node.nodeValue = out;
  }

  function attrs(el, only) {
    if (blocked(el, true)) return;
    var seen = written.get(el) || {};
    (only ? [only] : ATTRS).forEach(function (a) {
      var v = el.getAttribute(a);
      if (!v || seen[a] === v || !/[A-Za-z]/.test(v)) return;
      var out = t(v);
      seen[a] = out;
      if (out !== v) el.setAttribute(a, out);
    });
    if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value && seen.value !== el.value) {
      seen.value = t(el.value); el.value = seen.value;
    }
    written.set(el, seen);
  }

  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) { text(node); return; }
    if (node.nodeType !== 1 && node.nodeType !== 9) return;
    if (node.nodeType === 1) { attrs(node); if (SKIP[node.nodeName]) return; }
    var w = root.document.createTreeWalker(node, 5, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) text(n);
      else attrs(n);
    }
  }

  function start() {
    var doc = root.document;
    doc.documentElement.lang = 'fr';
    walk(doc.documentElement);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') text(m.target);
        else if (m.type === 'attributes') attrs(m.target, m.attributeName);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    }).observe(doc, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS});
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', function () { walk(doc.documentElement); });
  }

  function setLang(next) {
    if (!NAMES[next] || next === lang) return;
    try {
      var s = JSON.parse(root.localStorage.getItem(KEY) || '{}');
      s.settings = s.settings || {};
      s.settings.lang = next;
      root.localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) { return; }
    root.location.reload();
  }

  root.GymlogI18n = {
    lang: lang, locale: lang === 'fr' ? 'fr-FR' : undefined, names: NAMES,
    t: t, name: name, fold: fold, setLang: setLang,
    start: function () { if (lang === 'fr' && data()) start(); }
  };
  if (root.document) root.GymlogI18n.start();
})(typeof window !== 'undefined' ? window : globalThis);
