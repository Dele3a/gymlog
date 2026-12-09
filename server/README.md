# GYMLOG server (accounts and cloud sync)

Accounts and sync run on [PocketBase](https://pocketbase.io), an open-source (MIT) backend in a single file. The app works without it: while `config.js` has no server address, the Account card stays hidden and everything is kept on the phone, as before.

The cheapest way to run it is [PocketHost](https://pockethost.io), which hosts PocketBase for you. Its free plan covers one project, which is all GYMLOG needs. You can also run PocketBase on any server you control (see the end of this page).

## What's in this folder

- `pb_migrations/1765310000_gymlog_init.js` creates the three collections the app uses and turns on PocketBase's built-in rate limits:
  - `workouts`: one record per finished workout, owned by one user.
  - `app_state`: one record per user with their plan, settings, measurements, custom exercises and achievements.
  - `league_weeks`: weekly league scores. Only the server writes these; users can read their own.
- `pb_hooks/gymlog.pb.js` checks each uploaded workout (sensible dates, weights and reps) and recalculates the user's league weeks after every change, so ranks can't be edited by hand.
- `pb_hooks/gymlog-server.js` holds those checks and the rescoring.
- `pb_hooks/league-core.js` is the scoring engine. It must stay identical to `league-core.js` at the top of the repository, which the app uses.

Users can only read and change their own records. Deleting an account deletes all of its records.

## Set up on PocketHost

You need a computer with [Node.js](https://nodejs.org) 24 or newer for the upload step. The rest happens in a browser.

1. Sign up at [pockethost.io](https://pockethost.io) and create an instance. Its name becomes the address, for example `gymlog-yourname` gives `https://gymlog-yourname.pockethost.io`.
2. Open the instance's admin page at `https://<instance>.pockethost.io/_/` and create the superuser (admin) account. Keep this password to yourself; the app never needs it.
3. On your computer, open a terminal in this `server` folder and run:

   ```bash
   npm install -g phio tsx
   phio login
   phio link <instance>
   phio deploy
   ```

   `phio login` asks for your PocketHost email and password. `phio link` writes a `.phioconfig` file here; commit it so later uploads go to the same instance. `phio deploy` uploads `pb_hooks` and `pb_migrations` and never touches the data.
4. In the PocketHost dashboard, restart (power-cycle) the instance. PocketHost restarts it by itself when hooks change, but that can happen before the upload finishes and leave the old code running.
5. Back in the admin page, check that **Collections** now lists `workouts`, `app_state` and `league_weeks`.
6. Put the instance address in `config.js` at the top of the repository:

   ```js
   window.GYMLOG_CONFIG = Object.assign({server: 'https://<instance>.pockethost.io'}, window.GYMLOG_CONFIG || {});
   ```

   Then bump `CACHE` in `sw.js` and publish as usual. The Account card appears under Settings.

Before PocketHost retires it on February 6, 2027, SFTP also works for step 3: host `ftp.pockethost.io`, port 2222, your PocketHost email as the username, and an Ed25519 key added in the dashboard. Upload `pb_hooks` and `pb_migrations` into your instance's folder.

### Password reset emails

"Forgot password" sends an email, so PocketBase needs mail settings. In the admin page, open **Settings → Mail settings**, enter the sender address and an SMTP service (many have a free tier), and send a test email. Until this is set, sign-up and sign-in still work but reset emails may not arrive.

### Updating the server later

When a change touches `server/`, run `phio deploy` from this folder again and restart the instance. New files in `pb_migrations` run once, in order, when PocketBase starts. Never edit or rename a migration that has already run; add a new one instead.

## Run it on your own server instead

1. Download PocketBase v0.40 or newer from its [releases page](https://github.com/pocketbase/pocketbase/releases) onto the server.
2. Copy `pb_hooks` and `pb_migrations` next to the `pocketbase` file.
3. Start it with `./pocketbase serve --http=0.0.0.0:8090` behind a web server that adds HTTPS (Caddy does this automatically). Browsers only allow the app, which is served over HTTPS, to talk to an HTTPS server.
4. Create the superuser at `https://<your-domain>/_/` and follow steps 5 and 6 above.
5. Back up the `pb_data` folder regularly. It holds every account and workout.

## Privacy notes

- The server stores the account's name, email and hashed password, plus workouts, plan, settings and league scores. Nothing else. Emails are hidden from other users.
- The app keeps the sign-in token on the phone only. It is never included in exported backups.
- Users can delete their account and all of its data from Settings → Account.
