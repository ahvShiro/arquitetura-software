const express = require("express");
const { ObjectId } = require("mongodb");
const { db, conectar } = require("./db");

const app = express();

app.use(express.json());

const clientes = db.collection("clientes");

app.get("/clientes", async (req, res) => {
  try {
    const resultado = await clientes.find().toArray();

    if (resultado.length <= 0) {
      return res.status(404).json({ erro: "Clientes não encontrados" });
    }

    res.json(resultado);
  } catch (e) {
    res.status(500).json({
      erro: "Erro ao buscar clientes",
    });
  }
});

app.get("/clientes/:id", async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        erro: "Cliente não encontrado",
      });
    }

    const cliente = await clientes.findOne({
      _id: new ObjectId(req.params.id),
    });

    if (!cliente) {
      return res.status(404).json({
        erro: "Cliente não encontrado",
      });
    }

    res.json(cliente);
  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao buscar cliente",
    });
  }
});

app.post("/clientes", async (req, res) => {
  const { nome, sobrenome, email, telefone } = req.body;

  if (!nome) {
    return res.status(400).json({
      erro: "Nome é obrigatório",
    });
  }

  if (!sobrenome) {
    return res.status(400).json({
      erro: "Sobrenome é obrigatório",
    });
  }

  if (!email) {
    return res.status(400).json({
      erro: "Email é obrigatório",
    });
  }

  try {
    const existente = await clientes.findOne({ email });

    if (existente) {
      return res.status(409).json({
        erro: "Email já cadastrado",
      });
    }

    const cliente = { nome, sobrenome, email, telefone };
    const resultado = await clientes.insertOne(cliente);

    res.status(201).json({ _id: resultado.insertedId, ...cliente });
  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao criar cliente",
    });
  }
});

conectar()
  .then(() => {
    app.listen(3003, () => {
      console.log("Clientes rodando na porta 3003");
    });
  })
  .catch((erro) => {
    console.error(`Erro ao conectar no MongoDB: ${erro.message}`);
    process.exit(1);
  });
