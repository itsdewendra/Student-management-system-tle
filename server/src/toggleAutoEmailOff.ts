import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Student from './models/student.model';

dotenv.config();

/**
 * Disables automatic inactivity emails for all students currently opted in.
 * @description Connects using `process.env.MONGODB_URI` and sets `autoEmailEnabled` to `false` across matching student records.
 * @returns {Promise<void>} Resolves after disconnecting from MongoDB.
 */
async function toggleAutoEmailOff(): Promise<void> {
  const mongoDbUri = process.env.MONGODB_URI?.trim();
  if (!mongoDbUri) {
    console.error('Error: MONGODB_URI environment variable is required.');
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(mongoDbUri);
    console.log('Connected to MongoDB');

    const updateResult = await Student.updateMany(
      { autoEmailEnabled: true },
      { $set: { autoEmailEnabled: false } }
    );

    console.log(`Updated ${updateResult.modifiedCount} students`);
  } catch (error) {
    console.error('Error toggling autoEmailEnabled:', error);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log('Disconnected from MongoDB');
    }
  }
}

toggleAutoEmailOff();
