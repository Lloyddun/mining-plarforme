// Panel d'administration
class AdminPanel {
    constructor() {
        this.users = JSON.parse(localStorage.getItem('mining_users')) || [];
        this.withdrawals = JSON.parse(localStorage.getItem('mining_withdrawals')) || [];
        this.transactions = JSON.parse(localStorage.getItem('mining_transactions')) || [];
    }

    // Obtenir les statistiques globales
    getGlobalStats() {
        const totalUsers = this.users.length;
        const activeUsers = this.users.filter(user => 
            user.lastRelance && 
            new Date(user.lastRelance).toDateString() === new Date().toDateString()
        ).length;

        const totalDeposits = this.transactions
            .filter(t => t.type === 'deposit' && t.status === 'completed')
            .reduce((sum, t) => sum + t.amount, 0);

        const totalWithdrawals = this.withdrawals
            .filter(w => w.status === 'completed')
            .reduce((sum, w) => sum + w.amount, 0);

        const totalUserEarnings = this.users.reduce((sum, user) => sum + (user.totalEarnings || 0), 0);
        const companyEarnings = totalDeposits - totalUserEarnings - totalWithdrawals;

        return {
            totalUsers,
            activeUsers,
            totalDeposits,
            totalWithdrawals,
            totalUserEarnings,
            companyEarnings,
            userPercentage: 70,
            companyPercentage: 30
        };
    }

    // Obtenir la liste des utilisateurs
    getUsersList() {
        return this.users.map(user => ({
            id: user.id,
            name: user.name,
            email: user.email,
            balance: user.balance,
            machinesCount: user.machines.length,
            registrationDate: user.registrationDate,
            lastActivity: user.lastRelance,
            status: user.lastRelance ? 'Actif' : 'Inactif'
        }));
    }

    // Obtenir les demandes de retrait en attente
    getPendingWithdrawals() {
        return this.withdrawals.filter(w => w.status === 'pending');
    }

    // Traiter une demande de retrait
    processWithdrawal(withdrawalId, action) {
        const withdrawal = this.withdrawals.find(w => w.id === withdrawalId);
        if (!withdrawal) return { success: false, message: 'Demande non trouvée' };

        if (action === 'approve') {
            withdrawal.status = 'completed';
            withdrawal.processedDate = new Date().toISOString();
            
            // Enregistrer la transaction
            this.recordTransaction({
                id: 'tx_' + Date.now(),
                userId: withdrawal.userId,
                type: 'withdrawal',
                amount: -withdrawal.amount,
                fees: withdrawal.fees,
                date: new Date().toISOString(),
                status: 'completed'
            });

            return { success: true, message: 'Retrait approuvé avec succès' };
            
        } else if (action === 'reject') {
            // Rembourser l'utilisateur
            const user = this.users.find(u => u.id === withdrawal.userId);
            if (user) {
                user.balance += withdrawal.total;
                this.updateUser(user);
            }

            withdrawal.status = 'rejected';
            withdrawal.processedDate = new Date().toISOString();

            return { success: true, message: 'Retrait rejeté et montant remboursé' };
        }

        return { success: false, message: 'Action non valide' };
    }

    // Supprimer un utilisateur
    deleteUser(userId) {
        const userIndex = this.users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
            return { success: false, message: 'Utilisateur non trouvé' };
        }

        this.users.splice(userIndex, 1);
        localStorage.setItem('mining_users', JSON.stringify(this.users));

        return { success: true, message: 'Utilisateur supprimé avec succès' };
    }

    // Obtenir l'historique des dépôts
    getDepositHistory() {
        return this.transactions
            .filter(t => t.type === 'deposit')
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // Enregistrer une transaction
    recordTransaction(transaction) {
        this.transactions.push(transaction);
        localStorage.setItem('mining_transactions', JSON.stringify(this.transactions));
    }

    // Mettre à jour un utilisateur
    updateUser(user) {
        const userIndex = this.users.findIndex(u => u.id === user.id);
        if (userIndex !== -1) {
            this.users[userIndex] = user;
            localStorage.setItem('mining_users', JSON.stringify(this.users));
        }
    }

    // Obtenir les données pour les graphiques
    getChartData() {
        const stats = this.getGlobalStats();
        
        return {
            earningsDistribution: {
                labels: ['Utilisateurs (70%)', 'Entreprise (30%)'],
                data: [stats.totalUserEarnings, stats.companyEarnings],
                colors: ['#4CAF50', '#2196F3']
            },
            userActivity: {
                labels: ['Utilisateurs Totaux', 'Utilisateurs Actifs'],
                data: [stats.totalUsers, stats.activeUsers],
                colors: ['#FF9800', '#4CAF50']
            }
        };
    }
}

// Initialisation du panel admin
const adminPanel = new AdminPanel();

// Gestion des événements du panel admin
document.addEventListener('DOMContentLoaded', function() {
    // Vérifier l'accès admin
    const isAdmin = localStorage.getItem('admin_logged_in') === 'true';
    if (!isAdmin && window.location.pathname.includes('admin.html')) {
        window.location.href = 'admin-login.html';
        return;
    }

    // Charger les statistiques admin
    if (window.location.pathname.includes('admin.html')) {
        loadAdminDashboard();
    }
});

function loadAdminDashboard() {
    const stats = adminPanel.getGlobalStats();
    const chartData = adminPanel.getChartData();

    // Afficher les statistiques
    document.getElementById('adminStats').innerHTML = `
        <div class="admin-stats">
            <div class="admin-card">
                <h4>Utilisateurs Totaux</h4>
                <div class="stat-value">${stats.totalUsers}</div>
            </div>
            <div class="admin-card">
                <h4>Utilisateurs Actifs</h4>
                <div class="stat-value">${stats.activeUsers}</div>
            </div>
            <div class="admin-card">
                <h4>Dépôts Totaux</h4>
                <div class="stat-value">${stats.totalDeposits.toLocaleString()} FCFA</div>
            </div>
            <div class="admin-card">
                <h4>Retraits Totaux</h4>
                <div class="stat-value">${stats.totalWithdrawals.toLocaleString()} FCFA</div>
            </div>
            <div class="admin-card">
                <h4>Gains Utilisateurs</h4>
                <div class="stat-value">${stats.totalUserEarnings.toLocaleString()} FCFA</div>
            </div>
            <div class="admin-card">
                <h4>Bénéfice Entreprise</h4>
                <div class="stat-value">${stats.companyEarnings.toLocaleString()} FCFA</div>
            </div>
        </div>
    `;

    // Afficher la répartition des gains
    document.getElementById('earningsChart').innerHTML = `
        <div style="background: white; padding: 1rem; border-radius: 8px;">
            <h4>Répartition des Gains</h4>
            <div style="display: flex; align-items: center; gap: 2rem;">
                <div style="width: 200px; height: 200px; border-radius: 50%; 
                            background: conic-gradient(#4CAF50 0% 70%, #2196F3 70% 100%);">
                </div>
                <div>
                    <div style="display: flex; align-items: center; margin: 0.5rem 0;">
                        <div style="width: 20px; height: 20px; background: #4CAF50; margin-right: 0.5rem;"></div>
                        <span>Utilisateurs (70%): ${stats.totalUserEarnings.toLocaleString()} FCFA</span>
                    </div>
                    <div style="display: flex; align-items: center; margin: 0.5rem 0;">
                        <div style="width: 20px; height: 20px; background: #2196F3; margin-right: 0.5rem;"></div>
                        <span>Entreprise (30%): ${stats.companyEarnings.toLocaleString()} FCFA</span>
                    </div>
                </div>
            </div>
        </div>
    `;

    // Charger la liste des utilisateurs
    loadUsersList();
    
    // Charger les retraits en attente
    loadPendingWithdrawals();
    
    // Charger l'historique des dépôts
    loadDepositHistory();
}

function loadUsersList() {
    const users = adminPanel.getUsersList();
    let html = '';

    if (users.length === 0) {
        html = '<tr><td colspan="7" class="text-center">Aucun utilisateur</td></tr>';
    } else {
        users.forEach(user => {
            html += `
                <tr>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.balance.toLocaleString()} FCFA</td>
                    <td>${user.machinesCount}</td>
                    <td>${new Date(user.registrationDate).toLocaleDateString()}</td>
                    <td><span class="badge ${user.status === 'Actif' ? 'bg-success' : 'bg-warning'}">${user.status}</span></td>
                    <td>
                        <button class="btn btn-danger btn-sm" onclick="deleteUser('${user.id}')">
                            Supprimer
                        </button>
                    </td>
                </tr>
            `;
        });
    }

    document.getElementById('usersTable').innerHTML = html;
}

function loadPendingWithdrawals() {
    const withdrawals = adminPanel.getPendingWithdrawals();
    let html = '';

    if (withdrawals.length === 0) {
        html = '<tr><td colspan="6" class="text-center">Aucun retrait en attente</td></tr>';
    } else {
        withdrawals.forEach(withdrawal => {
            html += `
                <tr>
                    <td>${withdrawal.userName}</td>
                    <td>${withdrawal.phoneNumber}</td>
                    <td>${withdrawal.country}</td>
                    <td>${withdrawal.amount.toLocaleString()} FCFA</td>
                    <td>${new Date(withdrawal.date).toLocaleDateString()}</td>
                    <td>
                        <button class="btn btn-success btn-sm" onclick="processWithdrawal('${withdrawal.id}', 'approve')">
                            Approuver
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="processWithdrawal('${withdrawal.id}', 'reject')">
                            Rejeter
                        </button>
                    </td>
                </tr>
            `;
        });
    }

    document.getElementById('withdrawalsTable').innerHTML = html;
}

function loadDepositHistory() {
    const deposits = adminPanel.getDepositHistory();
    let html = '';

    if (deposits.length === 0) {
        html = '<tr><td colspan="4" class="text-center">Aucun dépôt</td></tr>';
    } else {
        deposits.forEach(deposit => {
            const user = adminPanel.users.find(u => u.id === deposit.userId);
            html += `
                <tr>
                    <td>${user ? user.name : 'Utilisateur inconnu'}</td>
                    <td>${deposit.amount.toLocaleString()} FCFA</td>
                    <td>${new Date(deposit.date).toLocaleDateString()}</td>
                    <td><span class="badge bg-success">${deposit.status}</span></td>
                </tr>
            `;
        });
    }

    document.getElementById('depositsTable').innerHTML = html;
}

// Fonctions globales pour le panel admin
function deleteUser(userId) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
        const result = adminPanel.deleteUser(userId);
        alert(result.message);
        if (result.success) {
            loadUsersList();
            loadAdminDashboard();
        }
    }
}
// Dans admin-panel.js, améliorer la vérification
function checkAdminAccess() {
    const isAdmin = localStorage.getItem('admin_logged_in') === 'true';
    if (!isAdmin && window.location.pathname.includes('admin.html')) {
        // Rediriger discrètement
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

function processWithdrawal(withdrawalId, action) {
    const actionText = action === 'approve' ? 'approuver' : 'rejeter';
    if (confirm(`Êtes-vous sûr de vouloir ${actionText} ce retrait ?`)) {
        const result = adminPanel.processWithdrawal(withdrawalId, action);
        alert(result.message);
        if (result.success) {
            loadPendingWithdrawals();
            loadAdminDashboard();
        }
    }
}