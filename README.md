# MIROIR® — L’éditeur photo qui remet tout à l’endroit

**Propriétaire : Ebubekir ARTI** — © 2026 Ebubekir ARTI.

Éditeur photo complet qui tourne entièrement dans le navigateur. Point de départ : retirer l’effet miroir des selfies en un clic (touche **H**). Puis tout le reste : lumière, couleur, mélangeur TSL, courbes, étalonnage 3 voies, détails, 28 filtres, une trentaine d’effets, détourage IA, texte, stickers, dessin, floutage de zones, export JPEG / PNG / WebP / AVIF sans métadonnées.

Aucune photo n’est envoyée : le moteur de rendu est écrit en WebGL2 et s’exécute sur la carte graphique de l’appareil. Seul le modèle de détourage (IMG.LY) est téléchargé, une fois, au premier usage.

Direction artistique : un mélange de landonorris.com (lime, typographie géante), mashoqapik.fr (barre flottante, badge suspendu, nuée de curseurs), lusion.co (lame de verre WebGL, section bleu électrique) et abatable.com (curseur bulle, préchargement, chiffres, confidentialité).

Les photos d’exemple viennent du projet STRATE®.

- **Site en ligne :** https://miroir-one.vercel.app
- **Studio :** https://miroir-one.vercel.app/studio
- **Dépôt :** https://github.com/EbubekirArti/miroir

## Technologies

React 19 · Vite · Tailwind CSS 4 · GSAP 3 (ScrollTrigger, SplitText, Draggable) · Lenis · Zustand · WebGL2 (moteur maison) · exifr · @imgly/background-removal

## Lancer en local

```
npm install
npm run dev
```

puis ouvrir http://localhost:5190

## Mettre en ligne

Le projet Vercel est relié à ce dépôt : chaque `git push` sur `main` redéploie automatiquement le site.

```
git add -A
git commit -m "Ma modification"
git push
```

## Licence des dépendances

Le détourage utilise `@imgly/background-removal`, publié sous licence AGPL-3.0 ; le code source de ce site est donc public.
