import 'dotenv/config';
import { createApp } from './app.js';

const port = Number.parseInt(process.env.PORT ?? '3001', 10);
const app = createApp();

app.listen(port, '127.0.0.1', () => {
  console.log(`MediSense AI API server running at http://127.0.0.1:${port}`);
});
