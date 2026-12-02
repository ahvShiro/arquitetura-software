const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env"), quiet: true });
const { MongoClient } = require("mongodb");

const client = new MongoClient(process.env.DATABASE_URL);
const db = client.db("clientes_db");

async function conectar() {
  await client.connect();
  console.log("MongoDB conectado: clientes_db");
}

module.exports = { db, conectar };
