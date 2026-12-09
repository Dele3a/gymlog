/// <reference path="../pb_data/types.d.ts" />
// GYMLOG tables. Each person can only read and write their own records.
//   workouts      one record per finished workout (sid = the app's workout id); deletions are kept as tombstones
//   app_state     one record per person: plan, settings, measurements, XP and league name
//   league_weeks  weekly scores and divisions, written only by the server hook (pb_hooks/gymlog.pb.js)
// Deleting an account deletes all three (cascadeDelete on owner).
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const owner = () => ({name: "owner", type: "relation", required: true, collectionId: users.id, cascadeDelete: true, maxSelect: 1});
  const stamps = () => [
    {name: "created", type: "autodate", onCreate: true, onUpdate: false},
    {name: "updated", type: "autodate", onCreate: true, onUpdate: true}];
  const own = "owner = @request.auth.id";
  const create = "@request.auth.id != '' && @request.body.owner = @request.auth.id";
  const update = "owner = @request.auth.id && (@request.body.owner:isset = false || @request.body.owner = @request.auth.id)";

  app.save(new Collection({
    type: "base", name: "workouts",
    listRule: own, viewRule: own, createRule: create, updateRule: update, deleteRule: own,
    fields: [owner(),
      {name: "sid", type: "text", required: true, max: 64, pattern: "^[A-Za-z0-9_.:-]+$"},
      {name: "ts", type: "number", required: true},
      {name: "tzo", type: "number", min: -840, max: 840},
      {name: "data", type: "json", maxSize: 262144},
      {name: "deleted", type: "bool"}].concat(stamps()),
    indexes: [
      "CREATE UNIQUE INDEX idx_workouts_owner_sid ON workouts (owner, sid)",
      "CREATE INDEX idx_workouts_owner_updated ON workouts (owner, updated)"]
  }));

  app.save(new Collection({
    type: "base", name: "app_state",
    listRule: own, viewRule: own, createRule: create, updateRule: update, deleteRule: own,
    fields: [owner(),
      {name: "data", type: "json", maxSize: 5242880},
      {name: "changedAt", type: "number"}].concat(stamps()),
    indexes: ["CREATE UNIQUE INDEX idx_app_state_owner ON app_state (owner)"]
  }));

  app.save(new Collection({
    type: "base", name: "league_weeks",
    listRule: own, viewRule: own, createRule: null, updateRule: null, deleteRule: null,
    fields: [owner(),
      {name: "week", type: "text", required: true, max: 10},
      {name: "score", type: "number"}, {name: "work", type: "number"}, {name: "days", type: "number"},
      {name: "prs", type: "number"}, {name: "balance", type: "number"},
      {name: "division", type: "number"}, {name: "outcome", type: "text", max: 8},
      {name: "final", type: "bool"}].concat(stamps()),
    indexes: ["CREATE UNIQUE INDEX idx_league_weeks_owner_week ON league_weeks (owner, week)"]
  }));

  // Built-in rate limiter: slows down password guessing and request floods.
  const settings = app.settings();
  settings.meta.appName = "GYMLOG";
  settings.rateLimits.enabled = true;
  app.save(settings);
}, (app) => {
  ["league_weeks", "app_state", "workouts"].forEach((name) => {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (e) {}
  });
});
