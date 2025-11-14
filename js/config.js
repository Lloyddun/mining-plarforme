const CONFIG = {
    MACHINES: [
        { id: 'starter_mini', name: 'Starter Mini', price: 11900, dailyGain: 500, hashrate: '20 TH/s' },
        { id: 'basic_miner', name: 'Basic Miner', price: 26700, dailyGain: 1200, hashrate: '50 TH/s' },
        { id: 'silver_miner', name: 'Silver Miner', price: 52000, dailyGain: 2500, hashrate: '100 TH/s' },
        { id: 'gold_miner', name: 'Gold Miner', price: 110000, dailyGain: 5500, hashrate: '200 TH/s' },
        { id: 'platinum_miner', name: 'Platinum Miner', price: 210000, dailyGain: 11000, hashrate: '400 TH/s' },
        { id: 'diamond_miner', name: 'Diamond Miner', price: 410000, dailyGain: 23000, hashrate: '800 TH/s' },
        { id: 'elite_miner', name: 'Elite Miner', price: 810000, dailyGain: 48000, hashrate: '1600 TH/s' },
        { id: 'royal_miner', name: 'Royal Miner', price: 1700000, dailyGain: 90000, hashrate: '3200 TH/s' }
    ],

    OPERATEURS: {
        'orange': 'Orange Money',
        'mtn': 'MTN Mobile Money',
        'moov': 'Moov Money',
        'airtel': 'Airtel Money',
        'wave': 'Wave'
    },

    PAYS: {
        'ci': 'Côte d\'Ivoire',
        'sn': 'Sénégal',
        'cm': 'Cameroun',
        'ml': 'Mali',
        'bj': 'Bénin',
        'ga': 'Gabon',
        'cg': 'Congo'
    },

    ADMIN_CREDENTIALS: {
        email: 'mining123@gmail.com',
        password: '9876543210'
    },

    WITHDRAWAL_SETTINGS: {
        min: 3500,
        max: 1000000,
        fee: 0.12,
        hours: { start: 20, end: 23 },
        days: [1, 2, 3, 4, 5, 6]
    }
};
