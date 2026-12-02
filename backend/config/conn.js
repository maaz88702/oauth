const mongoose = require('mongoose');

const connectDB = async () => {
  const mongoURI = process.env.MONGODB_URI || process.env.DB_CONN;

  if (!mongoURI) {
    throw new Error('MONGODB_URI is not defined. Add it to your .env file.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(mongoURI, { serverSelectionTimeoutMS: 5000 });
  await mongoose.connection.db.collection('payments').indexes()
    .then((indexes) => {
      if (indexes.some((index) => index.name === 'transaction_id_1')) {
        return mongoose.connection.db.collection('payments').dropIndex('transaction_id_1');
      }
    })
    .then(() => {
      if (mongoose.connection.readyState === 1) {
        console.log('Legacy payment indexes checked successfully.');
      }
    })
    .catch((error) => {
      console.error('Unable to clean legacy payment indexes:', error.message);
    });
  console.log('DB connected successfully...');
};

module.exports = connectDB;
