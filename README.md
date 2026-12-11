# SHADOW PRIME MD

Bot WhatsApp Multi-Device multi-compte. Les comptes se connectent **uniquement par Telegram** (/start puis /pair). 200+ commandes.

## Installation (Katabump)
1. Envoie le zip dans /home/container, fais Unzip (fichiers à la racine).
2. Copie `.env.example` en `.env` (ou garde ton `.env`) et remplis-le (voir plus bas).
3. Démarre : Katabump fait `npm install` tout seul. Console : « commandes chargées ».

## Connexion d'un compte (Telegram)
1. L'utilisateur ouvre le bot Telegram et tape `/start` : il voit l'image, les liens (chaînes/groupes) et le bouton ✅ Fini.
2. Il rejoint les liens, clique sur ✅ Fini, puis tape `/pair 242061234567`.
3. Il choisit « Code de jumelage » ou « QR code ».
4. Une fois connecté, le compte rejoint automatiquement le groupe WhatsApp et suit les chaînes WhatsApp du `.env`.

Telegram ne peut vérifier que l'abonnement à un canal/groupe Telegram **public** dont le bot est admin. Les liens WhatsApp reposent sur la confiance.

## .env : variables importantes
- `TELEGRAM_TOKEN` (de @BotFather), `TELEGRAM_OWNER_ID` (ton ID Telegram : pas besoin de passer par ✅ Fini)
- `TG_CHANNEL_LINK`, `TG_GROUP_LINK` (liens https://t.me/...), `WA_GROUP_LINK`, `WA_CHANNEL_1_LINK`, `WA_CHANNEL_2_LINK`
- `OWNER_NUMBER`, `BOT_NAME`, `OWNER_NAME`, `PREFIX`, `MAX_ACCOUNTS`
- Clés : `RAPIDAPI_KEY`, `POLLINATIONS_KEY` (sans < >). Tape `.keys` sur WhatsApp pour les tester.
- Musique sans clé : commandes `.audius`, `.funk`, `.afro`, `.hiphop`, `.lofi`, `.jazz`, `.electro`, `.trending`, `.artist`.

## Commandes utiles (propriétaire)
`.autoreact` (le bot pose les questions : lien, emojis, nombre), `.bigfollow` (tous les comptes suivent une chaîne), `.keys`, `.autoview`, `.autoread`, `.autotyping`, `.join`, `.listgroups`.

Tout message du bot est en gras italique ; `BOLD=false` dans `.env` pour désactiver.

## Téléchargements et musique (V3)
`.ytmp3`, `.ytmp4`, `.tiktok`, `.instagram`, `.play` utilisent maintenant des services publics **sans clé** (EliteProTech, Yupra, Okatsu, Siputzx, Izumi, Dreaded, Ryzendesu, tikwm, Cobalt). Si un service est bloqué par ton hébergeur, le suivant est essayé automatiquement.
Si tous échouent, ils retombent sur l'adresse d'API ou la clé RapidAPI mise dans `.env` (facultatif).
`.spotify` n'a pas de service gratuit fiable intégré : mets une API dans `DL_SPOTIFY_HOST`, ou utilise `.play <titre>` à la place (gratuit).

## Nouvelles commandes (V3)
- Retouche d'image : `.blur .grayscale .invert .rotate .resize .sharpen .circle .togif`
- `.lyrics`, `.roast`, `.wyr`, `.whois`, `.urlexpand`, `.headers`, `.paste`, `.idgen`, `.iss`, `.earthquake`, `.npm`
- `.movie` / `.imdb` : nécessite une clé gratuite dans `OMDB_KEY` (.env) — https://www.omdbapi.com/apikey.aspx
- Notes et tâches personnelles : `.addnote .notes .delnote .clearnotes .addtodo .todos .donetodo .deltodo .cleartodos`
- Protection de groupe : `.antispam on|off` (avertit en cas de flood), `.antiimage on|off` (supprime les images des non-admins)
