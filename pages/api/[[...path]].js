import app from '../../server/index.js';
import { validateProductionEnvironment } from '../../server/services/runtimeEnv.js';

let productionEnvironmentValidated = false;

export const config = { api: { bodyParser: false } };
export const maxDuration = 60;

export default function apiHandler(req, res) {
  if (process.env.NODE_ENV === 'production' && !productionEnvironmentValidated) {
    validateProductionEnvironment();
    productionEnvironmentValidated = true;
  }
  // Next adds the catch-all route segments to query; Express validators expect only URL query params.
  if (req.query && Object.prototype.hasOwnProperty.call(req.query, 'path')) {
    delete req.query.path;
  }
  return app(req, res);
}
