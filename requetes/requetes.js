// ============================================================================
// PROJET : Haute Disponibilité et Analyse de Données d'Entreprises (MongoDB)
// Base : entreprises | Collection : companies
// Script des 19 requêtes analytiques (Personne B)
// ============================================================================

const dbEntreprises = db.getSiblingDB("entreprises");
const companies = dbEntreprises.companies;

// ----------------------------------------------------------------------------
// 1. Lister l'ensemble des noms d'entreprises présents dans la base.
// ----------------------------------------------------------------------------
print("--- Requête 1 : Noms des entreprises (aperçu 20 premiers) ---");
const q1 = companies.find(
  { name: { $exists: true, $ne: null, $ne: "" } },
  { _id: 0, name: 1 }
);
printjson(q1.limit(20).toArray());

// ----------------------------------------------------------------------------
// 2. Calculer le nombre total d'entreprises répertoriées dans la collection.
// ----------------------------------------------------------------------------
print("--- Requête 2 : Nombre total d'entreprises ---");
const q2 = companies.countDocuments({});
printjson({ total_entreprises: q2 });

// ----------------------------------------------------------------------------
// 3. Afficher les informations complètes des entreprises fondées après une année donnée (ex. 2010).
// ----------------------------------------------------------------------------
print("--- Requête 3 : Entreprises fondées après 2010 (aperçu 10 premières) ---");
const anneeCible = 2010;
const q3 = companies.find({ founded_year: { $gt: anneeCible } });
printjson(q3.limit(10).toArray());

// ----------------------------------------------------------------------------
// 4. Identifier les entreprises disposant d'une URL de blog renseignée et non nulle.
// ----------------------------------------------------------------------------
print("--- Requête 4 : Entreprises avec blog_url renseignée ---");
const q4 = companies.find(
  {
    blog_url: { $exists: true, $ne: null, $ne: "" }
  },
  { _id: 0, name: 1, blog_url: 1 }
);
printjson(q4.limit(15).toArray());

// ----------------------------------------------------------------------------
// 5. Compter et classer le nombre d'entreprises par secteur d'activité (category_code).
// ----------------------------------------------------------------------------
print("--- Requête 5 : Classement par secteur d'activité (category_code) ---");
const q5 = companies.aggregate([
  {
    $match: {
      category_code: { $exists: true, $ne: null, $ne: "" }
    }
  },
  {
    $group: {
      _id: "$category_code",
      nombre_entreprises: { $sum: 1 }
    }
  },
  {
    $sort: { nombre_entreprises: -1 }
  },
  {
    $project: {
      _id: 0,
      category_code: "$_id",
      nombre_entreprises: 1
    }
  }
]);
printjson(q5.toArray());

// ----------------------------------------------------------------------------
// 6. Filtrer les entreprises implantées dans une ville ou un pays cible (ex. "San Francisco" ou "USA").
// ----------------------------------------------------------------------------
print("--- Requête 6 : Entreprises à San Francisco ou USA ---");
const q6 = companies.find(
  {
    $or: [
      { "offices.city": "San Francisco" },
      { "offices.country_code": "USA" }
    ]
  },
  { _id: 0, name: 1, "offices.city": 1, "offices.country_code": 1 }
);
printjson(q6.limit(15).toArray());

// ----------------------------------------------------------------------------
// 7. Lister les entreprises dont l'effectif dépasse un seuil minimal (ex. plus de 500 employés).
// ----------------------------------------------------------------------------
print("--- Requête 7 : Entreprises avec plus de 500 employés ---");
const seuilEmployes = 500;
const q7 = companies
  .find(
    { number_of_employees: { $gt: seuilEmployes } },
    { _id: 0, name: 1, number_of_employees: 1, category_code: 1 }
  )
  .sort({ number_of_employees: -1 });
printjson(q7.limit(15).toArray());

// ----------------------------------------------------------------------------
// 8. Extraire les entreprises disposant de plusieurs fondateurs actifs (via le tableau relationships).
// ----------------------------------------------------------------------------
print("--- Requête 8 : Entreprises avec plusieurs fondateurs actifs ---");
const q8 = companies.aggregate([
  {
    $project: {
      name: 1,
      fondateurs_actifs: {
        $filter: {
          input: { $ifNull: ["$relationships", []] },
          as: "rel",
          cond: {
            $and: [
              { $eq: ["$$rel.is_past", false] },
              {
                $regexMatch: {
                  input: { $ifNull: ["$$rel.title", ""] },
                  regex: /founder/i
                }
              }
            ]
          }
        }
      }
    }
  },
  {
    $addFields: {
      nb_fondateurs_actifs: { $size: "$fondateurs_actifs" }
    }
  },
  {
    $match: { nb_fondateurs_actifs: { $gt: 1 } }
  },
  {
    $project: {
      _id: 0,
      name: 1,
      nb_fondateurs_actifs: 1,
      noms_fondateurs: {
        $map: {
          input: "$fondateurs_actifs",
          as: "f",
          in: {
            $trim: {
              input: {
                $concat: [
                  { $ifNull: ["$$f.person.first_name", ""] },
                  " ",
                  { $ifNull: ["$$f.person.last_name", ""] }
                ]
              }
            }
          }
        }
      }
    }
  },
  { $limit: 15 }
]);
printjson(q8.toArray());

// ----------------------------------------------------------------------------
// 9. Identifier toutes les entreprises ayant réussi une levée de fonds
//    (champ total_money_raised non nul et distinct de $0).
// ----------------------------------------------------------------------------
print("--- Requête 9 : Entreprises ayant levé des fonds (distinct de $0) ---");
const q9 = companies.find(
  {
    total_money_raised: {
      $exists: true,
      $ne: null,
      $nin: ["", "$0", "0"]
    }
  },
  { _id: 0, name: 1, total_money_raised: 1, category_code: 1 }
);
printjson(q9.limit(15).toArray());

// ----------------------------------------------------------------------------
// 10. Lister les entreprises disposant de concurrents déclarés dans le tableau competitions.
// ----------------------------------------------------------------------------
print("--- Requête 10 : Entreprises ayant des concurrents (competitions non vide) ---");
const q10 = companies.find(
  {
    "competitions.0": { $exists: true }
  },
  { _id: 0, name: 1, "competitions.competitor.name": 1 }
);
printjson(q10.limit(15).toArray());

// ----------------------------------------------------------------------------
// 11. Consulter l'historique des jalons clés (milestones) atteints par une entreprise précise (ex. "Zoho").
// ----------------------------------------------------------------------------
print("--- Requête 11 : Milestones de l'entreprise 'Zoho' ---");
const entrepriseCible = "Zoho";
const q11 = companies.find(
  { name: { $regex: new RegExp("^" + entrepriseCible + "$", "i") } },
  { _id: 0, name: 1, milestones: 1 }
);
printjson(q11.toArray());

// ----------------------------------------------------------------------------
// 12. Calculer la distribution du nombre d'entreprises créées par année de fondation.
// ----------------------------------------------------------------------------
print("--- Requête 12 : Distribution par année de fondation ---");
const q12 = companies.aggregate([
  {
    $match: {
      founded_year: { $type: "number", $ne: null }
    }
  },
  {
    $group: {
      _id: "$founded_year",
      nombre_entreprises: { $sum: 1 }
    }
  },
  {
    $sort: { _id: -1 }
  },
  {
    $project: {
      _id: 0,
      founded_year: "$_id",
      nombre_entreprises: 1
    }
  }
]);
printjson(q12.toArray());

// ----------------------------------------------------------------------------
// 13. Calculer la moyenne du nombre d'employés par catégorie (category_code)
//     via le pipeline d'agrégation.
// ----------------------------------------------------------------------------
print("--- Requête 13 : Moyenne d'employés par catégorie ---");
const q13 = companies.aggregate([
  {
    $match: {
      category_code: { $exists: true, $ne: null, $ne: "" },
      number_of_employees: { $type: "number", $ne: null }
    }
  },
  {
    $group: {
      _id: "$category_code",
      moyenne_employes: { $avg: "$number_of_employees" },
      effectif_total: { $sum: "$number_of_employees" },
      nb_entreprises: { $sum: 1 }
    }
  },
  {
    $sort: { moyenne_employes: -1 }
  },
  {
    $project: {
      _id: 0,
      category_code: "$_id",
      moyenne_employes: { $round: ["$moyenne_employes", 2] },
      effectif_total: 1,
      nb_entreprises: 1
    }
  }
]);
printjson(q13.toArray());

// ----------------------------------------------------------------------------
// 14. Extraire les entreprises ayant réalisé plus d'une acquisition (champ acquisitions).
// ----------------------------------------------------------------------------
print("--- Requête 14 : Entreprises ayant réalisé plus d'une acquisition ---");
const q14 = companies.aggregate([
  {
    $match: {
      "acquisitions.1": { $exists: true }
    }
  },
  {
    $project: {
      _id: 0,
      name: 1,
      nb_acquisitions: { $size: "$acquisitions" },
      acquisitions: 1
    }
  },
  {
    $sort: { nb_acquisitions: -1 }
  },
  { $limit: 15 }
]);
printjson(q14.toArray());

// ----------------------------------------------------------------------------
// 15. Repérer les entreprises dont le cumul de financements levés dépasse un montant critique
//     (ex. 10 millions USD).
// ----------------------------------------------------------------------------
print("--- Requête 15 : Entreprises avec financements > 10M USD (via funding_rounds) ---");
const seuilFinancement = 10000000; // 10 millions USD
const q15 = companies.aggregate([
  {
    $unwind: { path: "$funding_rounds", preserveNullAndEmptyArrays: false }
  },
  {
    $match: {
      "funding_rounds.raised_amount": { $type: "number", $gt: 0 }
    }
  },
  {
    $group: {
      _id: "$_id",
      name: { $first: "$name" },
      total_leves_usd: { $sum: "$funding_rounds.raised_amount" },
      nb_tours: { $sum: 1 }
    }
  },
  {
    $match: {
      total_leves_usd: { $gt: seuilFinancement }
    }
  },
  {
    $sort: { total_leves_usd: -1 }
  },
  {
    $project: {
      _id: 0,
      name: 1,
      total_leves_usd: 1,
      nb_tours: 1
    }
  },
  { $limit: 15 }
]);
printjson(q15.toArray());

// ----------------------------------------------------------------------------
// 16. Extraire la liste nominative des collaborateurs et leurs fonctions associées
//     pour une entreprise donnée (tableau relationships).
// ----------------------------------------------------------------------------
print("--- Requête 16 : Collaborateurs et fonctions pour 'AdventNet' ---");
const entrepriseCollaborateurs = "AdventNet";
const q16 = companies.aggregate([
  {
    $match: {
      name: { $regex: new RegExp("^" + entrepriseCollaborateurs + "$", "i") }
    }
  },
  {
    $unwind: { path: "$relationships", preserveNullAndEmptyArrays: false }
  },
  {
    $project: {
      _id: 0,
      entreprise: "$name",
      prenom: "$relationships.person.first_name",
      nom: "$relationships.person.last_name",
      fonction: "$relationships.title",
      ancien_poste: "$relationships.is_past"
    }
  }
]);
printjson(q16.toArray());

// ----------------------------------------------------------------------------
// 17. Identifier les entreprises possédant au moins un produit commercialisé
//     répertorié dans le champ products.
// ----------------------------------------------------------------------------
print("--- Requête 17 : Entreprises avec au moins un produit (products non vide) ---");
const q17 = companies.find(
  {
    "products.0": { $exists: true }
  },
  { _id: 0, name: 1, "products.name": 1 }
);
printjson(q17.limit(15).toArray());

// ----------------------------------------------------------------------------
// 18. Retrouver les entreprises ayant franchi un événement marquant (milestone)
//     au cours d'une année spécifique (ex. en 2008).
// ----------------------------------------------------------------------------
print("--- Requête 18 : Entreprises avec un milestone en 2008 ---");
const anneeMilestone = 2008;
const q18 = companies.find(
  {
    "milestones.stoned_year": anneeMilestone
  },
  { _id: 0, name: 1, milestones: 1 }
);
printjson(q18.limit(15).toArray());

// ----------------------------------------------------------------------------
// 19. Rédiger une requête de nettoyage ou d'audit des données
//     (identification des valeurs manquantes, types erronés ou doublons).
// ----------------------------------------------------------------------------
print("--- Requête 19 : Audit qualité des données (valeurs manquantes, types, doublons) ---");

// 19a. Audit des valeurs manquantes ou types erronés (ex. founded_year non numérique ou hors plage)
const q19_audit_champs = companies.aggregate([
  {
    $project: {
      name: 1,
      founded_year: 1,
      number_of_employees: 1,
      nom_manquant: {
        $or: [
          { $not: ["$name"] },
          { $eq: ["$name", ""] }
        ]
      },
      annee_type_invalide: {
        $and: [
          { $ne: ["$founded_year", null] },
          { $ne: [{ $type: "$founded_year" }, "int"] },
          { $ne: [{ $type: "$founded_year" }, "long"] },
          { $ne: [{ $type: "$founded_year" }, "double"] }
        ]
      },
      employes_negatifs: {
        $lt: [{ $ifNull: ["$number_of_employees", 0] }, 0]
      }
    }
  },
  {
    $match: {
      $or: [
        { nom_manquant: true },
        { annee_type_invalide: true },
        { employes_negatifs: true }
      ]
    }
  },
  { $limit: 20 }
]);
printjson(q19_audit_champs.toArray());

// 19b. Détection des doublons potentiels sur le champ `name`
const q19_doublons = companies.aggregate([
  {
    $match: { name: { $ne: null, $ne: "" } }
  },
  {
    $group: {
      _id: { $toLower: "$name" },
      count: { $sum: 1 },
      ids: { $push: "$_id" }
    }
  },
  {
    $match: { count: { $gt: 1 } }
  },
  {
    $sort: { count: -1 }
  },
  {
    $project: {
      _id: 0,
      nom_normalise: "$_id",
      occurrences: "$count",
      ids: 1
    }
  },
  { $limit: 15 }
]);
printjson(q19_doublons.toArray());