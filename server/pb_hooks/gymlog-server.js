// GYMLOG server logic, loaded by gymlog.pb.js. Uses the same league engine as the app (league-core.js).
const LG = require(`${__hooks}/league-core.js`);
const DAY_MS = 86400000;

function parseJson(raw) {
  const text = toString(raw);
  if (!text) return null;
  return JSON.parse(text);
}

// Reject workouts that could not have happened, before they are stored.
function checkWorkout(record) {
  const ts = record.getFloat("ts");
  if (!(ts > Date.UTC(2000, 0, 1)) || ts > Date.now() + 2 * DAY_MS) throw new BadRequestError("The workout date looks wrong.");
  if (record.getBool("deleted")) return;
  let data;
  try { data = parseJson(record.get("data")); } catch (err) { throw new BadRequestError("The workout data is not valid JSON."); }
  if (!data || typeof data !== "object" || !Array.isArray(data.details)) throw new BadRequestError("The workout has no sets.");
  if (data.details.length > 400) throw new BadRequestError("A workout can hold at most 400 sets.");
  for (let i = 0; i < data.details.length; i++) {
    const x = data.details[i] || {}, w = Number(x.weight) || 0, r = Number(x.reps) || 0;
    if (w < 0 || w > 2000 || r < 0 || r > 1000) throw new BadRequestError("A set has an impossible weight or rep count.");
  }
}

// Recompute every week for one person and store the result in league_weeks.
function rescore(app, ownerId) {
  if (!ownerId) return;
  try { app.findRecordById("users", ownerId); } catch (err) { return; } // account is being deleted
  const recs = app.findRecordsByFilter("workouts", "owner = {:o} && deleted = false", "ts", 0, 0, {o: ownerId});
  const history = [];
  let lastOffset = 0;
  recs.forEach((rec) => {
    let data = null;
    try { data = parseJson(rec.get("data")); } catch (err) { return; }
    if (!data || !Array.isArray(data.details)) return;
    lastOffset = rec.getFloat("tzo");
    history.push({timestamp: rec.getFloat("ts"), tzo: lastOffset, details: data.details});
  });
  const L = LG.computeLeague(history, Date.now(), () => lastOffset);
  const want = {};
  L.results.forEach((r) => { want[r.key] = {s: r.score, division: r.after, outcome: r.outcome, final: true}; });
  if (L.current && history.length) want[L.current.key] = {s: L.current.score, division: L.current.div, outcome: "", final: false};

  const coll = app.findCollectionByNameOrId("league_weeks");
  const have = {};
  app.findRecordsByFilter("league_weeks", "owner = {:o}", "", 0, 0, {o: ownerId}).forEach((rec) => {
    const k = rec.getString("week");
    if (!want[k] || have[k]) app.delete(rec); else have[k] = rec;
  });
  Object.keys(want).forEach((k) => {
    const w = want[k], rec = have[k] || new Record(coll);
    const values = {owner: ownerId, week: k, score: w.s.total, work: w.s.work, days: w.s.days, prs: w.s.prs, balance: w.s.balance,
      division: w.division, outcome: w.outcome, final: w.final};
    let changed = !have[k];
    Object.keys(values).forEach((f) => {
      if (changed || String(rec.get(f)) !== String(values[f])) { rec.set(f, values[f]); changed = true; }
    });
    if (changed) app.save(rec);
  });
}

function rescoreSafely(app, ownerId) {
  try { rescore(app, ownerId); }
  catch (err) { app.logger().error("GYMLOG rescore failed", "owner", ownerId, "error", String(err)); }
}

module.exports = {checkWorkout: checkWorkout, rescore: rescore, rescoreSafely: rescoreSafely};
