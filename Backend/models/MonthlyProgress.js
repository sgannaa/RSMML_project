const mongoose = require('mongoose');

const monthlyProgressSchema = new mongoose.Schema(
  {
    contract_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contract',
      required: true
    },

    month: {
      type: Number,
      required: true
    },

    year: {
      type: Number,
      required: true
    },

    planned_progress_percent: {
      type: Number,
      default: 0
    },

    actual_progress_percent: {
      type: Number,
      default: 0
    },

    delay_days: {
      type: Number,
      default: 0
    },

    financial_progress_inr: {
      type: Number,
      default: 0
    },

    physical_progress_percent: {
      type: Number,
      default: 0
    },

    issues_reported: {
      type: String
    },

    corrective_action: {
      type: String
    },

    updated_by: {
      type: String
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  'MonthlyProgress',
  monthlyProgressSchema
);