const express = require("express");
const axios = require("axios");
const { ObjectId } = require("mongodb");
const { db, conectar } = require("./db");

const app = express();

const PRODUTOS_URL = process.env.PRODUTOS_URL || "http://localhost:3001";
const CLIENTES_URL = process.env.CLIENTES_URL || "http://localhost:3003";

app.use(express.json());

const pedidos = db.collection("pedidos");

app.get("/pedidos", async (req, res) => {
  try {
    const resultado = await pedidos.find().toArray();

    res.json(resultado);
  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao buscar pedidos",
    });
  }
});

const getClienteInfo = async (clienteId) =>  {
  try {
    return await axios.get(
      `${CLIENTES_URL}/clientes/${clienteId}`,
      {
        timeout: 3000,
      },
    );

  } catch (e) {
    if (e.response?.status === 404) {
      throw { status: 400, mensagem: "Cliente não encontrado" };
    }

    if (e.code === "ECONNREFUSED" || e.code === "ECONNABORTED" || e.response?.status === 500) {
      throw { status: 503, mensagem: "Serviço de Clientes indisponível" };
    }

    throw e;
  }
}

const getProdutoInfo = async (produtoId) =>  {
  try {
    return await axios.get(
      `${PRODUTOS_URL}/produtos/${produtoId}`,
      {
        timeout: 3000,
      },
    );

  } catch (e) {
    if (e.response?.status === 404) {
      throw { status: 400, mensagem: "Produto não encontrado" };
    }

    if (e.code === "ECONNREFUSED" || e.code === "ECONNABORTED" || e.response?.status === 500) {
      throw { status: 503, mensagem: "Serviço de Produtos indisponível" };
    }

    throw e;
  }
}

app.post("/pedidos", async (req, res) => {
  const { produtoId, clienteId, quantidade } = req.body;

  if (!produtoId || !clienteId || !quantidade || quantidade <= 0) {
    return res.status(400).json({
      erro: "produtoId, clienteId e quantidade válida são obrigatórios",
    });
  }

  try {
    const [{ data: cliente }, { data: produto }] = await Promise.all([
      getClienteInfo(clienteId),
      getProdutoInfo(produtoId),
    ]);

    const total = produto.preco * quantidade;

    const pedido = {
      produtoId: produto._id,
      clienteId: cliente._id,
      nomeProduto: produto.nome,
      precoUnitario: produto.preco,
      quantidade,
      total,
    };

    const resultado = await pedidos.insertOne(pedido);

    res.status(201).json({ _id: resultado.insertedId, ...pedido });
  } catch (erro) {
    if (erro.status) {
      return res.status(erro.status).json({
        erro: erro.mensagem,
      });
    }

    return res.status(500).json({
      erro: "Erro ao criar pedido",
    });
  }
});

app.get("/pedidos/:id", async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(404).json({
        erro: "Pedido não encontrado",
      });
    }

    const pedido = await pedidos.findOne({
      _id: new ObjectId(req.params.id),
    });

    if (!pedido) {
      return res.status(404).json({
        erro: "Pedido não encontrado",
      });
    }

    res.json(pedido);
  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao buscar pedido",
    });
  }
});

conectar()
  .then(() => {
    app.listen(3002, () => {
      console.log("Pedidos rodando na porta 3002");
    });
  })
  .catch((erro) => {
    console.error(`Erro ao conectar no MongoDB: ${erro.message}`);
    process.exit(1);
  });
