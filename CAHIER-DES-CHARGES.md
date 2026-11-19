# Globe-Trotteur — cahier des charges (V1)

> Nom provisoire. Jeu de géographie pour adultes, PC et téléphone, installable (PWA), hébergé sur GitHub Pages.

---

## 1. Le principe

Chaque pays est décrit par **8 informations** :

1. Forme (silhouette)
2. Nom
3. Capitale
4. Population
5. Drapeau
6. Point culminant (nom et altitude)
7. Superficie
8. Pays frontaliers

Au début de la partie, on choisit **l'information à trouver** (la *cible*) et **l'ordre des 7 autres**, qui serviront d'indices.
Une fois la configuration validée, **rien ne change jusqu'à la fin de la partie**.

---

## 2. Le plateau : un tour du monde

- Le plateau est une **carte du monde stylisée**, parcourue par un chemin de cases qui fait le tour du globe.
- Le **premier joueur qui boucle le tour du monde** gagne.
- Longueur réglable : **Court (40 cases)**, **Normal (60)**, **Long (90)**.
- **La carte ne doit donner aucun indice** :
  - elle n'affiche ni frontières ni noms, seulement les côtes et le chemin ;
  - elle reste visible pendant les indices (v1.2) : on n'a pas le temps de comparer la silhouette avec les côtes, et la partie est plus agréable à suivre.
- **À la fin de chaque manche**, le pays s'allume sur la carte, puis reste marqué d'une petite épingle : verte s'il a été trouvé, rouge sinon.
- En cas d'arrivée simultanée, gagne celui qui dépasse le plus la ligne d'arrivée. S'il y a encore égalité, gagne celui qui a répondu le plus vite dans la dernière manche.

---

## 3. Déroulement d'une manche

1. Un pays est tiré au sort dans la sélection (sans répétition dans la partie).
2. **L'indice 1 apparaît.** Tous les joueurs peuvent répondre en même temps.
3. **Un nouvel indice tombe toutes les X secondes** (réglable de 5 à 15 s, 10 par défaut), tant qu'au moins un joueur n'a pas trouvé.
4. **Un seul essai par indice** : une mauvaise réponse bloque le joueur jusqu'à l'indice suivant. Sans cette règle, on pourrait mitrailler des chiffres pour tomber dans la fourchette.
5. La manche s'arrête quand tout le monde a trouvé, ou après le dernier indice (avec un dernier délai de X secondes).
6. **Rattrapage « Situez-le ! »** : ceux qui n'ont rien trouvé ont 10 s pour cliquer sur la carte (sans frontières) à l'endroit du pays. Un clic dans le pays, ou à moins de ~400 km, rapporte **1 case**.
7. Révélation : fiche complète du pays avec les 8 informations, puis les pions avancent.

### Barème
Avec 7 indices, trouver à l'indice *k* rapporte **8 − k cases** :

| Indice | 1 | 2 | 3 | 4 | 5 | 6 | 7 | Rattrapage |
|---|---|---|---|---|---|---|---|---|
| Cases | 7 | 6 | 5 | 4 | 3 | 2 | 1 | 1 |

---

## 4. Répondre

### Saisie libre et tolérante
- Accents, majuscules, tirets et articles ignorés (« cote divoire » = Côte d'Ivoire).
- Noms alternatifs acceptés : Birmanie/Myanmar, Tchéquie/République tchèque, Eswatini/Swaziland, Hollande → Pays-Bas…
- Fautes de frappe tolérées selon la longueur du mot. La correction est montrée au joueur : *✔ Accepté — on écrit « Kirghizistan » (tu as tapé « Kirghistan »)*.

### Chiffres : population, superficie, altitude
- Réponse validée si elle est **à ±20 % de la vraie valeur**. Être le plus proche ne rapporte rien de plus.
- Formats acceptés : `68 millions`, `68M`, `68 000 000`, `550k`, `4800`.

### Cibles particulières
- **Forme** ou **drapeau** comme cible : impossible à taper, donc **choix parmi 4 propositions**, du même continent pour que ce soit difficile.
- **Pays frontaliers** comme cible : règle à confirmer (voir § 9).
- **Îles sans voisin** : l'indice affiche « Aucun pays frontalier ». Si la cible est « frontaliers », on répond « aucun ».

### Présentation des indices
- **Silhouette** : le pays seul, centré, sans échelle (la taille est donnée par l'indice superficie). Les territoires lointains sont retirés (France = métropole + Corse).
- **Point culminant** : nom et altitude (« Mont Blanc — 4 806 m »). Comme cible, on donne l'altitude (±20 %).

---

## 5. Les adversaires

### Les IA
Trois personnages. Leur niveau n'est jamais affiché, seulement leur présentation :

- **Gérard** — « A fait le tour du monde en croisière. Il se souvient surtout des buffets. Il confond encore la Slovénie et la Slovaquie, et il assume. »
- **Nadia** — « Hôtesse de l'air chez une compagnie low-cost. Imbattable sur les pays qui ont un aéroport à moins de 3 h de Beauvais. Au-delà, c'est flou. »
- **Colette** — « Passionnée de géo. A rangé ses épices par ordre de superficie et donne les capitales au Trivial Pursuit avant la fin de la question. Ne la laissez pas choisir le restaurant. »

Comportement :
- La chance de trouver dépend du niveau, de la notoriété du pays et de l'indice affiché.
- Les IA répondent au bout d'un temps variable, se trompent et font parfois de vraies fautes de frappe.
- On peut en mettre plusieurs, ou les mêler à des humains.

### En ligne
- L'hôte crée la partie et partage un **code à 4 lettres**. Jusqu'à **6 joueurs** (humains et IA).
- Même technique que Tour de Fortune Duo : PeerJS, l'hôte fait tourner la partie, sans serveur à payer.
- Un joueur déconnecté peut revenir avec le même code.

---

## 6. Filtres de pays

- **Zone** : Monde, Europe, Afrique, Asie, Amériques, Océanie.
- **Liste** : *Classiques* (environ 80 pays connus), *ONU* (193), *Extrême* (tous, environ 250, territoires et micro-États compris : Groenland, Taïwan, Kosovo, Nauru…).

---

## 7. Mode solo « Entraînement »

- **Révision intelligente** : chaque couple *pays × information* a une note de maîtrise, mise à jour à chaque réponse (répétition espacée). Les points faibles reviennent plus souvent.
- **Mes bêtes noires** : la liste des pays les plus ratés, avec une séance ciblée en un clic.
- **Carte de maîtrise** : une carte du monde qui passe du gris au vert selon ce qu'on maîtrise. Elle est consultable hors partie, donc ne gêne pas le jeu.
- **Défis** :
  - *Série* : combien de bonnes réponses d'affilée ?
  - *Contre-la-montre* : un maximum de pays en 3 minutes.
  - *Maîtrise d'un continent* : trouver tous les pays d'une zone.
- Records personnels et progression semaine par semaine.

---

## 8. Technique

- Application web en HTML/JS, sans framework, **installable (PWA)**, jouable **hors ligne en solo**.
- Adaptée au téléphone et au PC.
- Données embarquées, de sources libres :
  - silhouettes et carte : Natural Earth, échelle fine pour inclure les micro-États ;
  - drapeaux : flag-icons ;
  - noms français, capitales et frontières : jeu de données libre (mledoze/countries) ;
  - population : chiffres ONU ou Banque mondiale récents ;
  - points culminants : liste compilée et vérifiée.
- Hébergement GitHub Pages, publié **uniquement quand tu valides**.

---

## 9. Points tranchés (2026-11-19)

1. **Pays frontaliers comme cible** : il faut **tous** les citer. La réponse se fait dans une fenêtre défilante qui montre **une case vide par voisin** (leur nombre est un indice en soi). Chaque voisin juste remplit une case et reste acquis ; un nom faux bloque jusqu'à l'indice suivant. La réponse est validée quand toutes les cases sont remplies.
2. **Bonus « premier à trouver »** : oui, +1 case.
3. **Nom** : Globe-Trotteur.
