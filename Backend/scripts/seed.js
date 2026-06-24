require('dotenv').config();

const mongoose = require('mongoose');
const fs = require('fs');
const csv = require('csv-parser');

const connectDB = require('../config/db');
const Contract = require('../models/Contract');

connectDB();

const results = [];
const seenNumbers = new Set();

const importData = async () => {

  try {

    fs.createReadStream('./data/rsmml_contract_management_dataset.csv')

      .pipe(csv())

      .on('data', (data) => {

        if (!data.contract_number) return;
        const num = data.contract_number.trim();
        if (seenNumbers.has(num)) return;
        seenNumbers.add(num);

        results.push({

          // ================= BASIC INFO =================

          contract_number: data.contract_number,

          contract_title: data.contract_title,

          contract_description:
            data.contract_description || '',

          vendor_name: data.vendor_name,

          department:
            data.sbu_unit || '',

          project_name:
            data.project_name || '',

          contract_type:
            data.contract_type || '',


          // ================= STATUS =================

          contract_status:
            data.contract_status || 'Active',

          priority_level:
            data.priority_level || 'Medium',

          risk_level:
            data.risk_level || 'Low',


          // ================= DATES =================

          contract_date:
            data.contract_date,

          dloa_no:
            data.dloa_number || '',

          dloa_date:
            data.dloa_date,

          award_date:
            data.award_date,

          start_date:
            data.start_date,

          end_date:
            data.end_date,

          expected_completion_date:
            data.expected_completion_date,

          actual_completion_date:
            data.actual_completion_date,


          // ================= FINANCIAL =================

          contract_value_inr:
            Number(data.contract_value_inr) || 0,

          paid_amount_inr:
            Number(data.paid_amount_inr) || 0,

          balance_amount_inr:
            Number(data.balance_amount_inr) || 0,

          retention_amount_inr:
            Number(data.retention_amount_inr) || 0,

          penalty_amount_inr:
            Number(data.penalty_amount_inr) || 0,

          gst_amount_inr:
            Number(data.gst_amount_inr) || 0,


          // ================= PROGRESS =================

          milestone_count:
            Number(data.milestone_count) || 0,

          completed_milestones:
            Number(data.completed_milestones) || 0,

          contract_progress_percent:
            Number(data.contract_progress_percent) || 0,

          quality_score:
            Number(data.quality_score) || 0,


          // ================= MANAGEMENT =================

          site_location:
            data.site_location || '',

          engineer_in_charge:
            data.engineer_in_charge || '',

          remarks:
            data.remarks || '',

          last_review_date:
            data.last_review_date,

          next_review_date:
            data.next_review_date,

          document_url:
            data.document_url || ''

        });

      })

      .on('end', async () => {

        try {

          await Contract.deleteMany();

          await Contract.insertMany(results);

          console.log('✅ CSV Data Imported Successfully');

          process.exit();

        } catch (error) {

          console.error('❌ Import Error:', error);

          process.exit(1);

        }

      });

  } catch (error) {

    console.error('❌ Server Error:', error);

    process.exit(1);

  }

};

importData();