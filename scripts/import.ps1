# importe companies.json dans entreprises.companies
# Pour WIndows
docker exec mongo1 mongoimport `
  --uri "mongodb://mongo1:27017/?replicaSet=rs0" `
  --db entreprises --collection companies ` # La base de données cible s'appellera entreprises
  --file /import/companies.json --drop # chemin dans le conteneur