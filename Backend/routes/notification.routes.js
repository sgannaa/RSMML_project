const express = require('express');

console.log("Notification routes loaded");

const router = express.Router();

const { checkAndNotify } = require('../utils/contractNotifier');


const authMiddleware = require('../middleware/auth');
// TEST ROUTE

router.get('/test', (req, res) => {

    res.send('NOTIFICATION ROUTE WORKING');

});
// MANUALLY TRIGGER NOTIFICATIONS

router.post('/trigger', authMiddleware, async (req, res) => {

    try {

        await checkAndNotify();

        res.json({
            success: true,
            message: 'Notification check triggered successfully'
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: error.message
        });

    }

});
// PREVIEW EXPIRING CONTRACTS

router.get('/expiring', authMiddleware, async (req, res) => {

    try {

        const Contract = require('../models/Contract');

        // Read days from .env
        const notifyDays = (
            process.env.NOTIFY_DAYS_BEFORE || '30,15,7,1'
        )
            .split(',')
            .map(d => parseInt(d.trim()))
            .filter(d => !isNaN(d));

        const today = new Date();

        today.setHours(0, 0, 0, 0);

        const maxDays = Math.max(...notifyDays);

        const futureDate = new Date(today);

        futureDate.setDate(
            futureDate.getDate() + maxDays + 1
        );

        // Find contracts
        const contracts = await Contract.find({

            contract_status: 'Active',

            end_date: {
                $gte: today,
                $lt: futureDate
            }

        }).select(
            'contract_number contract_title vendor_name end_date'
        );

        // Add daysLeft
        const result = contracts.map(contract => {

            const daysLeft = Math.ceil(
                (
                    new Date(contract.end_date) - today
                ) / (1000 * 60 * 60 * 24)
            );

            return {
                ...contract.toObject(),
                daysLeft
            };

        });

        res.json({

            success: true,
            count: result.length,
            contracts: result

        });

    } catch (error) {

        res.status(500).json({

            success: false,
            message: error.message

        });

    }

});

module.exports = router;