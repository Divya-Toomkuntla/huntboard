import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config.js';

try {
  await mongoose.connect(config.mongoUri);
  console.log('Connected to MongoDB');
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}

app.listen(config.port, () => console.log(`HuntBoard API running on port ${config.port}`));
