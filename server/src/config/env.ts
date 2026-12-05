import dotenv from 'dotenv';
import type { SignOptions } from 'jsonwebtoken';

dotenv.config();

const DEFAULT_JWT_EXPIRES_IN: SignOptions['expiresIn'] = '7d';

/**
 * Retrieves the JWT signing secret from the environment.
 * @description Reads and validates the `JWT_SECRET` environment variable without falling back to a hardcoded secret.
 * @returns {string} Non-empty JWT signing secret.
 * @throws {Error} Throws when `JWT_SECRET` is missing or blank.
 */
export function getJwtSecret(): string {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    throw new Error(
      'Missing required environment variable: JWT_SECRET. Configure JWT_SECRET in server/.env before starting or authenticating.'
    );
  }
  return jwtSecret;
}

/**
 * Retrieves the JWT token lifetime from the environment.
 * @description Reads `JWT_EXPIRES_IN` and defaults to `'7d'` when unset or blank.
 * @returns {SignOptions['expiresIn']} JWT expiration duration accepted by `jsonwebtoken`.
 * @throws {never} Does not throw.
 */
export function getJwtExpiresIn(): SignOptions['expiresIn'] {
  const configuredJwtExpiresIn = process.env.JWT_EXPIRES_IN?.trim();
  if (!configuredJwtExpiresIn) {
    return DEFAULT_JWT_EXPIRES_IN;
  }
  return configuredJwtExpiresIn as SignOptions['expiresIn'];
}

/**
 * Retrieves the MongoDB connection URI from the environment.
 * @description Reads and validates the `MONGODB_URI` environment variable without any hardcoded fallback credentials.
 * @returns {string} Non-empty MongoDB connection string.
 * @throws {Error} Throws when `MONGODB_URI` is missing or blank.
 */
export function getMongoDbUri(): string {
  const mongoDbUri = process.env.MONGODB_URI?.trim();
  if (!mongoDbUri) {
    throw new Error(
      'Missing required environment variable: MONGODB_URI. Configure MONGODB_URI in server/.env before connecting to MongoDB.'
    );
  }
  return mongoDbUri;
}

/**
 * Validates mandatory server environment variables on application startup.
 * @description Ensures required database and authentication variables are present before the HTTP server starts.
 * @returns {void} Returns when all required environment variables are configured.
 * @throws {Error} Throws with a clear list of missing required environment variables.
 */
export function validateServerEnvironment(): void {
  const requiredEnvironmentVariables: Array<{ variableName: string; variableValue: string | undefined }> = [
    { variableName: 'MONGODB_URI', variableValue: process.env.MONGODB_URI },
    { variableName: 'JWT_SECRET', variableValue: process.env.JWT_SECRET },
  ];

  const missingVariableNames = requiredEnvironmentVariables
    .filter(environmentVariable => !environmentVariable.variableValue?.trim())
    .map(environmentVariable => environmentVariable.variableName);

  if (missingVariableNames.length > 0) {
    throw new Error(
      `Missing required server environment variables: ${missingVariableNames.join(', ')}. Copy server/.env.example to server/.env and populate required values.`
    );
  }
}
