
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { z } from 'zod';
import prisma from '../lib/prisma.js';

const registerSchema = z.object({
  nome: z.string().trim().min(3),
  email: z.string().trim().email(),
  senha: z.string().min(6).max(72)
});

export const register = async (req, res) => {
  try {
    const validacao = registerSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const { nome, senha } = validacao.data;
    const email = validacao.data.email.toLowerCase();

    // Verificar se o usuário já existe
    const usuarioExiste = await prisma.usuario.findUnique({
      where: { email }
    });

    if (usuarioExiste) {
      return res.status(400).json({
        mensagem: 'E-mail já cadastrado.'
      });
    }

    // Proteger a senha com Bcrypt
    const senhaHash = await bcrypt.hash(senha, 10);

    // Cadastrar usuário no banco
    const usuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: senhaHash
      },
      select: {
        id: true,
        nome: true,
        email: true,
        criadoEm: true
      }
    });

    return res.status(201).json({
      mensagem: 'Usuário cadastrado com sucesso!',
      usuario
    });

  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({
        mensagem: 'E-mail já cadastrado.'
      });
    }

    console.error(error);

    return res.status(500).json({
      mensagem: 'Erro interno do servidor.'
    });
  }
};

const loginSchema = z.object({
  email: z.string().trim().email(),
  senha: z.string().min(1)
});

export const login = async (req, res) => {
  try {
    const validacao = loginSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const { senha } = validacao.data;
    const email = validacao.data.email.toLowerCase();

    const usuario = await prisma.usuario.findUnique({
      where: { email }
    });

    if (!usuario) {
      return res.status(401).json({
        mensagem: 'E-mail ou senha inválidos.'
      });
    }

    const senhaValida = await bcrypt.compare(
      senha,
      usuario.senha
    );

    if (!senhaValida) {
      return res.status(401).json({
        mensagem: 'E-mail ou senha inválidos.'
      });
    }

    const token = jwt.sign(
      { id: usuario.id },
      process.env.JWT_SECRET,
      { expiresIn: '1d', algorithm: 'HS256' }
    );

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email
      }
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      mensagem: 'Erro interno do servidor.'
    });
  }
};

const forgotPasswordSchema = z.object({
  email: z.string().trim().email()
});

const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  novaSenha: z.string().min(6).max(72)
});

// Solicitar recuperação de senha
export const forgotPassword = async (req, res) => {
  try {
    const validacao = forgotPasswordSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'E-mail inválido.'
      });
    }

    const email = validacao.data.email.toLowerCase();

    const usuario = await prisma.usuario.findUnique({
      where: { email }
    });

    const mensagem =
      'Se o e-mail estiver cadastrado, a recuperação será disponibilizada.';

    if (!usuario) {
      return res.status(200).json({ mensagem });
    }

    // Gerar token aleatório
    const token = crypto.randomBytes(32).toString('hex');

    // Proteger o token armazenado no banco
    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // Validade de 15 minutos
    const resetExpira = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        resetToken: tokenHash,
        resetExpira
      }
    });

    // Simulação de recuperação para avaliação
    if (process.env.NODE_ENV === 'development') {
      return res.status(200).json({
        mensagem: 'Token de recuperação gerado!',
        token,
        expiraEm: resetExpira
      });
    }

    return res.status(200).json({ mensagem });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      mensagem: 'Erro interno do servidor.'
    });
  }
};

// Redefinir senha
export const resetPassword = async (req, res) => {
  try {
    const validacao = resetPasswordSchema.safeParse(req.body);

    if (!validacao.success) {
      return res.status(400).json({
        mensagem: 'Dados inválidos.',
        erros: validacao.error.issues
      });
    }

    const { token, novaSenha } = validacao.data;

    const tokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // Proteger a nova senha
    const senhaHash = await bcrypt.hash(novaSenha, 10);

    // Validar e invalidar o token em uma única operação
    const resultado = await prisma.usuario.updateMany({
      where: {
        resetToken: tokenHash,
        resetExpira: {
          gt: new Date()
        }
      },
      data: {
        senha: senhaHash,
        resetToken: null,
        resetExpira: null
      }
    });

    if (resultado.count === 0) {
      return res.status(400).json({
        mensagem: 'Token inválido, expirado ou já utilizado.'
      });
    }

    return res.status(200).json({
      mensagem: 'Senha redefinida com sucesso!'
    });

  } catch (error) {
    console.error(error);

    return res.status(500).json({
      mensagem: 'Erro interno do servidor.'
    });
  }
};
