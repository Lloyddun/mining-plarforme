// Fonctions globales et utilitaires
class MainSystem {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('current_user'));
        this.init();
    }

    init() {
        this.initializeEventListeners();
        this.checkBonusMachine();
        this.updateNavigation();
    }

    // Initialiser les écouteurs d'événements globaux
    initializeEventListeners() {
        // Gestion de la connexion
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Gestion de l'inscription
        const registerForm = document.getElementById('registerForm');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }

        // Gestion de la connexion admin
        const adminLoginForm = document.getElementById('adminLoginForm');
        if (adminLoginForm) {
            adminLoginForm.addEventListener('submit', (e) => this.handleAdminLogin(e));
        }

        // Vérifier les paramètres d'URL pour le parrainage
        this.checkReferralParameter();
    }

    // Gérer la connexion utilisateur
    handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        const result = authSystem.login(email, password);
        
        if (result.success) {
            window.location.href = 'dashboard.html';
        } else {
            this.showMessage(result.message, 'error');
        }
    }

    // Gérer l'inscription utilisateur
    handleRegister(e) {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        const result = authSystem.register(name, email, password);
        
        if (result.success) {
            // Traiter le parrainage si présent
            const urlParams = new URLSearchParams(window.location.search);
            const referralCode = urlParams.get('ref');
            if (referralCode) {
                referralSystem.processReferralSignup(result.user, referralCode);
            }

            // Connecter automatiquement l'utilisateur
            authSystem.currentUser = result.user;
            localStorage.setItem('current_user', JSON.stringify(result.user));
            
            this.showMessage('Compte créé avec succès! Redirection...', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
        } else {
            this.showMessage(result.message, 'error');
        }
    }

    // Gérer la connexion admin
    handleAdminLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;

        if (authSystem.isAdmin(email, password)) {
            localStorage.setItem('admin_logged_in', 'true');
            window.location.href = 'admin.html';
        } else {
            this.showMessage('Identifiants admin incorrects', 'error');
        }
    }

    // Vérifier les paramètres d'URL pour le parrainage
    checkReferralParameter() {
        if (window.location.pathname.includes('register.html')) {
            const urlParams = new URLSearchParams(window.location.search);
            const referralCode = urlParams.get('ref');
            
            if (referralCode) {
                const referralInfo = document.getElementById('referralInfo');
                if (referralInfo) {
                    referralInfo.innerHTML = `
                        <div class="alert alert-info">
                            🎁 Vous vous inscrivez avec un lien de parrainage ! 
                            Vous recevrez une machine bonus de 50 FCFA/jour pendant 3 jours.
                        </div>
                    `;
                }
            }
        }
    }

    // Vérifier et attribuer la machine bonus
    checkBonusMachine() {
        if (this.currentUser && this.currentUser.referredBy && !this.currentUser.hasBonusMachine) {
            this.currentUser.hasBonusMachine = true;
            this.currentUser.bonusMachine = {
                id: `bonus_${Date.now()}`,
                name: 'Machine Bonus Bienvenue',
                dailyGain: 50,
                duration: 3,
                activated: false,
                activationDate: null,
                expirationDate: null
            };
            
            // Mettre à jour les données
            const users = JSON.parse(localStorage.getItem('mining_users')) || [];
            const userIndex = users.findIndex(u => u.id === this.currentUser.id);
            if (userIndex !== -1) {
                users[userIndex] = this.currentUser;
                localStorage.setItem('mining_users', JSON.stringify(users));
                localStorage.setItem('current_user', JSON.stringify(this.currentUser));
            }
        }
    }

    // Mettre à jour la navigation
    updateNavigation() {
        // Ajouter le lien admin si c'est un admin
        if (localStorage.getItem('admin_logged_in') === 'true') {
            const navLinks = document.querySelector('.nav-links');
            if (navLinks && !document.querySelector('.admin-link')) {
                const adminLink = document.createElement('li');
                adminLink.innerHTML = '<a href="admin.html" class="admin-link">👑 Admin</a>';
                navLinks.appendChild(adminLink);
            }
        }
    }

    // Afficher un message
    showMessage(message, type = 'info') {
        const messageDiv = document.createElement('div');
        messageDiv.className = `alert alert-${type}`;
        messageDiv.textContent = message;
        
        // Ajouter au début du conteneur
        const container = document.querySelector('.container');
        if (container) {
            container.insertBefore(messageDiv, container.firstChild);
            
            // Supprimer après 5 secondes
            setTimeout(() => {
                if (messageDiv.parentNode) {
                    messageDiv.parentNode.removeChild(messageDiv);
                }
            }, 5000);
        }
    }

    // Formater une date
    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Formater un montant
    formatAmount(amount) {
        return amount.toLocaleString('fr-FR') + ' FCFA';
    }

    // Vérifier si un utilisateur peut relancer
    canUserRelance() {
        if (!this.currentUser) return false;
        
        const today = new Date().toDateString();
        return this.currentUser.lastRelance !== today;
    }

    // Obtenir le temps jusqu'à la prochaine relance
    getTimeUntilNextRelance() {
        if (!this.currentUser || !this.currentUser.lastRelance) return null;
        
        const lastRelance = new Date(this.currentUser.lastRelance);
        const nextRelance = new Date(lastRelance);
        nextRelance.setDate(nextRelance.getDate() + 1);
        nextRelance.setHours(0, 0, 0, 0);
        
        return nextRelance;
    }

    // Calculer le pourcentage de progression
    calculateProgress(startDate, endDate) {
        const start = new Date(startDate).getTime();
        const end = new Date(endDate).getTime();
        const now = new Date().getTime();
        
        const total = end - start;
        const current = now - start;
        
        return Math.min(100, Math.max(0, (current / total) * 100));
    }
}

// Fonctions utilitaires globales
function getQueryParam(name) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(name);
}

function setQueryParam(name, value) {
    const urlParams = new URLSearchParams(window.location.search);
    urlParams.set(name, value);
    window.history.replaceState({}, '', `${window.location.pathname}?${urlParams}`);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Initialisation globale
document.addEventListener('DOMContentLoaded', function() {
    // Initialiser le système principal
    window.mainSystem = new MainSystem();

    // Afficher les messages d'information importants
    if (window.location.pathname.includes('dashboard.html') || 
        window.location.pathname.includes('mes-machines.html')) {
        
        const user = JSON.parse(localStorage.getItem('current_user'));
        if (user && mainSystem.canUserRelance()) {
            mainSystem.showMessage('🔄 N\'oubliez pas de relancer vos machines aujourd\'hui pour recevoir vos gains!', 'warning');
        }
    }

    // Ajouter le style pour les badges
    const style = document.createElement('style');
    style.textContent = `
        .badge {
            padding: 0.25rem 0.5rem;
            border-radius: 0.25rem;
            font-size: 0.75rem;
            font-weight: bold;
        }
        .bg-success { background-color: var(--success-color); color: white; }
        .bg-warning { background-color: var(--warning-color); color: black; }
        .bg-danger { background-color: var(--danger-color); color: white; }
        .bg-primary { background-color: var(--primary-color); color: white; }
        .text-success { color: var(--success-color); }
        .text-warning { color: var(--warning-color); }
        .text-danger { color: var(--danger-color); }
        .text-center { text-align: center; }
        .btn-sm { padding: 0.25rem 0.5rem; font-size: 0.875rem; }
    `;
    document.head.appendChild(style);
});

// Export des classes pour utilisation globale
window.AuthSystem = AuthSystem;
window.MachineSystem = MachineSystem;
window.PaymentSystem = PaymentSystem;
window.ReferralSystem = ReferralSystem;
window.UserDashboard = UserDashboard;
window.AdminPanel = AdminPanel;
window.MainSystem = MainSystem;// Configuration étendue
const CONFIG = {
    MACHINES: [
        { id: 'starter_mini', name: 'Starter Mini', price: 10500, dailyGain: 500, hashrate: '20 TH/s' },
        { id: 'basic_miner', name: 'Basic Miner', price: 25000, dailyGain: 1200, hashrate: '50 TH/s' },
        { id: 'silver_miner', name: 'Silver Miner', price: 50000, dailyGain: 2500, hashrate: '100 TH/s' },
        { id: 'gold_miner', name: 'Gold Miner', price: 100000, dailyGain: 5500, hashrate: '200 TH/s' },
        { id: 'platinum_miner', name: 'Platinum Miner', price: 200000, dailyGain: 11000, hashrate: '400 TH/s' },
        { id: 'diamond_miner', name: 'Diamond Miner', price: 400000, dailyGain: 23000, hashrate: '800 TH/s' },
        { id: 'elite_miner', name: 'Elite Miner', price: 800000, dailyGain: 48000, hashrate: '1600 TH/s' },
        { id: 'royal_miner', name: 'Royal Miner', price: 1500000, dailyGain: 90000, hashrate: '3200 TH/s' }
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