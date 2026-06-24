const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema(
  {
    vendor_name: {
      type: String,
      required: true
    },

    vendor_code: {
      type: String,
      unique: true
    },

    contact_person: {
      type: String
    },

    email: {
      type: String,
      required: true
    },

    phone: {
      type: String
    },

    address: {
      type: String
    },

    gst_number: {
      type: String
    },

    pan_number: {
      type: String
    },

    vendor_category: {
      type: String
    },

    performance_rating: {
      type: Number,
      default: 0
    },

    total_contracts: {
      type: Number,
      default: 0
    },

    total_business_value: {
      type: Number,
      default: 0
    },

    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Blacklisted'],
      default: 'Active'
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Vendor', vendorSchema);