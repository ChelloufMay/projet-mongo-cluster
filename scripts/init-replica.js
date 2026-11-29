// Initialise le replica set rs0 (3 membres).
try {
  rs.status();
  print("Replica set déjà initialisé.");
} catch (e) {
  rs.initiate({
    _id: "rs0",
    members: [
      { _id: 0, host: "mongo1:27017", priority: 2 }, // préféré comme primaire
      { _id: 1, host: "mongo2:27017", priority: 1 },
      { _id: 2, host: "mongo3:27017", priority: 1 }
    ]
  });
  print("rs.initiate() exécuté.");
}