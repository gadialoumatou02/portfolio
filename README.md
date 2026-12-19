# Portfolio d’NDEYE ALSSANE GADJE

Site statique multipage en HTML, CSS et JavaScript natif. Aucun serveur applicatif, compte administrateur, moteur de compilation ou paquet à installer.

## Tester le site

Ouvrir un terminal dans le dossier contenant `index.html`, puis lancer `python3 -m http.server 8000`. Sur Windows, `py -m http.server 8000` fonctionne si Python est installé. Ouvrir http://localhost:8000. Le serveur local permet le chargement des fichiers JSON par le navigateur.

## Modifier le contenu

- **Profil et formation** — modifier `data/profile.json`. Déposer une photo dans `assets/images/` et renseigner `photo` avec son chemin relatif. Les liens de contact se modifient dans le même fichier.
- **Expériences et compétences** — modifier `data/experiences.json` et `data/skills.json`.
- **Projets** — dupliquer un objet de `data/projects.json`, lui donner un identifiant unique dans `id`, compléter ses champs et déposer les médias dans `assets/`. Les fiches s’ouvrent à l’adresse `project-detail.html?id=identifiant`. Les trois premières entrées apparaissent sur l’accueil. Les ressources sont des objets contenant `title` et `url`.
- **Associations** — ajouter un objet à `data/associations.json` sur le même modèle. Les images utilisent `url` et `alt`, les documents `title` et `url`, les vidéos le modèle ci-dessous.
- **CV** — déposer un PDF dans `assets/cv/` puis renseigner son chemin dans `url` et la date dans `updated` dans la liste `cvs` de `data/media.json`.
- **Vidéos** — compléter `title`, `description`, `duration`, `url` et éventuellement `thumbnail`, `transcript` ou `captions` dans la liste `videos` de `data/media.json`. Utiliser un MP4 local, un lien YouTube standard ou une URL Vimeo non restreinte. Les légendes locales utilisent WebVTT.
- **Publications** — ajouter des objets dans `data/publications.json` avec `title`, `description`, `topic`, `type`, `url`. Placer les dernières publications en tête.
- **Insurance Lab** — voir la section dédiée ci-dessous.

Utiliser des chemins relatifs pour les fichiers internes. Avant de mettre le site en accès public, vérifier les coordonnées intégrées au CV et que les médias et liens ajoutés peuvent être diffusés.

## Déployer sur GitHub Pages

1. Décompresser l’archive, puis transférer le contenu du dossier où se trouve `index.html` à la racine d’un dépôt GitHub. Si le code provient du dépôt Sites, utiliser le contenu de `dist/`.
2. Dans les paramètres du dépôt, ouvrir **Pages**. Choisir **Deploy from a branch**, la branche `main`, puis **/ (root)** et enregistrer.
3. Une fois le déploiement terminé, ouvrir l’URL affichée dans **Pages**. Les mises à jour suivantes se font en publiant les fichiers modifiés sur cette branche.

## Insurance Lab

Ouvrir `insurance-lab.html` depuis le portfolio. Le cas fil rouge change de portefeuille et permet de comparer un scénario central à un stress. Les hypothèses peuvent être modifiées et les flux exportés en CSV. Les ateliers comprennent des écrans indépendants, avec formules et données de leurs graphiques. Le référentiel est dans `data/insurance-lab/guide.json`.

Pour reproduire le cas en Python, télécharger le scénario JSON et `insurance_lab.py` depuis l’onglet Code Python, puis exécuter `python insurance_lab.py scenario-exemple.json` avec Python 3. Le moteur et le scénario sont sous `assets/documents/insurance-lab/`. Le notebook contient des explorations complémentaires.

L’application fonctionne en statique et les calculs navigateur se font en JavaScript. Le moteur Python est exécutable séparément. Aucun environnement virtuel n’est requis pour le moteur. Les données, taux, corrélations, montants de capital et hypothèses de fiscalité sont fictifs ou saisis par l’utilisateur.

### IA agentique

L’onglet IA agentique est un prototype déterministe : le moteur choisit les stress selon la mission, compare les résultats, adapte son plan avec un budget borné et fournit un journal exportable. Il n'appelle aucun LLM. Les hypothèses du cas fil rouge peuvent être reprises sans modification. Un script Python optionnel `insurance_agent.py` permet d'expérimenter les appels d'outils d'un LLM via l'API OpenAI, avec le moteur Python existant. Installer `openai`, configurer `OPENAI_API_KEY` localement, choisir un modèle compatible et utiliser uniquement des données fictives ou autorisées. La synthèse du LLM doit être vérifiée par un humain.
