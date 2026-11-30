
import { z } from 'zod';
import prisma from '../lib/prisma.js';

const movimentacaoSchema = z.object({
  tipo: z.enum(['ENTRADA', 'SAIDA']),
  quantidade: z.number().int().positive(),
  observacao: z.string().trim().optional(),
  produtoId: z.number().int().positive()
});

// Tratamento de erros
function tratarErro(error, res) {
  if (error.status) {
    return res.status(error.status).json({
      mensagem: error.message
    });
  }

  if (error.code === 'P2025') {
    return res.status(404).json({
      mensagem: 'Registro não encontrado.'
    });
  }

  if (error.code === 'P2003') {
    return res.status(400).json({
      mensagem: 'Relacionamento inválido.'
    });
  }

  console.error(error);

  return res.status(500).json({
    mensagem: 'Erro interno do servidor.'
  });
}

function gerarErro(mensagem, status) {
  const error = new Error(mensagem);
  error.status = status;
  return error;
}

function idValido(id) {
  return Number.isSafeInteger(id) && id > 0;
}

// Calcular efeito da movimentação
function calcularEfeito(tipo, quantidade) {
  return tipo === 'ENTRADA'
    ? quantidade
    : -quantidade;
}

// Atualizar estoque com segurança
async function alterarEstoque(tx, produtoId, diferenca) {
  const produto = await tx.produto.findUnique({
    where: { id: produtoId }
  });

  if (!produto) {
    throw gerarErro('Produto não encontrado.', 404);
  }

  const novoEstoque = produto.quantidade + diferenca;

  if (novoEstoque < 0) {
    throw gerarErro('Estoque insuficiente.', 400);
  }

  return tx.produto.update({
    where: { id: produtoId },
    data: { quantidade: novoEstoque }
  });
}

// CREATE - Cadastrar movimentação
export const criarMovimentacao = async (req, res) => {
  try {
    const validacao = movimentacaoSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const dados = validacao.data;

    const movimentacao = await prisma.$transaction(
      async (tx) => {
        const efeito = calcularEfeito(
          dados.tipo,
          dados.quantidade
        );

        await alterarEstoque(
          tx,
          dados.produtoId,
          efeito
        );

        return tx.movimentacao.create({
          data: dados,
          include: { produto: true }
        });
      }
    );

    return res.status(201).json(movimentacao);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Listar movimentações
export const listarMovimentacoes = async (req, res) => {
  try {
    const movimentacoes = await prisma.movimentacao.findMany({
      include: { produto: true },
      orderBy: { id: 'asc' }
    });

    return res.status(200).json(movimentacoes);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Buscar movimentação por ID
export const buscarMovimentacao = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const movimentacao = await prisma.movimentacao.findUnique({
      where: { id },
      include: { produto: true }
    });

    if (!movimentacao) {
      return res.status(404).json({
        mensagem: 'Movimentação não encontrada.'
      });
    }

    return res.status(200).json(movimentacao);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// UPDATE - Atualizar movimentação
export const atualizarMovimentacao = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const validacao = movimentacaoSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const dados = validacao.data;

    const movimentacao = await prisma.$transaction(
      async (tx) => {
        const antiga = await tx.movimentacao.findUnique({
          where: { id }
        });

        if (!antiga) {
          throw gerarErro(
            'Movimentação não encontrada.',
            404
          );
        }

        const efeitoAntigo = calcularEfeito(
          antiga.tipo,
          antiga.quantidade
        );

        const efeitoNovo = calcularEfeito(
          dados.tipo,
          dados.quantidade
        );

        if (antiga.produtoId === dados.produtoId) {
          await alterarEstoque(
            tx,
            dados.produtoId,
            efeitoNovo - efeitoAntigo
          );
        } else {
          await alterarEstoque(
            tx,
            antiga.produtoId,
            -efeitoAntigo
          );

          await alterarEstoque(
            tx,
            dados.produtoId,
            efeitoNovo
          );
        }

        return tx.movimentacao.update({
          where: { id },
          data: dados,
          include: { produto: true }
        });
      }
    );

    return res.status(200).json(movimentacao);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// DELETE - Excluir movimentação
export const excluirMovimentacao = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    await prisma.$transaction(async (tx) => {
      const movimentacao = await tx.movimentacao.findUnique({
        where: { id }
      });

      if (!movimentacao) {
        throw gerarErro(
          'Movimentação não encontrada.',
          404
        );
      }

      const efeito = calcularEfeito(
        movimentacao.tipo,
        movimentacao.quantidade
      );

      await alterarEstoque(
        tx,
        movimentacao.produtoId,
        -efeito
      );

      await tx.movimentacao.delete({
        where: { id }
      });
    });

    return res.status(200).json({
      mensagem: 'Movimentação excluída com sucesso!'
    });

  } catch (error) {
    return tratarErro(error, res);
  }
};
