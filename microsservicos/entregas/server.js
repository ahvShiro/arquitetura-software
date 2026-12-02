const express = require("express");
const axios = require("axios");
const { conectar } = require("./db");

const app = express();
const mongoose = require('mongoose')
const crypto = require('crypto')

const PEDIDOS_URL = process.env.PEDIDOS_URL || "http://localhost:3002";


const Status = Object.freeze({
  PREPARANDO: 'PREPARANDO', 
  ENVIADO: 'ENVIADO', 
  EM_TRANSITO:'EM_TRANSITO', 
  ENTREGUE: 'ENTREGUE',
  CANCELADO:'CANCELADO'
});

const entregaSchema = new mongoose.Schema(
  {
    pedido_id: {type: String, required: true},
    endereco: {type: String, required: true},
    status: {type: String, enum: Object.values(Status),default: Status.PREPARANDO},
    codigo_rastreio: {type: String, unique: true, default: () => crypto.randomUUID()},
  }
)

const Entrega = mongoose.model("Entrega", entregaSchema);

app.use(express.json());


app.get("/entregas", async (req, res) => {
  try {
    const resultado = await Entrega.find();

    res.json(resultado);
  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao buscar entregas",
    });
  }
});

const getPedidoInfo = async (pedidoId) =>  {
  try {
    return await axios.get(
      `${PEDIDOS_URL}/pedidos/${pedidoId}`,
      {
        timeout: 3000,
      },
    );

  } catch (e) {
    if (e.response?.status === 404) {
      throw { status: 400, mensagem: "Pedido não encontrado" };
    }

    if (e.code === "ECONNREFUSED" || e.code === "ECONNABORTED" || e.response?.status === 500) {
      throw { status: 503, mensagem: "Serviço de Pedidos indisponível" };
    }

    throw e;
  }
}

app.post("/entregas", async (req, res) => {
  const { pedido_id, endereco } = req.body;

  if (!pedido_id || !endereco) {
    return res.status(400).json({
      erro: "pedido_id e endereço são obrigatórios",
    });
  }

  try {
    const { data: pedido } = await getPedidoInfo(pedido_id);

    const entrega = await Entrega.create({
      pedido_id: pedido._id,
      endereco,
    });

    res.status(201).json(entrega);

  } catch (erro) {
    if (erro.status) {
      return res.status(erro.status).json({
        erro: erro.mensagem,
      });
    }

    return res.status(500).json({
      erro: "Erro ao criar entrega",
    });
  }
});


app.get("/entregas/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({
        erro: "Entrega não encontrada",
      });
    }

    const entrega = await Entrega.findById(req.params.id);

    if (!entrega) {
      return res.status(404).json({
        erro: "Entrega não encontrada",
      });
    }

    res.json(entrega);
  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao buscar entrega",
    });
  }
});


app.get("/entregas/pedido/:pedido_id", async (req, res) => {
  try {
    const resultado = await Entrega.find({ pedido_id: req.params.pedido_id });

    res.json(resultado);
  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao buscar entregas",
    });
  }
});

app.put("/entregas/:id/status", async (req, res) => {
  const { status } = req.body;

  if (!Object.values(Status).includes(status)) {
    return res.status(422).json({
      erro: "Status inválido",
    });
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({
      erro: "Entrega não encontrada",
    });
  }

  try {
    const entrega = await Entrega.findByIdAndUpdate(
      req.params.id,
      { status },
      { returnDocument: "after", runValidators: true },
    );

    if (!entrega) {
      return res.status(404).json({
        erro: "Entrega não encontrada",
      });
    }

    res.json(entrega);

  } catch (erro) {
    res.status(500).json({
      erro: "Erro ao atualizar entrega",
    });
  }
});


conectar()
  .then(() => {
    app.listen(3004, () => {
      console.log("Entregas rodando na porta 3004");
    });
  })
  .catch((erro) => {
    console.error(`Erro ao conectar no MongoDB: ${erro.message}`);
    process.exit(1);
  });
