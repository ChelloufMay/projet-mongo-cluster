// Récupère les informations dans MongoDB
const express = require('express');  // permet de créer un serveur web.
const { MongoClient } = require('mongodb'); // permet à JavaScript de se connecter à MongoDB.
const path = require('path'); // permet de manipuler les chemins des fichiers et dossiers

const app = express();
const PORT = 3000;

// Chaîne de connexion Replica Set (utilise les noms des conteneurs Docker)
const MONGO_URI = "mongodb://mongo1:27017,mongo2:27017,mongo3:27017/?replicaSet=rs0";
const DB_NAME = "entreprises";

app.use(express.static(path.join(__dirname, 'public')));

let db;

// Connexion à MongoDB
MongoClient.connect(MONGO_URI) // essaie de se connecter au Replica Set
  .then(client => {  // est exécuté si la connexion réussit.
    console.log("Connecté au Replica Set MongoDB !");
    db = client.db(DB_NAME);
  })
  .catch(err => console.error("Erreur connexion MongoDB:", err));

// Route API qui renvoie les 6 KPIs
app.get('/api/kpis', async (req, res) => {
    // async: la fonction peut attendre des opérations asynchrones, par exemple les requêtes MongoDB.
    // req: représente la demande reçue.
    // res: représente la réponse que le serveur doit envoyer.
  try {
    if (!db) return res.status(500).json({ error: "Base non prête" });
    const companies = db.collection('companies');

    // 1. Volume global
    const totalCompanies = await companies.countDocuments();

    // 2. Distribution sectorielle (Top 10 category_code)
    const sectors = await companies.aggregate([
      { $match: { category_code: { $ne: null, $ne: "" } } },
      { $group: { _id: "$category_code", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]).toArray();

    // 3. Statistiques RH : Moyenne d'employés par catégorie (Top 10)
    const avgEmployees = await companies.aggregate([
      { $match: { category_code: { $ne: null, $ne: "" }, number_of_employees: { $gt: 0 } } },
      { $group: { _id: "$category_code", avgEmp: { $avg: "$number_of_employees" } } },
      { $sort: { avgEmp: -1 } },
      { $limit: 10 }
    ]).toArray();

    // 4. Classement des leaders : Top 5 entreprises par employés
    const top5 = await companies.find(
      { number_of_employees: { $gt: 0 } },
      { projection: { _id: 0, name: 1, number_of_employees: 1, category_code: 1 } }
    ).sort({ number_of_employees: -1 }).limit(5).toArray();

    // 5. Présence digitale : Pourcentage avec blog_url
    const withBlog = await companies.countDocuments({
      blog_url: { $exists: true, $ne: null, $ne: "" }
    });
    const blogPercent = totalCompanies > 0 ? ((withBlog / totalCompanies) * 100).toFixed(1) : 0;

    // 6. Répartition géographique : Top 10 pays (via offices.country_code)
    const geo = await companies.aggregate([
      { $unwind: "$offices" },
      { $match: { "offices.country_code": { $ne: null, $ne: "" } } },
      { $group: { _id: "$offices.country_code", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]).toArray();

    res.json({
      totalCompanies,
      sectors,
      avgEmployees,
      top5,
      blogStats: { withBlog, withoutBlog: totalCompanies - withBlog, blogPercent },
      geo
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Dashboard lancé sur http://localhost:${PORT}`);
});