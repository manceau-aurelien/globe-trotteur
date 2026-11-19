# Globe-Trotteur

Jeu de géographie : le tour du monde en indices. Application web installable (PWA), pour PC et téléphone.
Le cahier des charges est dans [CAHIER-DES-CHARGES.md](CAHIER-DES-CHARGES.md).

## Jouer en local

Depuis le dossier parent : configuration `globe-trotteur` de `.claude/launch.json` (port 8647).
Ou bien : `python -m http.server 8647 --directory Globe-Trotteur`, puis ouvrir http://localhost:8647.

## Organisation

| Fichier | Rôle |
|---|---|
| `js/util.js` | normalisation des réponses, fautes de frappe, chiffres, projection de la carte |
| `js/engine.js` | règles d'une partie (manches, indices, points, IA). Tourne chez l'hôte |
| `js/board.js` | plateau : carte sans frontières, chemin du tour du monde, pions |
| `js/net.js` | jeu en ligne (PeerJS) : l'hôte fait tourner la partie, jusqu'à 6 joueurs |
| `js/train.js` | entraînement, maîtrise (répétition espacée), écran des progrès |
| `js/ui.js` | écrans et affichage |
| `data/*.js` | données générées (ne pas modifier à la main) |
| `flags/` | drapeaux SVG |
| `tools/` | scripts qui ont généré `data/` |

## Régénérer les données

Les scripts de `tools/` attendent un dossier de travail contenant `raw/` (téléchargements bruts :
`countries.json` de world-countries, `countries-10m.json` et `land-50m.json` de world-atlas,
`wb_pop.json` de la Banque mondiale, `fr_peaks.json` / `en_peaks.json` de Wikipédia) et `rawflags/`
(flag-icons, format 4x3). Ordre : `step1.py`, `step2.py`, puis `build.py <dossier-de-travail> <dossier-du-jeu>`.
Les corrections manuelles (noms et capitales en français, populations et sommets manquants) sont dans `overrides.py`.

## Sources des données

Natural Earth (domaine public) · mledoze/countries (ODbL) · flag-icons (MIT) ·
Banque mondiale, population 2025 (CC BY 4.0) · Wikipédia, points culminants (CC BY-SA).
