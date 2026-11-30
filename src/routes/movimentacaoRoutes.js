
import { Router } from 'express';

import {
  criarMovimentacao,
  listarMovimentacoes,
  buscarMovimentacao,
  atualizarMovimentacao,
  excluirMovimentacao
} from '../controllers/movimentacaoController.js';

import {
  authMiddleware
} from '../middlewares/authMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.post('/', criarMovimentacao);
router.get('/', listarMovimentacoes);
router.get('/:id', buscarMovimentacao);
router.put('/:id', atualizarMovimentacao);
router.delete('/:id', excluirMovimentacao);

export default router;
