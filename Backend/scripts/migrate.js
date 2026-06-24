require('dotenv').config();

const mongoose = require('mongoose');

const connectDB = require('../config/db');

const Contract = require('../models/Contract');
const Vendor = require('../models/Vendor');
const User = require('../models/User');
const MonthlyProgress = require('../models/MonthlyProgress');

connectDB();

const migrate = async () => {
  try {

    console.log('Starting migration...');

    // Example cleanup
    await Contract.syncIndexes();
    await Vendor.syncIndexes();
    await User.syncIndexes();
    await MonthlyProgress.syncIndexes();

    console.log('✅ Migration completed successfully');

    process.exit();

  } catch (error) {

    console.error(error);

    process.exit(1);

  }
};

migrate();