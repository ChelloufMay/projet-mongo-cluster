# Pour Linux et Mac
# Importe companies.json dans entreprises.companies (replica set rs0)
docker exec mongo1 mongoimport \
  --uri "mongodb://mongo1:27017/?replicaSet=rs0" \
  --db entreprises --collection companies \
  --file /import/companies.json --drop