
import { Router } from 'express';

import {
  criarCategoria,
  listarCategorias,
  buscarCategoria,
  atualizarCategoria,
  excluirCategoria
} from '../controllers/categoriaController.js';

import {
  authMiddleware
} from '../middlewares/authMiddleware.js';

const router = Router();

// Proteger todas as rotas com JWT
router.use(authMiddleware);

router.post('/', criarCategoria);
router.get('/', listarCategorias);
router.get('/:id', buscarCategoria);
router.put('/:id', atualizarCategoria);
router.delete('/:id', excluirCategoria);

export default router;
