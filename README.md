# Ticket

App perso pour choisir quoi regarder : plateformes, genres, envie du soir, 20 propositions a balayer, vote a plusieurs, note apres.

- `app/` : le site (statique, sans build). Netlify publie ce dossier.
- `app/catalogue/NZ.json`, `FR.json` : catalogue genere par `tools/update-catalogue.mjs` a partir de TMDB (cle dans `.env`, jamais dans le depot).
- `netlify/functions/room.mjs` : soirees a plusieurs (Netlify Blobs), logique dans `netlify/lib/room-core.mjs`.
- `netlify/functions/account.mjs` : compte e-mail + mot de passe et synchronisation (`netlify/lib/account-core.mjs`). Variable Netlify facultative `TICKET_ADMIN_KEY` pour reinitialiser un mot de passe.
- `netlify/functions/tmdb.mjs` : relais de recherche TMDB en direct (`netlify/lib/tmdb-core.mjs`). Demande la variable Netlify `TMDB_KEY` ; sans elle la recherche reste limitee au catalogue.
- `tools/dev-server.mjs` : serveur local (`npm run dev`, port 8797) avec les soirees en memoire.
- `tools/weekly.sh` : mise a jour hebdomadaire du catalogue (cron du serveur).

A chaque version : changer `VERSION` dans `app/app.js`, `CACHE` dans `app/sw.js` et les `?v=` de `index.html` et `sw.js`.
