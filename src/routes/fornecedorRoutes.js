
import { Router } from 'express';

import {
  criarFornecedor,
  listarFornecedores,
  buscarFornecedor,
  atualizarFornecedor,
  excluirFornecedor
} from '../controllers/fornecedorController.js';

import {
  authMiddleware
} from '../middlewares/authMiddleware.js';

const router = Router();

// Proteção das rotas com JWT
router.use(authMiddleware);

router.post('/', criarFornecedor);
router.get('/', listarFornecedores);
router.get('/:id', buscarFornecedor);
router.put('/:id', atualizarFornecedor);
router.delete('/:id', excluirFornecedor);

export default router;
