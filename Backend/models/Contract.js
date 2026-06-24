const mongoose = require('mongoose');

const contractSchema = new mongoose.Schema(

  {

    // ================= BASIC INFO =================

    contract_number: {
      type: String,
      unique: true,
      required: true
    },

    contract_title: {
      type: String,
      required: true
    },

    contract_description: {
      type: String
    },

    vendor_name: {
      type: String,
      required: true
    },

    tender_participants: [{
      name: { type: String },
      bid: { type: String },
      rate: { type: String }
    }],

    department: {
      type: String
    },

    project_name: {
      type: String
    },

    contract_type: {
      type: String
    },


    // ================= STATUS =================

    contract_status: {
      type: String,
      enum: [
        'Active',
        'Pending',
        'Completed',
        'Closed',
        'Cancelled',
        'Under Monitoring'
      ],
      default: 'Pending'
    },

    priority_level: {
      type: String,
      enum: [
        'Low',
        'Medium',
        'High',
        'Critical'
      ],
      default: 'Medium'
    },

    risk_level: {
      type: String,
      enum: [
        'Low',
        'Moderate',
        'Medium',
        'High'
      ],
      default: 'Low'
    },


    // ================= DATES =================

    contract_date: {
      type: Date
    },
    dloa_no: {
      type: String
    },

    dloa_date: {
      type: Date
    },

    award_date: {
      type: Date
    },

    start_date: {
      type: Date
    },

    end_date: {
      type: Date
    },
    period_of_contract: {
      type: String
    },
    quantity_off_work: {
      type: Number
    },
    slab1: {
      type: String
    },
    slab2: {
      type: String
    },
    slab3: {
      type: String
    },
    slab4: {
      type: String
    },
    slab5: {
      type: String
    },

    expected_completion_date: {
      type: Date
    },

    actual_completion_date: {
      type: Date
    },


    // ================= FINANCIAL =================

    contract_value_inr: {
      type: Number,
      default: 0
    },

    paid_amount_inr: {
      type: Number,
      default: 0
    },

    balance_amount_inr: {
      type: Number,
      default: 0
    },

    retention_amount_inr: {
      type: Number,
      default: 0
    },

    penalty_amount_inr: {
      type: Number,
      default: 0
    },

    gst_amount_inr: {
      type: Number,
      default: 0
    },


    // ================= PROGRESS =================

    milestone_count: {
      type: Number,
      default: 0
    },

    completed_milestones: {
      type: Number,
      default: 0
    },

    contract_progress_percent: {
      type: Number,
      default: 0
    },

    quality_score: {
      type: Number,
      default: 0
    },


    // ================= MANAGEMENT =================

    site_location: {
      type: String
    },

    engineer_in_charge: {
      type: String
    },

    remarks: {
      type: String
    },

    last_review_date: {
      type: Date
    },

    next_review_date: {
      type: Date
    },

    document_url: {
      type: String
    },
    contract_document_url: {
      type: String
    },
    contract_document_name: {
      type: String
    },
    corrigendum_document_url: {
      type: String
    },
    corrigendum_document_name: {
      type: String
    },
    dloa_document_url: {
      type: String
    },
    dloa_document_name: {
      type: String
    },
    other_document_url: {
      type: String
    },
    other_document_name: {
      type: String
    }

  },

  {
    timestamps: true
  }

);

module.exports = mongoose.model(
  'Contract',
  contractSchema
);