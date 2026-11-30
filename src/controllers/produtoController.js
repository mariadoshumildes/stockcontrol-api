
import { z } from 'zod';
import prisma from '../lib/prisma.js';

const produtoSchema = z.object({
  nome: z.string().trim().min(2),
  descricao: z.string().trim().optional(),
  preco: z.number().positive(),
  quantidade: z.number().int().nonnegative(),
  categoriaId: z.number().int().positive(),
  fornecedorId: z.number().int().positive()
});

// Tratamento de erros
function tratarErro(error, res) {
  if (error.code === 'P2025') {
    return res.status(404).json({
      mensagem: 'Produto não encontrado.'
    });
  }

  if (error.code === 'P2003') {
    return res.status(400).json({
      mensagem: 'Relacionamento inválido ou registro vinculado.'
    });
  }

  console.error(error);

  return res.status(500).json({
    mensagem: 'Erro interno do servidor.'
  });
}

// Validar ID
function idValido(id) {
  return Number.isSafeInteger(id) && id > 0;
}

// CREATE - Cadastrar produto
export const criarProduto = async (req, res) => {
  try {
    const validacao = produtoSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const produto = await prisma.produto.create({
      data: validacao.data,
      include: {
        categoria: true,
        fornecedor: true
      }
    });

    return res.status(201).json(produto);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Listar produtos
export const listarProdutos = async (req, res) => {
  try {
    const produtos = await prisma.produto.findMany({
      include: {
        categoria: true,
        fornecedor: true
      },
      orderBy: { id: 'asc' }
    });

    return res.status(200).json(produtos);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Buscar produto por ID
export const buscarProduto = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const produto = await prisma.produto.findUnique({
      where: { id },
      include: {
        categoria: true,
        fornecedor: true
      }
    });

    if (!produto) {
      return res.status(404).json({
        mensagem: 'Produto não encontrado.'
      });
    }

    return res.status(200).json(produto);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// UPDATE - Atualizar produto
export const atualizarProduto = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const validacao = produtoSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const produto = await prisma.produto.update({
      where: { id },
      data: validacao.data,
      include: {
        categoria: true,
        fornecedor: true
      }
    });

    return res.status(200).json(produto);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// DELETE - Excluir produto
export const excluirProduto = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    await prisma.produto.delete({
      where: { id }
    });

    return res.status(200).json({
      mensagem: 'Produto excluído com sucesso!'
    });

  } catch (error) {
    return tratarErro(error, res);
  }
};
