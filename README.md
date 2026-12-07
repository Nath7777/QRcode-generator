# Générateur de QR code

Générateur de QR code pour réseau **Wi-Fi** ou **site web**, en une seule page HTML. Tout est calculé dans le navigateur : aucune donnée (SSID, mot de passe, URL) n'est envoyée à un serveur.

## Utilisation

Ouvrez `index.html` dans un navigateur récent. Il n'y a rien à installer ni à compiler.

Une connexion Internet est nécessaire au premier chargement pour récupérer :
- la bibliothèque [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 1.4.4 (cdnjs) ;
- les polices Inter et Inter Tight (Google Fonts).

## Fonctionnalités

### Contenu
- **Wi-Fi** : nom du réseau (SSID), sécurité (WPA/WPA2/WPA3, WEP ou réseau ouvert), mot de passe, réseau masqué. Le QR code suit le format standard `WIFI:T:…;S:…;P:…;;`, reconnu par les appareils photo d'Android et d'iOS.
- **Site web** : adresse du site ; `https://` est ajouté automatiquement s'il manque.

Les saisies sont vérifiées (SSID obligatoire, mot de passe WPA de 8 à 63 caractères, URL valide).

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
index.html   page complète : HTML, CSS et JavaScript
```

## Conseils

- Testez toujours le QR code avec un téléphone avant de l'imprimer.
- Gardez un bon contraste entre le QR code et le fond (code foncé sur fond clair).
- Un logo trop grand peut rendre le code illisible : restez autour de 20 à 25 %.
