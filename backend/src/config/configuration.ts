import * as Joi from 'joi';

/**
 * Strongly-typed view of the environment configuration.
 *
 * Every value the application needs at runtime is read from the environment so
 * that no secret (JWT signing key, database credentials) ever lives in source
 * control. `validationSchema` below fails fast at boot if something required is
 * missing or malformed — a misconfigured server should refuse to start rather
 * than run with an insecure fallback.
 */
export interface AppConfig {
  port: number;
  mongodbUri: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
}

export const configuration = (): AppConfig => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  mongodbUri: process.env.MONGODB_URI as string,
  jwtSecret: process.env.JWT_SECRET as string,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  corsOrigin: process.env.CORS_ORIGIN ?? '*',
});

export const validationSchema = Joi.object({
  PORT: Joi.number().default(3000),
  MONGODB_URI: Joi.string()
    .uri({ scheme: ['mongodb', 'mongodb+srv'] })
    .required(),
  // A short secret is trivially brute-forced, so we refuse anything under 16 chars.
  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default('7d'),
  CORS_ORIGIN: Joi.string().default('*'),
});
