GENESIS 2.0 WEBSITE — DEPLOY GUIDE
==================================

FOLDER
  server.js          Native Node.js server (no packages to install)
  package.json       "npm start" runs node server.js
  public/            The website (index.html, events.html, 404.html, assets/)
  apps-script/       Google Apps Script for confirmation emails

RUN LOCALLY
  node server.js     then open http://localhost:4000
  (You can also double-click public/index.html - it works without a server.)

DEPLOY ON GODADDY (cPanel Node.js hosting)
  1. cPanel > File Manager > create a folder, e.g. genesis (NOT inside public_html).
  2. Upload the ZIP into it and Extract. server.js and package.json must be
     directly inside the folder.
  3. cPanel > "Setup Node.js App" > Create Application:
        Node.js version:        16 or newer
        Application mode:       Production
        Application root:       genesis
        Application URL:        genesis20.in
        Application startup file: server.js
  4. Click Create, then Start / Restart. No "Run NPM Install" is needed.
  5. Visit https://genesis20.in and https://genesis20.in/health (shows status ok).
  After any file change, click Restart in "Setup Node.js App".

  If your plan has NO Node.js option (plain web hosting), upload the contents
  of public/ into public_html instead - the site works as static files.

GOOGLE FORM LINKS
  Already set in public/assets/js/config.js:
    KAIZEN HACK (hackathon, Rs.500/team) -> https://forms.gle/2vqo7w8irhmpTNTEA
    Other events (Rs.100/person)        -> https://forms.gle/ja6No4tB8FQUuKP4A
  To change a link, edit only that file. If a link is left empty, its
  Register button shows "Registration opens soon".

CHANGE SPONSORS AFTER DEPLOYMENT (no coding needed)
  1. In cPanel File Manager open public/assets/js/sponsors.js and click Edit.
  2. Each sponsor is one { ... } block: name, tagline, description, logo,
     website. Copy a block to add a sponsor, delete one to remove it.
  3. For a logo, upload the image into public/assets/images/sponsors/ and
     put its path in "logo", e.g. "assets/images/sponsors/acme.png".
  4. Save. Refresh the site (Ctrl+F5). If you run the Node.js app, no
     restart is needed - files are read fresh on every visit.

CONFIRMATION EMAILS
  See the setup steps at the top of apps-script/Code.gs.

STILL TO CONFIRM WITH ORGANISERS (shown with * on the Events page)
  - AI TANZŌ / TECH SENSAI times print "AM" - probably PM.
  - AI TANZŌ: individual or 2 members?
  - KAIZEN HACK: 5 hours vs 240 minutes.
  Edit these in public/assets/js/events.js and public/events.html.


DECEMBER 2026 WEBSITE UPDATES
  - The homepage and Events page now share the same college header.
  - The About section displays the college crest and college name.
  - Sponsor details and logos are maintained in public/assets/js/sponsors.js.
    Current logo files are in public/assets/images/sponsors/.
  - Background music is stored at public/assets/audio/genesis-ambient.mp3.
    Visitors must press PLAY MUSIC; it does not autoplay. The music loops
    while the current page remains open. Navigating to another page reloads
    the player, so the visitor can press PLAY MUSIC again.
  - To replace the music, upload a new MP3 to public/assets/audio/ and update
    the src on the audio element in both index.html and events.html.
