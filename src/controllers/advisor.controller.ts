import { Router, Request, Response, NextFunction } from 'express';
import { RagService } from '../services/rag.service';

const router = Router();

// Chat with RAG LLM Advisor
router.post('/advisor/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, message, model } = req.body;
    if (!userId || !message) {
      return res.status(400).json({ error: 'userId and message are required' });
    }
    const reply = await RagService.chat(userId, message, model);
    res.status(200).json(reply);
  } catch (error) {
    next(error);
  }
});

// Index/Re-index User Financial Data in Vector DB
router.post('/advisor/index/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const result = await RagService.indexUserFinancials(userId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

// Get Persistent Chat Messages for User
router.get('/advisor/history/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const history = await RagService.getChatHistory(userId);
    res.status(200).json(history);
  } catch (error) {
    next(error);
  }
});

// Clear Persistent Chat Messages on Sign Out
router.delete('/advisor/history/:userId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId } = req.params;
    const result = await RagService.clearChatHistory(userId);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
