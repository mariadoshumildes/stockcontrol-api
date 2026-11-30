
import { z } from 'zod';
import prisma from '../lib/prisma.js';

const fornecedorSchema = z.object({
  nome: z.string().trim().min(3),
  telefone: z.string().trim().min(8).optional(),
  email: z.string().trim().email().optional()
});

// Tratamento de erros
function tratarErro(error, res) {
  if (error.code === 'P2025') {
    return res.status(404).json({
      mensagem: 'Fornecedor não encontrado.'
    });
  }

  if (error.code === 'P2003') {
    return res.status(400).json({
      mensagem: 'Fornecedor vinculado a produtos.'
    });
  }

  console.error(error);

  return res.status(500).json({
    mensagem: 'Erro interno do servidor.'
  });
}

// Validação do ID
function idValido(id) {
  return Number.isSafeInteger(id) && id > 0;
}

// CREATE - Cadastrar fornecedor
export const criarFornecedor = async (req, res) => {
  try {
    const validacao = fornecedorSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const fornecedor = await prisma.fornecedor.create({
      data: validacao.data
    });

    return res.status(201).json(fornecedor);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Listar fornecedores
export const listarFornecedores = async (req, res) => {
  try {
    const fornecedores = await prisma.fornecedor.findMany({
      orderBy: { id: 'asc' }
    });

    return res.status(200).json(fornecedores);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// READ - Buscar fornecedor por ID
export const buscarFornecedor = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const fornecedor = await prisma.fornecedor.findUnique({
      where: { id }
    });

    if (!fornecedor) {
      return res.status(404).json({
        mensagem: 'Fornecedor não encontrado.'
      });
    }

    return res.status(200).json(fornecedor);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// UPDATE - Atualizar fornecedor
export const atualizarFornecedor = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    const validacao = fornecedorSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const fornecedor = await prisma.fornecedor.update({
      where: { id },
      data: validacao.data
    });

    return res.status(200).json(fornecedor);

  } catch (error) {
    return tratarErro(error, res);
  }
};

// DELETE - Excluir fornecedor
export const excluirFornecedor = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!idValido(id)) {
      return res.status(400).json({
        mensagem: 'ID inválido.'
      });
    }

    await prisma.fornecedor.delete({
      where: { id }
    });

    return res.status(200).json({
      mensagem: 'Fornecedor excluído com sucesso!'
    });

  } catch (error) {
    return tratarErro(error, res);
  }
};
