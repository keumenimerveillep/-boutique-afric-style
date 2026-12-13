/* Boutique Afrique Style : page Catalogue (issue #3)
   JavaScript vanilla, sans dépendance. Trois blocs indépendants :
   1. CONFIG   2. DONNÉES   3. RENDU   (+ 4. PANIER) */
"use strict";

/* ── 1. CONFIGURATION ─────────────────────────────────────────────── */
const CONFIG = {
  devise: "XAF",              // "XAF" (affiché FCFA) ou "EUR" : seule ligne à changer
  locale: "fr-FR",
  tauxFcfaParEuro: 655.957    // parité fixe FCFA / euro
};

/* ── 2. DONNÉES ───────────────────────────────────────────────────────
   Prix saisis en FCFA. image : chemin relatif (ex. "img/robe-wax.jpg") ou null.
   Pour brancher une API plus tard : remplacer PRODUITS par le résultat d'un fetch(),
   le rendu ci-dessous ne change pas. */
const PRODUITS = [
  { id: 1, nom: "Robe Wax", categorie: "Vêtements", prix: 25000,
    description: "Robe évasée en coton wax aux motifs graphiques, taille ajustée.",
    image: "img/robe-wax.jpg", recommande: true, enStock: true },
  { id: 2, nom: "Chemise Bogolan", categorie: "Vêtements", prix: 18000,
    description: "Chemise droite en tissu bogolan, motifs teints à la main.",
    image: "img/chemise-bogolan.jpg", recommande: false, enStock: true },
  { id: 3, nom: "Boubou", categorie: "Vêtements", prix: 35000,
    description: "Grand boubou brodé, ample et léger pour les grandes occasions.",
    image: "img/boubou.jpg", recommande: true, enStock: true },
  { id: 4, nom: "Sac en raphia", categorie: "Accessoires", prix: 12000,
    description: "Sac tressé en fibres de raphia, anses solides.",
    image: "img/sac-raphia.jpg", recommande: true, enStock: true },
  { id: 5, nom: "Sandales en cuir", categorie: "Chaussures", prix: 15000,
    description: "Sandales en cuir, semelle souple pour marcher toute la journée.",
    image: "img/sandales-cuir.jpg", recommande: false, enStock: true },
  { id: 6, nom: "Bonnet africain", categorie: "Accessoires", prix: 6000,
    description: "Bonnet en tissu aux motifs africains, doublé coton.",
    image: "img/bonnet-africain.jpg", recommande: false, enStock: true }
];

/* ── 3. RENDU ─────────────────────────────────────────────────────── */
function formaterPrix(prixFcfa) {
  const montant = CONFIG.devise === "EUR" ? prixFcfa / CONFIG.tauxFcfaParEuro : prixFcfa;
  try {
    return new Intl.NumberFormat(CONFIG.locale, {
      style: "currency",
      currency: CONFIG.devise
    }).format(montant);
  } catch (erreur) {
    return montant + " " + CONFIG.devise;
  }
}

function el(balise, classe, texte) {
  const noeud = document.createElement(balise);
  if (classe) { noeud.className = classe; }
  if (texte !== undefined) { noeud.textContent = texte; }   // textContent : jamais d'HTML injecté
  return noeud;
}

function produitValide(p) {
  return p !== null && typeof p === "object" &&
    typeof p.nom === "string" && p.nom.length > 0 &&
    typeof p.prix === "number" && isFinite(p.prix);
}

function marquerVide(cadre) {
  cadre.classList.add("image--vide");
  cadre.setAttribute("aria-hidden", "true");
}

function creerVisuel(produit) {
  const cadre = el("div", "image");
  if (produit.image) {
    const img = el("img");
    img.src = produit.image;
    img.alt = "Photo : " + produit.nom;
    img.loading = "lazy";
    img.addEventListener("error", function () {   // image introuvable : retour au motif
      img.remove();
      marquerVide(cadre);
    });
    cadre.appendChild(img);
  } else {
    marquerVide(cadre);
  }
  return cadre;
}

function creerCarte(produit) {
  const carte = el("article", "produit");
  carte.dataset.id = produit.id;
  carte.appendChild(creerVisuel(produit));

  if (produit.recommande) {
    carte.appendChild(el("span", "badge", "Recommandé"));
  }

  const corps = el("div", "produit-corps");
  corps.appendChild(el("p", "categorie", produit.categorie || ""));
  corps.appendChild(el("h2", "", produit.nom));
  corps.appendChild(el("p", "description", produit.description || ""));
  corps.appendChild(el("p", "prix", formaterPrix(produit.prix)));

  const bouton = el("button", "ajouter", produit.enStock ? "Ajouter au panier" : "Indisponible");
  bouton.type = "button";
  bouton.disabled = !produit.enStock;
  if (produit.enStock) {
    bouton.setAttribute("aria-label", "Ajouter " + produit.nom + " au panier");
  }
  corps.appendChild(bouton);

  carte.appendChild(corps);
  return carte;
}

function afficherMessage(conteneur, texte, classe) {
  conteneur.textContent = "";
  const message = el("p", classe || "statut", texte);
  if (classe && classe.indexOf("erreur") !== -1) { message.setAttribute("role", "alert"); }
  conteneur.appendChild(message);
}

function afficherCatalogue(conteneur, produits) {
  const valides = produits.filter(function (p) {
    if (!produitValide(p)) { console.warn("Catalogue : produit ignoré (données invalides)", p); }
    return produitValide(p);
  });
  if (valides.length === 0) {
    afficherMessage(conteneur, "Aucun produit disponible pour le moment.");
    return;
  }
  const fragment = document.createDocumentFragment();
  valides.forEach(function (p) { fragment.appendChild(creerCarte(p)); });
  conteneur.textContent = "";
  conteneur.appendChild(fragment);
}

/* ── 4. PANIER : compteur (commit 3) ──────────────────────────────── */
function initialiserPanier(conteneur) {
  const compteur = document.getElementById("compteur");
  if (!compteur) { return; }
  const statut = document.getElementById("statut-panier");
  const cleStockage = "afrique-style-panier";
  let total = 0;

  try {
    const valeurStockee = localStorage.getItem(cleStockage);
    if (valeurStockee !== null) {
      const nombreStocke = Number(valeurStockee);
      if (!/^(0|[1-9]\d*)$/.test(valeurStockee) ||
          !Number.isSafeInteger(nombreStocke) || nombreStocke < 0) {
        console.error("Panier : nombre d’articles enregistré invalide.");
        localStorage.removeItem(cleStockage);
        if (statut) {
          statut.textContent = " Le panier enregistré était invalide et a été réinitialisé.";
        }
      } else {
        total = nombreStocke;
      }
    }
  } catch (erreur) {
    console.error("Panier : lecture du stockage impossible.", erreur);
    if (statut) {
      statut.textContent = " La sauvegarde du panier n’est pas disponible dans ce navigateur.";
    }
  }
  compteur.textContent = total;

  conteneur.addEventListener("click", function (evenement) {   // délégation : un seul écouteur
    const bouton = evenement.target.closest(".ajouter");
    if (!bouton || bouton.disabled) { return; }
    if (total >= Number.MAX_SAFE_INTEGER) {
      console.error("Panier : nombre maximal d’articles atteint.");
      if (statut) { statut.textContent = " Le panier a atteint sa limite."; }
      return;
    }
    total += 1;
    compteur.textContent = total;
    try {
      localStorage.setItem(cleStockage, String(total));
    } catch (erreur) {
      console.error("Panier : sauvegarde impossible.", erreur);
      if (statut) {
        statut.textContent = " La sauvegarde du panier a échoué.";
      }
    }
  });
}

/* ── Démarrage ────────────────────────────────────────────────────── */
function initialiser() {
  const grille = document.getElementById("grille-produits");
  if (!grille) {
    console.error("Catalogue : conteneur #grille-produits introuvable.");
    return;
  }
  try {
    afficherCatalogue(grille, PRODUITS);
    initialiserPanier(grille);   // (commit 3) : supprimer cette ligne pour le commit 1
  } catch (erreur) {
    console.error("Catalogue : affichage impossible.", erreur);
    afficherMessage(grille, "Le catalogue est momentanément indisponible. Réessayez plus tard.", "statut statut--erreur");
  }
}

document.addEventListener("DOMContentLoaded", initialiser);
