const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env"), quiet: true });
const mongoose = require("mongoose");


async function conectar() {
  await mongoose.connect(process.env.DATABASE_URL, {dbName: "entregas_db"})
  console.log("MongoDB conectado: entregas_db");
}

module.exports = { conectar };
