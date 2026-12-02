const express = require("express");
const { ObjectId } = require("mongodb");
const { db, conectar } = require("./db");

const app = express();

app.use(express.json());

const produtos = db.collection("produtos");

app.get("/produtos", async (req, res) => {
    try {
        const resultado = await produtos.find().toArray();

        res.json(resultado);
    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao buscar produtos"
        });
    }
});

app.get("/produtos/:id", async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(404).json({
                erro: "Produto não encontrado"
            });
        }

        const produto = await produtos.findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!produto) {
            return res.status(404).json({
                erro: "Produto não encontrado"
            });
        }

        res.json(produto);
    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao buscar produto"
        });
    }
});

app.post("/produtos", async (req, res) => {
    const { nome, preco } = req.body;

    if (!nome || preco === undefined || preco <= 0) {
        return res.status(400).json({
            erro: "Nome e preço válido são obrigatórios"
        });
    }

    try {
        const produto = { nome, preco };
        const resultado = await produtos.insertOne(produto);

        res.status(201).json({ _id: resultado.insertedId, ...produto });
    } catch (erro) {
        res.status(500).json({
            erro: "Erro ao criar produto"
        });
    }
});

conectar()
    .then(() => {
        app.listen(3001, () => {
            console.log("Produtos rodando na porta 3001");
        });
    })
    .catch((erro) => {
        console.error(`Erro ao conectar no MongoDB: ${erro.message}`);
        process.exit(1);
    });
