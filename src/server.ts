import express, { type ErrorRequestHandler } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import getMenu from './api/menu/get.js';
import getDishes from './api/dishes/get.js';
import postDish from './api/dishes/POST.js';
import patchDish from './api/dishes/[id]/PATCH.js';
import deleteDish from './api/dishes/[id]/DELETE.js';
import getWishlist from './api/wishlist/get.js';
import postWish from './api/wishlist/POST.js';
import patchWish from './api/wishlist/[id]/PATCH.js';
import deleteWish from './api/wishlist/[id]/DELETE.js';
import claimWish from './api/wishlist/[id]/claim/POST.js';
import unclaimWish from './api/wishlist/[id]/unclaim/POST.js';
import postReaction from './api/reactions/POST.js';
import getEvent from './api/event/get.js';
import putEvent from './api/event/PUT.js';
import getAdmin from './api/event/admin/get.js';

const app = express();
app.use(express.json({ limit: '50kb' }));

app.get('/api/menu', getMenu);
app.get('/api/dishes', getDishes);
app.post('/api/dishes', postDish);
app.patch('/api/dishes/:id', patchDish);
app.delete('/api/dishes/:id', deleteDish);
app.get('/api/wishlist', getWishlist);
app.post('/api/wishlist', postWish);
app.patch('/api/wishlist/:id', patchWish);
app.delete('/api/wishlist/:id', deleteWish);
app.post('/api/wishlist/:id/claim', claimWish);
app.post('/api/wishlist/:id/unclaim', unclaimWish);
app.post('/api/reactions', postReaction);
app.get('/api/event', getEvent);
app.put('/api/event', putEvent);
app.get('/api/event/admin', getAdmin);

const handleError: ErrorRequestHandler = (_err, _req, res, next) => {
  if (res.headersSent) return next(_err);
  res.status(500).json({ error: 'Internal server error' });
};
app.use(handleError);

// The homepage. Served by Express everywhere, so "/" works even when Vercel's CDN
// passes the request to this function. process.cwd() lets Vercel bundle the file.
const indexHtml = path.join(process.cwd(), 'public', 'index.html');
app.get(['/', '/index.html'], (_req, res) => res.sendFile(indexHtml));

// On Vercel, public/assets/* is served by the CDN and this app is the API function.
// Elsewhere (Railway, your Mac) Express serves public/ itself and listens on PORT.
if (!process.env.VERCEL) {
  const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');
  app.use(express.static(publicDir));
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => console.log(`Christmas dinner running on http://localhost:${port}`));
}

export default app;