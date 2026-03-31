const mongoose = require('mongoose');

const connectDB = async (retries = 5) => {
  while (retries) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('✅ MongoDB connected successfully');
      return;
    } catch (err) {
      retries -= 1;
      console.error(`MongoDB connection failed. Retries left: ${retries}`, err.message);
      if (!retries) throw err;
      await new Promise((res) => setTimeout(res, 3000));
    }
  }
};

module.exports = connectDB;
