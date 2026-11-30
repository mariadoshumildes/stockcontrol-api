
import { z } from 'zod';
import prisma from '../lib/prisma.js';

const categoriaSchema = z.object({
  nome: z.string().trim().min(2),
  descricao: z.string().trim().optional()
});

// Tratamento de erros
function tratarErro(error, res) {
  if (error.code === 'P2002') {
    return res.status(400).json({
      mensagem: 'Categoria já cadastrada.'
    });
  }

  if (error.code === 'P2025') {
    return res.status(404).json({
      mensagem: 'Categoria não encontrada.'
    });
  }

  if (error.code === 'P2003') {
    return res.status(400).json({
      mensagem: 'Categoria vinculada a produtos.'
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

// CREATE - Cadastrar categoria
export const criarCategoria = async (req, res) => {
  try {
    const validacao = categoriaSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const categoria = await prisma.categoria.create({
      data: validacao.data
    });

    return res.status(201).json(categoria);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Listar categorias
export const listarCategorias = async (req, res) => {
  try {
    const categorias = await prisma.categoria.findMany({
      orderBy: { id: 'asc' }
    });

    return res.status(200).json(categorias);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Buscar categoria por ID
export const buscarCategoria = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const categoria = await prisma.categoria.findUnique({
      where: { id }
    });

    if (!categoria) {
      return res.status(404).json({
        mensagem: 'Categoria não encontrada.'
      });
    }

    return res.status(200).json(categoria);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// UPDATE - Atualizar categoria
export const atualizarCategoria = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const validacao = categoriaSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const categoria = await prisma.categoria.update({
      where: { id },
      data: validacao.data
    });

    return res.status(200).json(categoria);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// DELETE - Excluir categoria
export const excluirCategoria = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    await prisma.categoria.delete({
      where: { id }
    });

    return res.status(200).json({
      mensagem: 'Categoria excluída com sucesso!'
    });

  } catch (error) {
    return tratarErro(error, res);
  }
};
