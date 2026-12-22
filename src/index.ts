import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';
import aaRouter from './controllers/aa.controller';
import creditRouter from './controllers/credit.controller';
import advisorRouter from './controllers/advisor.controller';
import loanRouter from './controllers/loan.controller';
import userRouter from './controllers/user.controller';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Security & Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Mount API Controllers
app.use('/api/v1', aaRouter);
app.use('/api/v1', creditRouter);
app.use('/api/v1', advisorRouter);
app.use('/api/v1', loanRouter);
app.use('/api/v1', userRouter);

// Swagger Documentation Route
try {
  const swaggerDocument = YAML.load(path.join(__dirname, 'swagger.yaml'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
} catch (error) {
  console.warn('Swagger specification loading deferred:', error);
}

// Health Check
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    service: 'FinPilot Core Backend',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Global Error Handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('[FinPilot Error]:', err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message,
  });
});

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`🚀 FinPilot Core Backend running on port ${PORT}`);
  console.log(`📑 OpenAPI Docs available at http://127.0.0.1:${PORT}/docs`);
});
