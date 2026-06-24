const Notification = require('../models/Notification');
const cron = require('node-cron');
const Contract = require('../models/Contract');
const Vendor = require('../models/Vendor');
const { sendContractExpiryEmail } = require('./emailService');

/**
 * Check contracts expiring in X days and send emails
 */
const checkAndNotify = async () => {
    try {
        console.log(`\n🔔 [${new Date().toLocaleString('en-IN')}] Running contract expiry check...`);

        // Parse notification days from env e.g. "30,15,7,1"
        const notifyDays = (process.env.NOTIFY_DAYS_BEFORE || '30,15,7,1')
            .split(',')
            .map(d => parseInt(d.trim()))
            .filter(d => !isNaN(d));

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let totalNotified = 0;

        for (const days of notifyDays) {
            // Calculate the target expiry date
            const targetDate = new Date(today);
            targetDate.setDate(targetDate.getDate() + days);

            const nextDay = new Date(targetDate);
            nextDay.setDate(nextDay.getDate() + 1);

            // Find Active contracts expiring exactly on targetDate
            const expiringContracts = await Contract.find({
                contract_status: 'Active',
                end_date: {
                    $gte: targetDate,
                    $lt: nextDay,
                },
            });

            if (expiringContracts.length === 0) continue;

            console.log(`  📋 Found ${expiringContracts.length} contract(s) expiring in ${days} day(s)`);

            for (const contract of expiringContracts) {
                // Look up vendor email by vendor_name
                const vendor = await Vendor.findOne({
                    vendor_name: { $regex: new RegExp(`^${contract.vendor_name}$`, 'i') }
                });

                if (!vendor || !vendor.email) {
                    console.warn(`  ⚠ No email found for vendor: ${contract.vendor_name} (Contract: ${contract.contract_number})`);
                    continue;
                }

                try {
                    await sendContractExpiryEmail({
                        toEmail: vendor.email,
                        vendorName: vendor.contact_person || vendor.vendor_name,
                        contractNumber: contract.contract_number,
                        contractTitle: contract.contract_title,
                        endDate: contract.end_date,
                        daysLeft: days,
                    });

                    console.log(`  ✅ Email sent → ${vendor.email} | Contract: ${contract.contract_number} | Days left: ${days}`);

                    await Notification.create({

                        title: 'Contract Expiry Alert',

                        message: `Contract ${contract.contract_number} for ${vendor.vendor_name} expires in ${days} day(s)`,

                        vendor_name: vendor.vendor_name,

                        contract_number: contract.contract_number

                    });
                    totalNotified++;
                } catch (emailError) {
                    console.error(`  ❌ Failed to send email for ${contract.contract_number}:`, emailError.message);
                }
            }
        }

        console.log(`🏁 Notification check complete. Total emails sent: ${totalNotified}\n`);
    } catch (error) {
        console.error('❌ Contract notification check error:', error.message);
    }
};

/**
 * Start the cron scheduler
 * Runs every day at 8:00 AM server time
 */
const startNotificationScheduler = () => {
    console.log('⏰ Contract expiry notification scheduler started (runs daily at 8:00 AM)');

    // Cron: "0 8 * * *" = At 08:00 every day
    cron.schedule('0 8 * * *', checkAndNotify, {
        timezone: 'Asia/Kolkata'  // IST timezone for Rajasthan
    });
};

module.exports = { startNotificationScheduler, checkAndNotify };