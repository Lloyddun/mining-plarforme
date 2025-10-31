// Gestion du tableau de bord utilisateur
class UserDashboard {
    constructor() {
        this.currentUser = JSON.parse(localStorage.getItem('current_user'));
        this.machineSystem = new MachineSystem();
        this.referralSystem = new ReferralSystem();
    }

    // Mettre à jour les statistiques du dashboard
    updateDashboardStats() {
        if (!this.currentUser) return;

        const dailyEarnings = this.machineSystem.getDailyEarnings();
        const activeMachines = this.machineSystem.getActiveMachinesCount();
        const referralStats = this.referralSystem.getReferralStats();

        // Mettre à jour les éléments du DOM
        const balanceElement = document.getElementById('currentBalance');
        const earningsElement = document.getElementById('todayEarnings');
        const machinesElement = document.getElementById('activeMachines');

        if (balanceElement) {
            balanceElement.textContent = `${this.currentUser.balance.toLocaleString()} FCFA`;
        }

        if (earningsElement) {
            earningsElement.textContent = `${dailyEarnings.toLocaleString()} FCFA`;
        }

        if (machinesElement) {
            machinesElement.textContent = activeMachines;
        }

        // Mettre à jour le bouton de relance
        this.updateRelanceButton();
    }

    // Mettre à jour l'état du bouton de relance
    updateRelanceButton() {
        const relanceBtn = document.getElementById('relanceBtn');
        const messageDiv = document.getElementById('relanceMessage');
        
        if (!relanceBtn) return;

        const today = new Date().toDateString();
        const alreadyRelanced = this.currentUser.lastRelance === today;

        if (alreadyRelanced) {
            relanceBtn.disabled = true;
            relanceBtn.innerHTML = '✅ Déjà Relancé Aujourd\'hui';
            relanceBtn.className = 'btn btn-success';
            
            if (messageDiv) {
                const relanceTime = new Date(this.currentUser.lastRelance).toLocaleTimeString();
                messageDiv.innerHTML = `<div class="alert alert-success">Dernière relance: ${relanceTime}</div>`;
            }
        } else {
            relanceBtn.disabled = false;
            relanceBtn.innerHTML = '🔄 Relancer Toutes Mes Machines';
            relanceBtn.className = 'btn btn-primary';
            
            if (messageDiv) {
                messageDiv.innerHTML = '<div class="alert alert-warning">🔄 Relancez vos machines pour recevoir vos gains aujourd\'hui</div>';
            }
        }
    }

    // Charger les machines de l'utilisateur
    loadUserMachines() {
        if (!this.currentUser) return '';

        const machines = this.currentUser.machines;
        let html = '';

        if (machines.length === 0) {
            html = '<div class="alert alert-warning">Aucune machine achetée pour le moment</div>';
        } else {
            // Grouper les machines par type
            const machinesByType = {};
            
            machines.forEach(machine => {
                if (!machinesByType[machine.type]) {
                    machinesByType[machine.type] = [];
                }
                machinesByType[machine.type].push(machine);
            });

            // Générer l'HTML pour chaque groupe
            for (const [type, machineList] of Object.entries(machinesByType)) {
                const machineConfig = CONFIG.MACHINES.find(m => m.id === type) || 
                                    { name: 'Machine Bonus', dailyGain: 50 };
                
                const totalGains = machineList.reduce((sum, machine) => sum + machine.dailyGain, 0);
                const activeCount = machineList.filter(machine => 
                    this.machineSystem.isMachineActive(machine)
                ).length;

                html += `
                    <div class="machine-group" style="background: white; padding: 1.5rem; border-radius: 10px; margin: 1rem 0;">
                        <div class="machine-group-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                            <h4>${machineConfig.name} (×${machineList.length})</h4>
                            <span class="badge ${activeCount > 0 ? 'bg-success' : 'bg-warning'}">
                                ${activeCount}/${machineList.length} active(s)
                            </span>
                        </div>
                        <p><strong>Gains totaux:</strong> ${totalGains.toLocaleString()} FCFA/jour</p>
                        
                        <div class="machine-instances" style="margin-top: 1rem;">
                            ${machineList.map((machine, index) => this.renderMachineInstance(machine, index + 1)).join('')}
                        </div>
                    </div>
                `;
            }
        }

        // Ajouter la machine bonus si disponible
        if (this.currentUser.hasBonusMachine && !this.currentUser.bonusMachineActivated) {
            html += `
                <div class="bonus-machine" style="background: #fff3cd; padding: 1.5rem; border-radius: 10px; margin: 1rem 0; border: 2px dashed #ffc107;">
                    <h4>🎁 Machine Bonus Disponible !</h4>
                    <p>Gagnez 50 FCFA/jour pendant 3 jours gratuitement</p>
                    <button class="btn btn-success" id="activateBonusBtn">
                        Activer la Machine Bonus
                    </button>
                </div>
            `;
        }

        return html;
    }

    // Rendre une instance de machine
    renderMachineInstance(machine, index) {
        const isActive = this.machineSystem.isMachineActive(machine);
        const daysRemaining = this.machineSystem.getDaysRemaining(machine);
        const statusClass = isActive ? 'text-success' : 'text-danger';
        const statusText = isActive ? `Active (${daysRemaining}j restant)` : 'Expirée';

        return `
            <div class="machine-instance" style="padding: 1rem; border: 1px solid #ddd; border-radius: 5px; margin: 0.5rem 0;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong>Instance #${index}</strong>
                        <span class="badge ${statusClass}" style="margin-left: 0.5rem;">${statusText}</span>
                    </div>
                    <div>
                        <strong>${machine.dailyGain.toLocaleString()} FCFA/jour</strong>
                    </div>
                </div>
                <div style="font-size: 0.9rem; color: #666; margin-top: 0.5rem;">
                    Achetée le: ${new Date(machine.purchaseDate).toLocaleDateString()} | 
                    Expire le: ${new Date(machine.expirationDate).toLocaleDateString()}
                </div>
            </div>
        `;
    }

    // Charger les informations du compte
    loadAccountInfo() {
        if (!this.currentUser) return '';

        const referralStats = this.referralSystem.getReferralStats();
        const referralLink = this.referralSystem.generateReferralLink();

        return `
            <div class="account-info">
                <div class="stats-grid">
                    <div class="stat-card">
                        <h3>Solde Actuel</h3>
                        <div class="stat-value">${this.currentUser.balance.toLocaleString()} FCFA</div>
                    </div>
                    <div class="stat-card">
                        <h3>Machines Actives</h3>
                        <div class="stat-value">${this.machineSystem.getActiveMachinesCount()}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Filleuls Actifs</h3>
                        <div class="stat-value">${referralStats.activeReferrals}</div>
                    </div>
                    <div class="stat-card">
                        <h3>Gains Parrainage</h3>
                        <div class="stat-value">${referralStats.dailyEarnings} FCFA/jour</div>
                    </div>
                </div>

                <div class="referral-section" style="background: white; padding: 1.5rem; border-radius: 10px; margin: 2rem 0;">
                    <h3>💎 Système de Parrainage</h3>
                    <p>Gagnez <strong>15 FCFA/jour</strong> pour chaque filleul qui achète une machine</p>
                    
                    <div class="referral-link" style="margin: 1rem 0;">
                        <label>Votre lien de parrainage:</label>
                        <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                            <input type="text" value="${referralLink}" readonly 
                                   style="flex: 1; padding: 0.5rem; border: 1px solid #ddd; border-radius: 5px;">
                            <button class="btn btn-primary" id="copyReferralLink">
                                Copier
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// Initialisation du dashboard utilisateur
const userDashboard = new UserDashboard();

// Gestion des événements du dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Mettre à jour les statistiques du dashboard
    if (userDashboard.currentUser) {
        userDashboard.updateDashboardStats();
    }

    // Gestion de l'activation de la machine bonus
    document.addEventListener('click', function(e) {
        if (e.target.id === 'activateBonusBtn') {
            const result = machineSystem.activateBonusMachine();
            alert(result.message);
            if (result.success) {
                window.location.reload();
            }
        }
    });

    // Charger le contenu de la page "Mes Machines"
    const myMachinesContent = document.getElementById('myMachinesContent');
    if (myMachinesContent) {
        myMachinesContent.innerHTML = userDashboard.loadUserMachines();
    }

    // Charger le contenu de la page "Mon Compte"
    const accountContent = document.getElementById('accountContent');
    if (accountContent) {
        accountContent.innerHTML = userDashboard.loadAccountInfo();
    }
});