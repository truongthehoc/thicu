import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rootEnvPath = path.resolve(__dirname, '../../../.env');
const backendEnvPath = path.resolve(__dirname, '../../.env');

// Priority: process.env (aaPanel/OS) > root /.env > backend/.env
dotenv.config({ path: rootEnvPath });
dotenv.config({ path: backendEnvPath });
