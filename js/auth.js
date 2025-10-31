// Gestion de l'authentification et sécurité
class AuthSystem {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('mining_users')) || [];
        this.currentUser = JSON.parse(localStorage.getItem('current_user'));
    }

    // Vérifier si l'utilisateur est connecté
    isAuthenticated() {
        return this.currentUser !== null;
    }

    // Connexion utilisateur
    login(email, password) {
        const user = this.users.find(u => u.email === email && u.password === password);
        if (user) {
            this.currentUser = user;
            localStorage.setItem('current_user', JSON.stringify(user));
            return { success: true, user };
        }
        return { success: false, message: 'Email ou mot de passe incorrect' };
    }

    // Inscription utilisateur
    register(name, email, password) {
        // Vérifier si l'email existe déjà
        if (this.users.find(u => u.email === email)) {
            return { success: false, message: 'Cet email est déjà utilisé' };
        }

        // Créer le nouvel utilisateur
        const newUser = {
            id: Date.now().toString(),
            name,
            email,
            password,
            balance: 0,
            machines: [],
            referralCode: this.generateReferralCode(),
            referredBy: null,
            registrationDate: new Date().toISOString(),
            lastRelance: null,
            hasBonusMachine: false,
            bonusMachineActivated: false
        };

        this.users.push(newUser);
        localStorage.setItem('mining_users', JSON.stringify(this.users));

        return { success: true, user: newUser };
    }

    // Générer un code de parrainage unique
    generateReferralCode() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    // Déconnexion
    logout() {
        this.currentUser = null;
        localStorage.removeItem('current_user');
        window.location.href = 'login.html';
    }

    // Vérifier l'accès admin
    isAdmin(email, password) {
        return email === CONFIG.ADMIN_CREDENTIALS.email && 
               password === CONFIG.ADMIN_CREDENTIALS.password;
    }
}

// Initialisation du système d'authentification
const authSystem = new AuthSystem();

// Vérification de sécurité sur toutes les pages
function checkPageAccess() {
    const currentPage = window.location.pathname.split('/').pop();
    
    // Pages accessibles sans connexion
    const publicPages = ['login.html', 'register.html', 'admin-login.html'];
    
    if (!publicPages.includes(currentPage) && !authSystem.isAuthenticated()) {
        window.location.href = 'login.html';
        return false;
    }
    
    return true;
}

// Exécuter la vérification au chargement
document.addEventListener('DOMContentLoaded', checkPageAccess);// Ajouter cette fonction pour la déconnexion
function setupLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            authSystem.logout();
        });
    }
}

// Appeler cette fonction dans DOMContentLoaded
document.addEventListener('DOMContentLoaded', function() {
    setupLogout();
    checkPageAccess();
});