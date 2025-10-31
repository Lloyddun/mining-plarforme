// Gestion des machines de minage
class MachineSystem {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('current_user'));
        this.users = JSON.parse(localStorage.getItem('mining_users')) || [];
    }

    // Acheter une machine
    buyMachine(machineType) {
        const machineConfig = CONFIG.MACHINES.find(m => m.id === machineType);
        if (!machineConfig) {
            return { success: false, message: 'Machine non trouvée' };
        }

        if (this.currentUser.balance < machineConfig.price) {
            return { success: false, message: 'Solde insuffisant' };
        }

        // Créer la nouvelle machine
        const newMachine = {
            id: `${machineType}_${Date.now()}`,
            type: machineType,
            name: machineConfig.name,
            price: machineConfig.price,
            dailyGain: machineConfig.dailyGain,
            hashrate: machineConfig.hashrate,
            purchaseDate: new Date().toISOString(),
            expirationDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 jours
            active: true,
            lastCollection: null
        };

        // Débiter le portefeuille
        this.currentUser.balance -= machineConfig.price;
        
        // Ajouter la machine
        this.currentUser.machines.push(newMachine);

        // Mettre à jour les données
        this.updateUserData();

        // Attribuer les gains de parrainage si applicable
        this.attributeReferralBonus();

        return { 
            success: true, 
            message: `Machine ${machineConfig.name} achetée avec succès!`,
            machine: newMachine
        };
    }

    // Relancer toutes les machines
    relanceAllMachines() {
        const today = new Date().toDateString();
        
        // Vérifier si déjà relancé aujourd'hui
        if (this.currentUser.lastRelance === today) {
            return { success: false, message: '❌ Vous avez déjà relancé aujourd\'hui !' };
        }

        let totalGains = 0;
        let activeMachines = 0;

        // Calculer les gains de toutes les machines actives
        this.currentUser.machines.forEach(machine => {
            if (machine.active && this.isMachineActive(machine)) {
                totalGains += machine.dailyGain;
                activeMachines++;
                machine.lastCollection = new Date().toISOString();
            }
        });

        // Ajouter les gains de parrainage
        const referralGains = this.calculateReferralGains();
        totalGains += referralGains;

        if (activeMachines === 0) {
            return { success: false, message: '❌ Aucune machine active à relancer' };
        }

        // Créditer les gains
        this.currentUser.balance += totalGains;
        this.currentUser.lastRelance = today;
        
        // Mettre à jour les données
        this.updateUserData();

        return { 
            success: true, 
            message: `✅ ${totalGains.toLocaleString()} FCFA crédités (${activeMachines} machines + parrainage)`,
            gains: totalGains,
            machines: activeMachines
        };
    }

    // Vérifier si une machine est encore active
    isMachineActive(machine) {
        const expiration = new Date(machine.expirationDate);
        const now = new Date();
        return now < expiration;
    }

    // Calculer les jours restants d'une machine
    getDaysRemaining(machine) {
        const expiration = new Date(machine.expirationDate);
        const now = new Date();
        const diffTime = expiration - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(0, diffDays);
    }

    // Calculer les gains de parrainage
    calculateReferralGains() {
        if (!this.currentUser.referrals) return 0;

        let referralGains = 0;
        this.currentUser.referrals.forEach(referral => {
            const referredUser = this.users.find(u => u.id === referral.userId);
            if (referredUser && referredUser.machines.length > 0) {
                referralGains += 15; // 15 FCFA par filleul avec machine
            }
        });

        return referralGains;
    }

    // Attribuer le bonus de parrainage
    attributeReferralBonus() {
        if (this.currentUser.referredBy) {
            const referrer = this.users.find(u => u.id === this.currentUser.referredBy);
            if (referrer) {
                // Ajouter la machine bonus au filleul
                if (!this.currentUser.hasBonusMachine) {
                    this.currentUser.hasBonusMachine = true;
                    this.currentUser.bonusMachine = {
                        id: `bonus_${Date.now()}`,
                        name: 'Machine Bonus Bienvenue',
                        dailyGain: 50,
                        duration: 3, // 3 jours
                        activated: false,
                        activationDate: null,
                        expirationDate: null
                    };
                }

                // Mettre à jour les données
                this.updateUserData();
            }
        }
    }

    // Activer la machine bonus
    activateBonusMachine() {
        if (!this.currentUser.hasBonusMachine || !this.currentUser.bonusMachine) {
            return { success: false, message: 'Aucune machine bonus disponible' };
        }

        if (this.currentUser.bonusMachine.activated) {
            return { success: false, message: 'Machine bonus déjà activée' };
        }

        this.currentUser.bonusMachine.activated = true;
        this.currentUser.bonusMachine.activationDate = new Date().toISOString();
        this.currentUser.bonusMachine.expirationDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

        // Ajouter la machine bonus à la liste des machines
        this.currentUser.machines.push({
            id: this.currentUser.bonusMachine.id,
            type: 'bonus',
            name: this.currentUser.bonusMachine.name,
            dailyGain: this.currentUser.bonusMachine.dailyGain,
            purchaseDate: new Date().toISOString(),
            expirationDate: this.currentUser.bonusMachine.expirationDate,
            active: true,
            lastCollection: null
        });

        this.updateUserData();

        return { success: true, message: '🎁 Machine bonus activée ! Gain de 50 FCFA/jour pendant 3 jours.' };
    }

    // Vérifier et nettoyer les machines expirées
    cleanupExpiredMachines() {
        const now = new Date();
        const activeMachines = this.currentUser.machines.filter(machine => {
            const expiration = new Date(machine.expirationDate);
            return now < expiration;
        });

        // Vérifier si des machines ont été supprimées
        const machinesRemoved = this.currentUser.machines.length - activeMachines.length;
        
        if (machinesRemoved > 0) {
            this.currentUser.machines = activeMachines;
            this.updateUserData();
        }

        return machinesRemoved;
    }

    // Mettre à jour les données utilisateur
    updateUserData() {
        // Mettre à jour la liste des utilisateurs
        const userIndex = this.users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex !== -1) {
            this.users[userIndex] = this.currentUser;
            localStorage.setItem('mining_users', JSON.stringify(this.users));
        }
        
        // Mettre à jour l'utilisateur courant
        localStorage.setItem('current_user', JSON.stringify(this.currentUser));
    }

    // Obtenir le total des gains quotidiens
    getDailyEarnings() {
        let total = 0;
        this.currentUser.machines.forEach(machine => {
            if (machine.active && this.isMachineActive(machine)) {
                total += machine.dailyGain;
            }
        });
        return total;
    }

    // Obtenir le nombre de machines actives
    getActiveMachinesCount() {
        return this.currentUser.machines.filter(machine => 
            machine.active && this.isMachineActive(machine)
        ).length;
    }
}

// Initialisation du système des machines
const machineSystem = new MachineSystem();

// Gestion des événements pour les pages machines
document.addEventListener('DOMContentLoaded', function() {
    // Gestion des achats de machines
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('buy-machine')) {
            const machineType = e.target.getAttribute('data-machine');
            const result = machineSystem.buyMachine(machineType);
            
            if (result.success) {
                alert(result.message);
                // Recharger la page pour mettre à jour l'affichage
                window.location.reload();
            } else {
                alert(result.message);
            }
        }
    });

    // Gestion de la relance globale
    const relanceBtn = document.getElementById('relanceBtn');
    if (relanceBtn) {
        relanceBtn.addEventListener('click', function() {
            const result = machineSystem.relanceAllMachines();
            const messageDiv = document.getElementById('relanceMessage');
            
            if (messageDiv) {
                messageDiv.innerHTML = `<div class="alert ${result.success ? 'alert-success' : 'alert-warning'}">${result.message}</div>`;
            }
            
            if (result.success) {
                // Mettre à jour l'affichage du solde
                setTimeout(() => window.location.reload(), 2000);
            }
        });
    }

    // Nettoyage des machines expirées au chargement
    if (machineSystem.currentUser) {
        const removed = machineSystem.cleanupExpiredMachines();
        if (removed > 0) {
            console.log(`${removed} machine(s) expirée(s) supprimée(s)`);
        }
    }
});