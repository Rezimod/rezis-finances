# Mars reminders

`rules.js` decides what the owner should be reminded about. Mars loads it for the Reminders page; the Vercel project `mars-reminders` (this folder) uses the same file to send notifications to the phone while Mars is closed.

- `api/run` runs hourly, 10:00–23:00 Tbilisi. First run of the day sends the to-do list, from 21:00 the day's result, in between only urgent things and the owner's own reminders. On Vercel's free plan a run can start any time within its hour.
- `api/test` sends one test notification.
- Records are in the Mars backend, collection `rem`: own reminders, `snooze`, `prefs`, `sent`, and `sub_*` (devices).
- Environment: `MARS_URL`, `MARS_KEY`, `VAPID_PUBLIC`, `VAPID_PRIVATE`, `CRON_SECRET`. None of them belong in this repository; only the public VAPID key is in `index.html` (`PUSH_KEY`).
- Deploy: `vercel deploy --prod` from this folder. Do this whenever `rules.js` changes.
- Test: `node astroman/tools/check-reminders.mjs`.
