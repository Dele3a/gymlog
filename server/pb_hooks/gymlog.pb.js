/// <reference path="../pb_data/types.d.ts" />
// GYMLOG server rules. League points are worked out here from the stored workouts, so nobody can edit their own rank.
// PocketBase runs each handler in its own context, so shared code is loaded with require() inside the handler.

onRecordCreateRequest((e) => {
  require(`${__hooks}/gymlog-server.js`).checkWorkout(e.record);
  e.next();
}, "workouts");

onRecordUpdateRequest((e) => {
  require(`${__hooks}/gymlog-server.js`).checkWorkout(e.record);
  e.next();
}, "workouts");

onRecordAfterCreateSuccess((e) => {
  e.next();
  require(`${__hooks}/gymlog-server.js`).rescoreSafely(e.app, e.record.getString("owner"));
}, "workouts");

onRecordAfterUpdateSuccess((e) => {
  e.next();
  require(`${__hooks}/gymlog-server.js`).rescoreSafely(e.app, e.record.getString("owner"));
}, "workouts");

onRecordAfterDeleteSuccess((e) => {
  e.next();
  require(`${__hooks}/gymlog-server.js`).rescoreSafely(e.app, e.record.getString("owner"));
}, "workouts");
