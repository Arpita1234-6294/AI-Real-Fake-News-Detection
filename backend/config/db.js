const mongoose = require('mongoose');

/**
 * Connect to MongoDB instance with robust error handling and lifecycle listeners
 */
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error('MONGO_URI environment variable is not defined in the configuration.');
    }

    const conn = await mongoose.connect(mongoURI, {
      autoIndex: true, // Build indexes automatically in development; consider disabling in high-throughput production
      serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of hanging indefinitely
    });

    console.log(`[Database] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);

    // Mongoose connection event hooks for runtime monitoring
    mongoose.connection.on('error', (err) => {
      console.error(`[Database Error] Runtime connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[Database Warning] MongoDB disconnected. Attempting reconnection...');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('[Database] MongoDB reconnected successfully.');
    });

  } catch (error) {
    console.error(`[Database Fatal Error] Failed to connect to MongoDB: ${error.message}`);
    // Terminate process with failure status code
    process.exit(1);
  }
};

module.exports = connectDB;
