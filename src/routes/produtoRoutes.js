
import { Router } from 'express';

import {
  criarProduto,
  listarProdutos,
  buscarProduto,
  atualizarProduto,
  excluirProduto
} from '../controllers/produtoController.js';

import {
  authMiddleware
} from '../middlewares/authMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.post('/', criarProduto);
router.get('/', listarProdutos);
router.get('/:id', buscarProduto);
router.put('/:id', atualizarProduto);
router.delete('/:id', excluirProduto);

export default router;
