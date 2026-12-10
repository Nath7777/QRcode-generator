# Générateur de QR code

Générateur de QR code pour réseau **Wi-Fi** ou **site web**, en une page statique. Tout est calculé dans le navigateur : aucune donnée (SSID, mot de passe, URL) n'est envoyée à un serveur.

## Utilisation

Ouvrez `index.html` dans un navigateur récent, ou servez le dossier tel quel (GitHub Pages, par exemple). Il n'y a rien à installer ni à compiler, et la page fonctionne hors ligne : la bibliothèque et les polices sont incluses dans le dépôt.

## Fonctionnalités

### Contenu
- **Wi-Fi** : nom du réseau (SSID), sécurité (WPA/WPA2/WPA3, WEP ou réseau ouvert), mot de passe, réseau masqué. Le QR code suit le format standard `WIFI:T:…;S:…;P:…;;`, reconnu par les appareils photo d'Android et d'iOS.
- **Site web** : adresse du site ; `https://` est ajouté automatiquement s'il manque.

Les saisies sont vérifiées (SSID obligatoire, mot de passe WPA de 8 à 63 caractères, URL en `http://` ou `https://` uniquement).

### Personnalisation
- **Couleurs** : thèmes rapides (Classique, Océan, Coucher de soleil, Forêt, Violet, Graphite), couleur unie ou dégradé (horizontal, vertical, diagonal, radial), couleur des yeux, fond coloré ou transparent.
- **Formes** : modules (carrés, arrondis, points, carrés espacés, barres verticales ou horizontales), contour et centre des yeux.
- **Logo** : image au centre, taille réglable, avec ou sans fond. Avec un logo, la correction d'erreur passe au niveau H pour que le code reste lisible.
- **Étiquette** : cadre avec texte (« SCANNEZ-MOI », « WI-FI GRATUIT »… ou texte libre), plusieurs styles et couleurs.

L'aperçu se met à jour à chaque modification. Le style choisi est conservé entre deux visites (`localStorage`). Le mot de passe, lui, n'est pas enregistré.

### Export
- Formats **PNG** ou **JPG**.
- Tailles : standard (~500 px), haute (~1000 px) ou impression (~2000 px).

## Structure

```
index.html               structure de la page et politique de sécurité (CSP)
style.css                styles et déclaration des polices
app.js                   génération et rendu du QR code, interface
vendor/qrcode.min.js     qrcode-generator 1.4.4 (licence MIT)
fonts/                   Inter et Inter Tight en woff2 (licence SIL OFL 1.1)
```

## Sécurité et confidentialité

La page sert à saisir des mots de passe Wi-Fi. Elle ne fait donc aucune requête vers un autre domaine.

- **Aucune ressource externe** : la bibliothèque QR et les polices sont dans le dépôt. Aucun CDN ni Google Fonts, donc aucun tiers ne voit l'adresse IP des visiteurs ni ne peut modifier le code servi.
- **Bibliothèque vérifiée** : `vendor/qrcode.min.js` est identique au fichier publié sur cdnjs (empreinte `sha512-ZDSPMa/JM1D+7kdg2x3BsruQ6T/JpJo3jWDWkCZsP+5yVyp1KfESqLI+7RqB5k24F7p2cV7i2YHh/890y6P6Sw==`). Elle ne contient aucun appel réseau.
- **Content Security Policy stricte** (balise `<meta>`, car GitHub Pages ne permet pas d'en-têtes HTTP) : scripts, styles, polices et images seulement depuis le site lui-même, `connect-src 'none'` (aucune requête réseau possible depuis le code), pas de script ni de style en ligne, et Trusted Types activé (aucune injection de HTML via `innerHTML`).
- **Données saisies** : le SSID, le mot de passe et l'URL ne sont jamais enregistrés. Seuls les réglages de style vont dans `localStorage`, et chaque valeur est vérifiée à la relecture.
- **URL** : seuls `http://` et `https://` sont acceptés (pas de `javascript:`, `data:`, `file:`…), sans identifiants dans l'adresse.
- **Logo** : 10 Mo et 25 mégapixels au maximum. L'image reste dans le navigateur.
- `Referrer-Policy: no-referrer`.

Limite connue : une balise `<meta>` ne peut pas interdire l'affichage de la page dans une iframe (`frame-ancestors`). Cela demande un en-tête HTTP, donc un hébergeur qui le permet (Netlify, Cloudflare Pages, Vercel…).

Pour vérifier la bibliothèque :

```sh
echo "sha512-$(openssl dgst -sha512 -binary vendor/qrcode.min.js | openssl base64 -A)"
```

## Conseils

- Testez toujours le QR code avec un téléphone avant de l'imprimer.
- Gardez un bon contraste entre le QR code et le fond (code foncé sur fond clair).
- Un logo trop grand peut rendre le code illisible : restez autour de 20 à 25 %.
