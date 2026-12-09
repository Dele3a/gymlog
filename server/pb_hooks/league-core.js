/* GYMLOG league engine, shared by the app (window.GymlogLeague) and the server hook (require).
 * Fair by design: the weight on the bar never scores. Points come from completed working sets (with
 * diminishing returns per muscle), training days, new bests against your own record, and muscle balance.
 * Weeks run Monday to Sunday in the lifter's own time zone: every workout carries its offset in minutes
 * east of UTC (tzo), so the phone and the server put each workout in the same week.
 * Keep server/pb_hooks/league-core.js identical to this file. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GymlogLeague = api;
})(this, function () {
  'use strict';
  var DIVISIONS = [
    {name: 'Iron', plate: '5', color: '#6b7480', keep: 0, up: 250},
    {name: 'Green', plate: '10', color: '#2fb36c', keep: 200, up: 380},
    {name: 'Yellow', plate: '15', color: '#f2c230', keep: 330, up: 480},
    {name: 'Blue', plate: '20', color: '#2f6fe4', keep: 430, up: 580},
    {name: 'Red', plate: '25', color: '#df4237', keep: 530, up: 680},
    {name: 'Champion', plate: '', color: '#d6b878', keep: 630, up: null}];
  var SCORE_MAX = {work: 300, days: 240, prs: 180, balance: 100}, SCORE_TOTAL = 820, DAY_POINTS = [80, 70, 50, 40];
  var BALANCE_GROUPS = [['Push', /chest|pector|shoulder|delt|tricep/i], ['Pull', /back|lat|trap|rhomboid|bicep|forearm|brachi/i], ['Legs', /quad|hamstring|glute|calf|calves|adductor|abductor|leg/i], ['Core', /core|ab|oblique/i]];
  var DAY_MS = 86400000;

  function normalizeName(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); }
  // Local wall-clock time, read with the getUTC* methods.
  function local(t, off) { return new Date(t + (off || 0) * 60000); }
  function dayKey(t, off) { return ymd(local(t, off)); }
  function weekKey(t, off) { var d = local(t, off); return ymd(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7))); }
  function addWeeks(key, n) { var p = key.split('-').map(Number); return ymd(new Date(Date.UTC(p[0], p[1] - 1, p[2] + 7 * n))); }
  // UTC time at which the week starts (local Monday 00:00).
  function weekStartMs(key, off) { var p = key.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) - (off || 0) * 60000; }
  function balanceGroupOf(m) { var s = String(m || ''); for (var i = 0; i < BALANCE_GROUPS.length; i++) if (BALANCE_GROUPS[i][1].test(s)) return BALANCE_GROUPS[i][0]; return null; }
  function bestRepsAtOrAbove(list, w) { var best = null; (list || []).forEach(function (p) { if (p[0] >= w - 1e-9 && (best === null || p[1] > best)) best = p[1]; }); return best; }

  // Score one week. bests/repBests hold the lifter's records from before this week; they are updated afterwards.
  function scoreWeek(sessions, bests, repBests) {
    var perMuscle = {}, daySets = {}, groupSets = {Push: 0, Pull: 0, Legs: 0, Core: 0}, prAward = {}, typos = [], updates = [], odd = {}, work = 0, sets = 0;
    sessions.forEach(function (s) {
      var n = 0;
      (s.h.details || []).forEach(function (x) {
        if (!x || !x.done || x.setType === 'warmup') return;
        var r = Number(x.reps); if (!isFinite(r) || r < 1 || r > 1000) return;
        var w = Math.max(0, Number(x.weight) || 0), m = x.muscle || 'Other', c = (perMuscle[m] = (perMuscle[m] || 0) + 1); n++; sets++;
        work += c <= 10 ? 6 : c <= 20 ? 3 : 0;
        var g = balanceGroupOf(m); if (g) groupSets[g]++;
        var ex = normalizeName(x.exercise); if (!ex || (x.setType && x.setType !== 'working')) return;
        var e = w > 0 && r <= 12 ? w * (1 + r / 30) : 0, prev = bests[ex], prevR = bestRepsAtOrAbove(repBests[ex], w), pts = 0, kind = '';
        // A jump of more than 15% in estimated max (or double the reps) looks like a typo: no points, and it only
        // becomes the new record if it shows up in 2+ sets that week.
        if ((e > 0 && prev > 0 && e > prev * 1.15) || (prevR !== null && prevR >= 5 && r > prevR * 2)) { (odd[ex] = odd[ex] || []).push([ex, e, w, r, x.exercise]); return; }
        if (e > 0 && prev > 0 && e > prev + 1e-9) { pts = 30; kind = 'Estimated max'; }
        else if (prevR !== null && r > prevR) { pts = 15; kind = 'Reps'; }
        if (pts && (!prAward[ex] || prAward[ex].pts < pts)) prAward[ex] = {pts: pts, kind: kind, name: x.exercise};
        updates.push([ex, e, w, r]);
      });
      if (n) { var dk = dayKey(s.t, s.off); daySets[dk] = (daySets[dk] || 0) + n; }
    });
    Object.keys(odd).forEach(function (k) { var list = odd[k]; if (list.length >= 2) list.forEach(function (u) { updates.push(u); }); else typos.push(list[0][4] + ' ' + (+list[0][2].toFixed(2)) + ' × ' + list[0][3]); });
    updates.forEach(function (u) { var ex = u[0], e = u[1], w = u[2], r = u[3]; if (e > (bests[ex] || 0)) bests[ex] = e; var l = repBests[ex] || (repBests[ex] = []), q = null; for (var i = 0; i < l.length; i++) if (l[i][0] === w) { q = l[i]; break; } if (q) { if (r > q[1]) q[1] = r; } else l.push([w, r]); });
    var days = Object.keys(daySets).filter(function (k) { return daySets[k] >= 3; }).length, prList = Object.keys(prAward).map(function (k) { return prAward[k]; });
    var out = {
      work: Math.min(SCORE_MAX.work, work),
      days: DAY_POINTS.slice(0, days).reduce(function (a, b) { return a + b; }, 0),
      prs: Math.min(SCORE_MAX.prs, prList.reduce(function (a, p) { return a + p.pts; }, 0)),
      balance: BALANCE_GROUPS.filter(function (g) { return groupSets[g[0]] >= 4; }).length * 25
    };
    out.total = out.work + out.days + out.prs + out.balance;
    out.sets = sets; out.trainingDays = days; out.prList = prList; out.typos = typos; out.groupSets = groupSets; out.perMuscle = perMuscle;
    return out;
  }

  // Replay every week from the first workout to now: score, then promote, hold, use the rest pass or drop.
  // history: [{timestamp, details, tzo?}]. offsetAt(t): the offset to use for a workout without tzo, and for "now".
  function computeLeague(history, now, offsetAt) {
    var off = typeof offsetAt === 'function' ? offsetAt : function () { return 0; };
    var hist = (history || []).map(function (h) { var t = Number(h.timestamp) || new Date(h.date).getTime(); return {h: h, t: t, off: typeof h.tzo === 'number' ? h.tzo : off(t)}; })
      .filter(function (x) { return isFinite(x.t); }).sort(function (a, b) { return a.t - b.t; });
    var nowKey = weekKey(now, off(now)), byWeek = {};
    hist.forEach(function (x) { var k = weekKey(x.t, x.off); (byWeek[k] = byWeek[k] || []).push(x); });
    var bests = {}, repBests = {}, results = [], div = 0, pass = 0, run = 0, streak = 0, current = null, guard = 0;
    var first = hist.length ? weekKey(hist[0].t, hist[0].off) : nowKey;
    for (var k = first; guard++ < 600; k = addWeeks(k, 1)) {
      var sessions = byWeek[k] || [], sc = scoreWeek(sessions, bests, repBests);
      if (k >= nowKey) { current = {key: k, score: sc, div: div}; break; }
      var d = DIVISIONS[div], before = div, outcome;
      if (d.up !== null && sc.total >= d.up) { outcome = 'up'; div++; }
      else if (div === 0 || sc.total >= d.keep) outcome = 'hold';
      else if (pass > 0) { outcome = 'pass'; pass--; }
      else { outcome = 'down'; div--; }
      streak = outcome === 'down' ? 0 : sessions.length ? streak + 1 : streak;
      run = sessions.length ? run + 1 : 0; if (run && run % 4 === 0) pass = 1;
      results.push({key: k, score: sc, before: before, after: div, outcome: outcome});
    }
    var best = results.reduce(function (m, r) { return r.score.total > (m ? m.score.total : -1) ? r : m; }, null);
    return {results: results, current: current, div: div, pass: pass, streak: streak, best: best, last: results[results.length - 1] || null,
      bestDiv: results.reduce(function (m, r) { return Math.max(m, r.after); }, 0)};
  }

  return {DIVISIONS: DIVISIONS, SCORE_MAX: SCORE_MAX, SCORE_TOTAL: SCORE_TOTAL, DAY_POINTS: DAY_POINTS, BALANCE_GROUPS: BALANCE_GROUPS, DAY_MS: DAY_MS,
    normalizeName: normalizeName, dayKey: dayKey, weekKey: weekKey, addWeeks: addWeeks, weekStartMs: weekStartMs, balanceGroupOf: balanceGroupOf,
    scoreWeek: scoreWeek, computeLeague: computeLeague};
});
