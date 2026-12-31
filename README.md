# Dart Tracker

A mobile-first darts practice logger using GitHub Pages and Supabase.

## Files
- `index.html`, `styles.css`, `app.js`: web application
- `config.js`: Supabase URL and publishable key
- `schema.sql`: database tables, indexes, grants and RLS policies
- `manifest.webmanifest`, `sw.js`, `icon.svg`: installable PWA assets

## 1. Set up Supabase
1. Open the Supabase project dashboard.
2. Go to SQL Editor.
3. Paste and run all of `schema.sql`.
4. In Authentication > URL Configuration, set the Site URL to your GitHub Pages URL:
   `https://pixelairblast.github.io/dart-tracker/`
5. Add that same URL to the Redirect URLs allow-list.
6. For the first test, keep email/password authentication enabled. If email confirmation is enabled, confirm the signup email before signing in.

The browser app uses the Supabase publishable key in `config.js`. This key is designed for public client use. Security depends on RLS and grants; never add a service-role or secret key to this repository.

## 2. Publish on GitHub Pages
1. Upload all files in this folder to the root of `pixelairblast/dart-tracker`.
2. In repository Settings > Pages, choose **Deploy from a branch**.
3. Select branch `main` and folder `/ (root)`, then Save.
4. Wait for the Pages deployment to finish.
5. Open `https://pixelairblast.github.io/dart-tracker/`.

## 3. Install on iPhone
1. Open the deployed URL in Safari.
2. Tap Share.
3. Choose Add to Home Screen.
4. Launch Dart Tracker from the new home-screen icon.

## Current features
- Email/password sign-up and sign-in
- New session with adjustable planned dart count
- Optional intended number target
- Tap the dartboard to record actual landing position
- Manual entry alternative
- Immediate per-throw database save and undo
- Session score, per-dart average and three-dart average
- Session history
- Landing-position plot for board-entered darts
- Text report and CSV export

## Notes and limitations
- A manually entered dart has no physical coordinates, so it is excluded from the landing-position plot.
- The board drawing uses a standard sector order and approximate ring radii. Treat the plotted coordinates as relative training data, not a precision measurement instrument. A later calibration step can tune the ring radii to your actual board and camera/visual reference.
- Intended target is optional and is captured per throw from the session target selector. To change target during a session, select another target before recording the next dart.
- The app saves each throw immediately to Supabase. A stable internet connection is needed while recording.
- This is a personal training recorder, not an official darts scoring/referee system.
