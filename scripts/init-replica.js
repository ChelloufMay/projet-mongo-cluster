// Initialise le replica set rs0 (3 membres).
// Une priorité plus élevée favorise l'élection d'un serveur, 
// elle ne remplace pas le mécanisme d'élection et ne garantit pas 
// que ce serveur soit toujours PRIMARY.
try {
  rs.status();   // état actuel du Replica Set
  print("Replica set déjà initialisé.");
} catch (e) {
  rs.initiate({  // démarrer la configuration du Replica Set.
    _id: "rs0",   // nom du Replica Set
    members: [
      { _id: 0, host: "mongo1:27017", priority: 2 }, // préféré comme primaire
      { _id: 1, host: "mongo2:27017", priority: 1 },
      { _id: 2, host: "mongo3:27017", priority: 1 }
    ]
  });
  print("rs.initiate() exécuté.");
}