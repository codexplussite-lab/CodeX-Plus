import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { config } from './config/env';
import healthRoutes from './routes/health.routes';
import contactRoutes from './routes/contact.routes';
import bookingRoutes from './routes/booking.routes';
import teamRoutes from './routes/team.routes';
import servicesRoutes from './routes/services.routes';
import cmsRoutes from './routes/cms.routes';
import authRoutes from './routes/auth.routes';
import statsRoutes from './routes/stats.routes';
import newsletterRoutes from './routes/newsletter.routes';
import uploadRoutes, { UPLOADS_DIR } from './routes/upload.routes';
import projectPreviewRoutes from './routes/projectPreview.routes';
import { storage } from './db/storage';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler';
import { handleDynamicSitemap, handleDynamicLlmsTxt, renderDynamicSeoHtml } from './seo/seoRenderer';

export const createApp = (): Application => {
  const app = express();

  // Behind nginx on the VPS: use X-Forwarded-For from the local proxy for req.ip
  app.set('trust proxy', 'loopback');

  // Security headers (crossOriginResourcePolicy: 'cross-origin' so /api/uploads images render across ports/origins)
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com', 'https://www.google-analytics.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          connectSrc: ["'self'", 'https://codexplus.site', 'https://www.google-analytics.com', 'https://region1.google-analytics.com'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: null,
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // CORS configuration
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps, curl, or Postman)
        if (!origin) return callback(null, true);
        if (config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false); // Unknown origins get no CORS headers
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    })
  );

  // Request parsing (30mb strictly for /api/upload & /api/cms; 256kb for public endpoints)
  app.use('/api/upload', express.json({ limit: '30mb' }));
  app.use('/api/uploads', express.json({ limit: '30mb' }));
  app.use('/api/cms', express.json({ limit: '30mb' }));
  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: true, limit: '256kb' }));

  // Canonical www -> non-www 301 redirect in production
  if (config.nodeEnv === 'production') {
    app.use((req, res, next) => {
      const host = String(req.headers.host || '').toLowerCase();
      if (host.startsWith('www.codexplus.site')) {
        return res.redirect(301, `https://codexplus.site${req.originalUrl}`);
      }
      return next();
    });
  }

  // HTTP Request logger
  if (config.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  // Dynamic SEO & AI Discovery endpoints (always synchronized with live PostgreSQL CMS)
  app.get('/sitemap.xml', (req, res, next) => {
    handleDynamicSitemap(req, res).catch(next);
  });
  app.get('/llms.txt', (req, res, next) => {
    handleDynamicLlmsTxt(req, res).catch(next);
  });

  // Dynamic /favicon.ico handler so browsers requesting /favicon.ico directly always receive the Admin CMS favicon
  app.get('/favicon.ico', async (_req, res) => {
    try {
      const cms = (await storage.getCmsContent()) as Record<string, any> | null;
      const fav = String(cms?.settings?.favicon || '').trim();
      if (fav) {
        let filename = '';
        if (fav.includes('view?f=')) {
          filename = decodeURIComponent(fav.split('view?f=')[1].split('&')[0]);
        } else if (fav.includes('uploads/')) {
          filename = decodeURIComponent(fav.split('uploads/')[1].split('?')[0]);
        }
        if (filename) {
          const media = await storage.getMedia(filename, UPLOADS_DIR);
          if (media) {
            res.set({
              'Content-Type': media.mimeType,
              'Cache-Control': 'no-cache, must-revalidate',
            });
            res.status(200).send(media.data);
            return;
          }
        }
      }
      const fallbackPath = path.resolve(__dirname, '../../Frontend/dist/favicon.png');
      if (fs.existsSync(fallbackPath)) {
        res.set('Cache-Control', 'no-cache');
        res.sendFile(fallbackPath);
        return;
      }
      res.status(404).end();
    } catch {
      res.status(404).end();
    }
  });

  // Root welcome endpoint
  app.get('/', (req, res, next) => {
    // In production/browser requests, serve dynamically SEO-injected SPA index.html when HTML is requested
    const acceptsHtml = req.headers.accept && req.headers.accept.includes('text/html');
    if (config.nodeEnv !== 'test' && acceptsHtml) {
      const frontendDistPath = path.resolve(__dirname, '../../Frontend/dist');
      if (fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
        renderDynamicSeoHtml(frontendDistPath, '/')
          .then(({ status, html }) => res.status(status).type('html').send(html))
          .catch(next);
        return;
      }
    }

    res.json({
      name: 'CODEXplus API',
      status: 'active',
      docs: '/api/health',
      domain: 'codexplus.site',
      endpoints: {
        health: '/api/health',
        contact: '/api/contact',
        bookings: '/api/bookings',
        team: '/api/team',
        services: '/api/services',
        cms: '/api/cms',
        stats: '/api/stats',
        newsletter: '/api/newsletter',
      },
    });
  });

  // API Routes (including persistent media upload & serving at /api/upload and /api/uploads)
  app.use('/api/health', healthRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/team', teamRoutes);
  app.use('/api/services', servicesRoutes);
  app.use('/api/cms', cmsRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/newsletter', newsletterRoutes);
  app.use('/api/upload', uploadRoutes);
  app.use('/api/uploads', uploadRoutes);
  app.use('/api/project-preview', projectPreviewRoutes);

  // Serve static Frontend build in non-test environments if present
  if (config.nodeEnv !== 'test') {
    const frontendDistPath = path.resolve(__dirname, '../../Frontend/dist');
    if (fs.existsSync(frontendDistPath)) {
      app.use(express.static(frontendDistPath, { index: false }));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          return next();
        }
        renderDynamicSeoHtml(frontendDistPath, req.path)
          .then(({ status, html }) => res.status(status).type('html').send(html))
          .catch(next);
      });
    }
  }

  // Fallback 404 & Error handlers
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
