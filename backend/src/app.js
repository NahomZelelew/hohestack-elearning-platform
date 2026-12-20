import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, isProd } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import adminRoutes, { reportsRouter } from './modules/admin/admin.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/users.routes.js';
import catalogRoutes from './modules/catalog/catalogRoutes.js';
import { instructorRoutes } from './modules/instructor/instructor.routes.js';
import { uploadRoot } from './modules/instructor/instructor.upload.js';
import learningRoutes from './modules/learning/learning.routes.js';
import exerciseRoutes from './modules/exercises/exercises.routes.js';
import quizRoutes from './modules/quizzes/quizzes.routes.js';
import certificateRoutes from './modules/certificates/certificates.routes.js';
import aiRoutes from './modules/ai/ai.routes.js';

const app = express();

if (isProd) app.set('trust proxy', 1); // correct client IPs behind a reverse proxy (rate limiting)

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // allow the SPA to load /uploads images
app.use(
  cors({
    origin: env.CLIENT_URL.replace(/\/+$/, ''),
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
if (!isProd) app.use(morgan('dev'));

app.use(
  '/uploads',
  express.static(uploadRoot, {
    index: false,
    dotfiles: 'deny',
    setHeaders(res, filePath) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (!/\.(jpe?g|png|webp|gif|pdf)$/i.test(filePath)) {
        res.setHeader('Content-Disposition', 'attachment');
      }
    },
  })
);

app.get('/api/v1/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/me', userRoutes);
app.use('/api/v1', catalogRoutes);
app.use('/api/v1', instructorRoutes);
app.use('/api/v1', learningRoutes);
app.use('/api/v1', exerciseRoutes);
app.use('/api/v1', quizRoutes);
app.use('/api/v1', certificateRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/reports', reportsRouter);

app.use(notFound);
app.use(errorHandler);

export default app;