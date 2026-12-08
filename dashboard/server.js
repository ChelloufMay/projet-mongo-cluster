
/*
 * SERVEUR DU DASHBOARD
 * Ce fichier :
 * 1. Se connecte au Replica Set MongoDB.
 * 2. Exécute les requêtes statistiques.
 * 3. Envoie les résultats au navigateur via une API.
 */

// Importation des bibliothèques nécessaires
const express = require('express');       // Création du serveur web
const { MongoClient } = require('mongodb'); // Connexion à MongoDB
const path = require('path');             // Gestion des chemins des fichiers

// Création de l'application Express
const app = express();

// Port utilisé par le serveur web
const PORT = 3000;

// Chaîne de connexion aux trois membres du Replica Set
// Les noms mongo1, mongo2 et mongo3 sont résolus grâce au réseau Docker.
const MONGO_URI =
  "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/?replicaSet=rs0";

// Nom de la base de données
const DB_NAME = "entreprises";

// Autorise Express à servir les fichiers du dossier public
// Ce dossier contient notamment index.html.
app.use(express.static(path.join(__dirname, 'public')));

// Variable qui contiendra la connexion à la base de données
let db;

// Connexion au Replica Set MongoDB
MongoClient.connect(MONGO_URI)
  .then(client => {
    // Exécuté lorsque la connexion réussit
    console.log("Connecté au Replica Set MongoDB !");

    // Sélection de la base de données entreprises
    db = client.db(DB_NAME);
  })
  .catch(err => {
    // Affiche une erreur si la connexion échoue
    console.error("Erreur connexion MongoDB:", err);
  });


// ============================================================
// ROUTE API : /api/kpis
// Cette route renvoie les 6 indicateurs statistiques du dashboard.


app.get('/api/kpis', async (req, res) => {

  try {

    // Vérifie que la connexion à MongoDB est disponible
    if (!db) {
      return res.status(500).json({ error: "Base non prête" });
    }

    // Accès à la collection companies
    const companies = db.collection('companies');


    // --------------------------------------------------------
    // 1. VOLUME GLOBAL
    // Compte le nombre total d'entreprises dans la collection.


    const totalCompanies = await companies.countDocuments();


    // --------------------------------------------------------
    // 2. DISTRIBUTION SECTORIELLE
    // Regroupe les entreprises par catégorie.
    // Affiche les 10 secteurs les plus représentés.


    const sectors = await companies.aggregate([

      {
        $match: {
          // Le champ doit exister et ne doit être ni nul ni vide.
          category_code: {
            $exists: true,
            $nin: [null, ""]
          }
        }
      },

      {
        // Regroupement par secteur d'activité
        $group: {
          _id: "$category_code",
          count: { $sum: 1 }
        }
      },

      {
        // Classement décroissant
        $sort: { count: -1 }
      },

      {
        // Conservation des 10 premiers secteurs
        $limit: 10
      }

    ]).toArray();


    // --------------------------------------------------------
    // 3. STATISTIQUES RH
    // Calcule la moyenne d'employés par secteur.
    // Affiche les 10 catégories ayant les moyennes les plus élevées.
   

    const avgEmployees = await companies.aggregate([

      {
        $match: {

          // Vérification du secteur d'activité
          category_code: {
            $exists: true,
            $nin: [null, ""]
          },

          // On conserve les entreprises ayant plus de 0 employé.
          number_of_employees: {
            $gt: 0
          }
        }
      },

      {
        // Calcul de la moyenne par secteur
        $group: {
          _id: "$category_code",
          avgEmp: { $avg: "$number_of_employees" }
        }
      },

      {
        // Classement par moyenne décroissante
        $sort: { avgEmp: -1 }
      },

      {
        // Conservation des 10 premiers résultats
        $limit: 10
      }

    ]).toArray();


    // --------------------------------------------------------
    // 4. CLASSEMENT DES LEADERS
    // Recherche les 5 entreprises ayant le plus d'employés.


    const top5 = await companies.find(

      // Condition : nombre d'employés supérieur à 0
      {
        number_of_employees: { $gt: 0 }
      },

      // Champs à afficher
      {
        projection: {
          _id: 0,
          name: 1,
          number_of_employees: 1,
          category_code: 1
        }
      }

    )
      // Tri par nombre d'employés décroissant
      .sort({ number_of_employees: -1 })

      // Conservation des 5 premières entreprises
      .limit(5)

      // Transformation du curseur en tableau
      .toArray();


    // --------------------------------------------------------
    // 5. PRÉSENCE DIGITALE
    // Compte les entreprises possédant une URL de blog renseignée.
    // Calcule ensuite leur pourcentage.
    // --------------------------------------------------------

    const withBlog = await companies.countDocuments({

      blog_url: {
        $exists: true,
        $nin: [null, ""]
      }

    });

    // Calcul du pourcentage d'entreprises possédant un blog
    const blogPercent = totalCompanies > 0
      ? ((withBlog / totalCompanies) * 100).toFixed(1)
      : 0;


    // --------------------------------------------------------
    // 6. RÉPARTITION GÉOGRAPHIQUE
    // Regroupe les entreprises selon le pays de leurs bureaux.
    // Affiche les 10 pays les plus représentés.
    // --------------------------------------------------------

    const geo = await companies.aggregate([

      {
        // Sépare les éléments du tableau offices
        // pour traiter chaque bureau individuellement.
        $unwind: "$offices"
      },

      {
        $match: {

          // Le code pays doit exister et être renseigné.
          "offices.country_code": {
            $exists: true,
            $nin: [null, ""]
          }

        }
      },

      {
        // Regroupement par code pays
        $group: {
          _id: "$offices.country_code",
          count: { $sum: 1 }
        }
      },

      {
        // Tri décroissant
        $sort: { count: -1 }
      },

      {
        // Conservation des 10 premiers pays
        $limit: 10
      }

    ]).toArray();


    // --------------------------------------------------------
    // ENVOI DES RÉSULTATS AU NAVIGATEUR
    // Les résultats sont envoyés au format JSON.


    res.json({

      totalCompanies,
      sectors,
      avgEmployees,
      top5,

      blogStats: {
        withBlog,
        withoutBlog: totalCompanies - withBlog,
        blogPercent
      },

      geo

    });

  } catch (err) {

    // Gestion des erreurs pendant les requêtes MongoDB
    console.error(err);

    // Envoi d'une réponse d'erreur au navigateur
    res.status(500).json({ error: err.message });

  }

});


// ============================================================
// DÉMARRAGE DU SERVEUR WEB
// Le dashboard sera accessible sur le port 3000.


app.listen(PORT, () => {
  console.log(`Dashboard lancé sur http://localhost:${PORT}`);
});
