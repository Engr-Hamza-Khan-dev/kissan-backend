const mongoose = require('mongoose');
require('dotenv').config();

module.exports.connectTestDB = async () => {
  const baseUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/khaity';
  // Use a separate test database so production/dev data is untouched
  const testUri = baseUri.includes('?')
    ? baseUri.replace(/\/([^/?]+)\?/, '/$1_test?')
    : `${baseUri}_test`;
  await mongoose.connect(testUri);
};

module.exports.closeTestDB = async () => {
  await module.exports.clearTestDB();
  await mongoose.connection.close();
};

module.exports.clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
};
