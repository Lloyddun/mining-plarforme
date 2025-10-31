// Système de parrainage
class ReferralSystem {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('current_user'));
        this.users = JSON.parse(localStorage.getItem('mining_users')) || [];
    }

    // Générer un lien de parrainage
    generateReferralLink() {
        if (!this.currentUser.referralCode) {
            this.currentUser.referralCode = this.generateReferralCode();
            this.updateUserData();
        }
        
        return `${window.location.origin}/register.html?ref=${this.currentUser.referralCode}`;
    }

    // Générer un code de parrainage unique
    generateReferralCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    // Traiter l'inscription avec parrainage
    processReferralSignup(user, referralCode) {
        if (!referralCode) return;

        const referrer = this.users.find(u => u.referralCode === referralCode);
        if (referrer && referrer.id !== user.id) {
            // Enregistrer le parrain
            user.referredBy = referrer.id;

            // Ajouter le filleul au parrain
            if (!referrer.referrals) {
                referrer.referrals = [];
            }

            referrer.referrals.push({
                userId: user.id,
                userName: user.name,
                signupDate: new Date().toISOString(),
                hasActiveMachines: false
            });

            // Mettre à jour le parrain
            const referrerIndex = this.users.findIndex(u => u.id === referrer.id);
            if (referrerIndex !== -1) {
                this.users[referrerIndex] = referrer;
                localStorage.setItem('mining_users', JSON.stringify(this.users));
            }

            console.log(`Utilisateur ${user.name} parrainé par ${referrer.name}`);
        }
    }

    // Obtenir les statistiques de parrainage
    getReferralStats() {
        if (!this.currentUser.referrals) {
            return {
                totalReferrals: 0,
                activeReferrals: 0,
                dailyEarnings: 0,
                totalEarnings: 0
            };
        }

        const totalReferrals = this.currentUser.referrals.length;
        const activeReferrals = this.currentUser.referrals.filter(ref => {
            const referredUser = this.users.find(u => u.id === ref.userId);
            return referredUser && referredUser.machines.length > 0;
        }).length;

        const dailyEarnings = activeReferrals * 15; // 15 FCFA par filleul actif
        const totalEarnings = (this.currentUser.referralEarnings || 0);

        return {
            totalReferrals,
            activeReferrals,
            dailyEarnings,
            totalEarnings
        };
    }

    // Obtenir la liste des filleuls
    getReferralsList() {
        if (!this.currentUser.referrals) return [];

        return this.currentUser.referrals.map(ref => {
            const referredUser = this.users.find(u => u.id === ref.userId);
            return {
                name: ref.userName,
                signupDate: ref.signupDate,
                hasMachines: referredUser ? referredUser.machines.length > 0 : false,
                machinesCount: referredUser ? referredUser.machines.length : 0,
                lastActivity: referredUser ? referredUser.lastRelance : null
            };
        });
    }

    // Calculer les gains de parrainage (appelé lors de la relance)
    calculateReferralEarnings() {
        const stats = this.getReferralStats();
        return stats.dailyEarnings;
    }

    // Mettre à jour le statut des filleuls
    updateReferralsStatus() {
        if (!this.currentUser.referrals) return;

        this.currentUser.referrals.forEach(ref => {
            const referredUser = this.users.find(u => u.id === ref.userId);
            ref.hasActiveMachines = referredUser ? referredUser.machines.length > 0 : false;
        });

        this.updateUserData();
    }

    // Mettre à jour les données utilisateur
    updateUserData() {
        const userIndex = this.users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex !== -1) {
            this.users[userIndex] = this.currentUser;
            localStorage.setItem('mining_users', JSON.stringify(this.users));
            localStorage.setItem('current_user', JSON.stringify(this.currentUser));
        }
    }

    // Copier le lien de parrainage
    copyReferralLink() {
        const link = this.generateReferralLink();
        navigator.clipboard.writeText(link).then(() => {
            alert('Lien de parrainage copié !');
        }).catch(err => {
            console.error('Erreur lors de la copie:', err);
            // Fallback pour les navigateurs qui ne supportent pas clipboard API
            const tempInput = document.createElement('input');
            tempInput.value = link;
            document.body.appendChild(tempInput);
            tempInput.select();
            document.execCommand('copy');
            document.body.removeChild(tempInput);
            alert('Lien de parrainage copié !');
        });
    }
}

// Initialisation du système de parrainage
const referralSystem = new ReferralSystem();

// Gestion des événements de parrainage
document.addEventListener('DOMContentLoaded', function() {
    // Gestion de la copie du lien de parrainage
    const copyLinkBtn = document.getElementById('copyReferralLink');
    if (copyLinkBtn) {
        copyLinkBtn.addEventListener('click', function() {
            referralSystem.copyReferralLink();
        });
    }

    // Afficher les statistiques de parrainage
    const referralStats = document.getElementById('referralStats');
    if (referralStats && referralSystem.currentUser) {
        const stats = referralSystem.getReferralStats();
        
        referralStats.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <h3>Filleuls Totaux</h3>
                    <div class="stat-value">${stats.totalReferrals}</div>
                </div>
                <div class="stat-card">
                    <h3>Filleuls Actifs</h3>
                    <div class="stat-value">${stats.activeReferrals}</div>
                </div>
                <div class="stat-card">
                    <h3>Gains Quotidiens</h3>
                    <div class="stat-value">${stats.dailyEarnings} FCFA</div>
                </div>
                <div class="stat-card">
                    <h3>Gains Totaux</h3>
                    <div class="stat-value">${stats.totalEarnings} FCFA</div>
                </div>
            </div>
        `;
    }

    // Afficher la liste des filleuls
    const referralsList = document.getElementById('referralsList');
    if (referralsList && referralSystem.currentUser) {
        const referrals = referralSystem.getReferralsList();
        
        if (referrals.length === 0) {
            referralsList.innerHTML = '<p class="alert alert-warning">Aucun filleul pour le moment</p>';
        } else {
            let html = '<h3>Liste de vos filleuls</h3><div class="referrals-grid">';
            
            referrals.forEach(ref => {
                html += `
                    <div class="referral-card" style="background: white; padding: 1rem; border-radius: 8px; margin: 0.5rem 0;">
                        <strong>${ref.name}</strong>
                        <p>Inscrit le: ${new Date(ref.signupDate).toLocaleDateString()}</p>
                        <p>Machines: ${ref.machinesCount}</p>
                        <p>Statut: <span class="${ref.hasMachines ? 'text-success' : 'text-warning'}">
                            ${ref.hasMachines ? 'Actif' : 'Inactif'}
                        </span></p>
                    </div>
                `;
            });
            
            html += '</div>';
            referralsList.innerHTML = html;
        }
    }
});