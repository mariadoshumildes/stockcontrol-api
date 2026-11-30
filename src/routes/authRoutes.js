
import { Router } from 'express';

import {
  register,
  login,
  forgotPassword,
  resetPassword
} from '../controllers/authController.js';

import {
  authMiddleware
} from '../middlewares/authMiddleware.js';

const router = Router();

// Cadastro
router.post('/register', register);

// Login
router.post('/login', login);

// Solicitação de recuperação de senha
router.post('/forgot-password', forgotPassword);

// Redefinição de senha
router.post('/reset-password', resetPassword);

// Teste de autenticação
router.get('/teste', authMiddleware, (req, res) => {
  return res.status(200).json({
    mensagem: 'Acesso autorizado!',
    usuarioId: req.usuarioId
  });
});

export default router;
