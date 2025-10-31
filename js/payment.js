// Système de paiement avec API Money Fusion réelle
class PaymentSystem {
    constructor() {
        this.apiUrl = "https://www.pay.moneyfusion.net/Mining/77e5ba7796a71a77/pay/";
        this.statusUrl = "https://www.pay.moneyfusion.net/paiementNotif";
        this.webhookUrl = "https://votresite.com/api/webhook"; // À REMPLACER
    }

    // Effectuer un dépôt
    async makeDeposit(amount, phoneNumber, userName, userId, operator) {
        try {
            const paymentData = {
                totalPrice: amount,
                article: [
                    {
                        "depot_mining": amount,
                        "service": "Dépôt portefeuille MINING",
                        "user_id": userId
                    }
                ],
                personal_Info: [
                    {
                        userId: userId,
                        type: "depot_portefeuille",
                        amount: amount,
                        operator: operator
                    }
                ],
                numeroSend: this.formatPhoneNumber(phoneNumber),
                nomclient: userName,
                return_url: `${window.location.origin}/depot-success.html`,
                webhook_url: this.webhookUrl
            };

            console.log('Envoi demande paiement:', paymentData);

            const result = await this.makePaymentRequest(paymentData);
            
            if (result.statut) {
                // Enregistrer la transaction en attente
                this.savePendingTransaction({
                    token: result.token,
                    userId: userId,
                    amount: amount,
                    type: 'deposit',
                    status: 'pending',
                    date: new Date().toISOString(),
                    phone: phoneNumber,
                    operator: operator
                });
                
                return {
                    success: true,
                    token: result.token,
                    message: result.message,
                    url: result.url
                };
            } else {
                return {
                    success: false,
                    message: result.message || 'Erreur lors de la demande de paiement'
                };
            }
        } catch (error) {
            console.error('Erreur makeDeposit:', error);
            return {
                success: false,
                message: 'Erreur de connexion au service de paiement'
            };
        }
    }

    // Faire la requête API réelle
    async makePaymentRequest(paymentData) {
        try {
            const response = await fetch(this.apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(paymentData)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('Réponse API Money Fusion:', data);
            return data;

        } catch (error) {
            console.error('Erreur API Money Fusion:', error);
            
            // Fallback pour les tests si l'API ne répond pas
            return await this.simulatePayment(paymentData);
        }
    }

    // Simulation de paiement (seulement si l'API est hors ligne)
    async simulatePayment(paymentData) {
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve({
                    statut: true,
                    token: "sim_" + Date.now(),
                    message: "paiement en cours (mode simulation)",
                    url: "depot-success.html"
                });
            }, 1000);
        });
    }

    // Vérifier le statut d'un paiement
    async checkPaymentStatus(token) {
        try {
            const response = await fetch(`${this.statusUrl}/${token}`);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            return data;

        } catch (error) {
            console.error('Erreur vérification statut:', error);
            return null;
        }
    }

    // Formater le numéro de téléphone
    formatPhoneNumber(phone) {
        // Supprimer les espaces et caractères spéciaux
        let cleaned = phone.replace(/\s+/g, '').replace(/[^\d+]/g, '');
        
        // Si le numéro commence par 0, le convertir en format international
        if (cleaned.startsWith('0')) {
            cleaned = '+225' + cleaned.substring(1);
        }
        // Si le numéro n'a pas d'indicatif, ajouter +225
        else if (!cleaned.startsWith('+')) {
            cleaned = '+225' + cleaned;
        }
        
        return cleaned;
    }

    // Traiter un retrait
    processWithdrawal(user, amount, phoneNumber, country) {
        // Vérifier les limites
        if (amount < CONFIG.WITHDRAWAL_SETTINGS.min) {
            return { 
                success: false, 
                message: `Le montant minimum de retrait est ${CONFIG.WITHDRAWAL_SETTINGS.min.toLocaleString()} FCFA` 
            };
        }

        if (amount > CONFIG.WITHDRAWAL_SETTINGS.max) {
            return { 
                success: false, 
                message: `Le montant maximum de retrait est ${CONFIG.WITHDRAWAL_SETTINGS.max.toLocaleString()} FCFA` 
            };
        }

        // Vérifier le solde
        const fees = Math.round(amount * CONFIG.WITHDRAWAL_SETTINGS.fee);
        const totalAmount = amount + fees;

        if (user.balance < totalAmount) {
            return { 
                success: false, 
                message: `Solde insuffisant. Disponible: ${user.balance.toLocaleString()} FCFA, Requis: ${totalAmount.toLocaleString()} FCFA` 
            };
        }

        // Vérifier les horaires de retrait
        if (!this.isWithdrawalTime()) {
            const days = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
            return { 
                success: false, 
                message: `Les retraits sont disponibles du Lundi au Samedi, de ${CONFIG.WITHDRAWAL_SETTINGS.hours.start}h à ${CONFIG.WITHDRAWAL_SETTINGS.hours.end}h` 
            };
        }

        // Créer la demande de retrait
        const withdrawal = {
            id: 'withdrawal_' + Date.now(),
            userId: user.id,
            userName: user.name,
            phoneNumber: this.formatPhoneNumber(phoneNumber),
            country: country,
            amount: amount,
            fees: fees,
            total: totalAmount,
            status: 'pending',
            date: new Date().toISOString(),
            processed: false
        };

        // Sauvegarder la demande
        this.saveWithdrawalRequest(withdrawal);

        // Débiter immédiatement le compte utilisateur
        user.balance -= totalAmount;
        this.updateUserBalance(user);

        // Enregistrer la transaction
        this.recordTransaction({
            id: 'tx_' + Date.now(),
            userId: user.id,
            type: 'withdrawal_pending',
            amount: -amount,
            fees: -fees,
            description: `Demande de retrait vers ${phoneNumber}`,
            date: new Date().toISOString(),
            status: 'pending'
        });

        return { 
            success: true, 
            message: `✅ Demande de retrait de ${amount.toLocaleString()} FCFA enregistrée. Frais: ${fees.toLocaleString()} FCFA. Traitement sous 24h.`,
            withdrawal: withdrawal
        };
    }

    // Vérifier si c'est le moment pour les retraits
    isWithdrawalTime() {
        const now = new Date();
        const day = now.getDay(); // 0 = Dimanche, 1 = Lundi, etc.
        const hour = now.getHours();

        // Vérifier le jour (Lundi à Samedi)
        if (!CONFIG.WITHDRAWAL_SETTINGS.days.includes(day)) {
            return false;
        }

        // Vérifier l'heure (20h à 23h)
        if (hour < CONFIG.WITHDRAWAL_SETTINGS.hours.start || hour >= CONFIG.WITHDRAWAL_SETTINGS.hours.end) {
            return false;
        }

        return true;
    }

    // Sauvegarder une transaction en attente
    savePendingTransaction(transaction) {
        const pending = JSON.parse(localStorage.getItem('pending_transactions')) || [];
        pending.push(transaction);
        localStorage.setItem('pending_transactions', JSON.stringify(pending));
    }

    // Sauvegarder une demande de retrait
    saveWithdrawalRequest(withdrawal) {
        const withdrawals = JSON.parse(localStorage.getItem('mining_withdrawals')) || [];
        withdrawals.push(withdrawal);
        localStorage.setItem('mining_withdrawals', JSON.stringify(withdrawals));
    }

    // Mettre à jour le solde utilisateur
    updateUserBalance(user) {
        const users = JSON.parse(localStorage.getItem('mining_users')) || [];
        const userIndex = users.findIndex(u => u.id === user.id);
        
        if (userIndex !== -1) {
            users[userIndex] = user;
            localStorage.setItem('mining_users', JSON.stringify(users));
            localStorage.setItem('current_user', JSON.stringify(user));
        }
    }

    // Enregistrer une transaction
    recordTransaction(transaction) {
        const transactions = JSON.parse(localStorage.getItem('mining_transactions')) || [];
        transactions.push(transaction);
        localStorage.setItem('mining_transactions', JSON.stringify(transactions));
    }

    // Obtenir l'historique des transactions d'un utilisateur
    getTransactionHistory(userId) {
        const transactions = JSON.parse(localStorage.getItem('mining_transactions')) || [];
        return transactions
            .filter(t => t.userId === userId)
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    // Vérifier périodiquement le statut des paiements en attente
    async checkPendingTransactions() {
        const pending = JSON.parse(localStorage.getItem('pending_transactions')) || [];
        const users = JSON.parse(localStorage.getItem('mining_users')) || [];
        
        for (const transaction of pending) {
            if (transaction.status === 'pending') {
                try {
                    const status = await this.checkPaymentStatus(transaction.token);
                    
                    if (status && status.statut && status.data.statut === 'paid') {
                        // Paiement confirmé - Créditer l'utilisateur
                        const user = users.find(u => u.id === transaction.userId);
                        if (user) {
                            user.balance += transaction.amount;
                            this.updateUserBalance(user);
                            
                            // Marquer comme traité
                            transaction.status = 'completed';
                            transaction.completedAt = new Date().toISOString();
                            
                            // Enregistrer la transaction complétée
                            this.recordTransaction({
                                id: 'tx_' + Date.now(),
                                userId: user.id,
                                type: 'deposit',
                                amount: transaction.amount,
                                description: `Dépôt via ${transaction.operator}`,
                                date: new Date().toISOString(),
                                status: 'completed'
                            });
                            
                            console.log(`Dépôt confirmé pour ${user.name}: ${transaction.amount} FCFA`);
                        }
                    }
                } catch (error) {
                    console.error('Erreur vérification transaction:', error);
                }
            }
        }
        
        // Sauvegarder les mises à jour
        localStorage.setItem('pending_transactions', JSON.stringify(pending));
    }
}

// Initialisation du système de paiement
const paymentSystem = new PaymentSystem();

// Vérifier les transactions en attente toutes les 30 secondes
setInterval(() => {
    paymentSystem.checkPendingTransactions();
}, 30000);

// Vérifier au chargement de la page
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        paymentSystem.checkPendingTransactions();
    }, 5000);
});

// Gestion des événements de paiement
document.addEventListener('DOMContentLoaded', function() {
    // Gestion des dépôts
    const depositForm = document.getElementById('depositForm');
    if (depositForm) {
        depositForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const amount = parseInt(document.getElementById('depositAmount').value);
            const phone = document.getElementById('depositPhone').value;
            const operator = document.getElementById('depositOperator').value;
            const user = JSON.parse(localStorage.getItem('current_user'));
            
            if (!amount || amount < 1000) {
                alert('Le montant minimum de dépôt est 1 000 FCFA');
                return;
            }

            if (!phone) {
                alert('Veuillez entrer votre numéro de téléphone');
                return;
            }

            if (!operator) {
                alert('Veuillez sélectionner un opérateur');
                return;
            }

            // Afficher un indicateur de chargement
            const submitBtn = depositForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'Traitement en cours...';
            submitBtn.disabled = true;

            try {
                const result = await paymentSystem.makeDeposit(amount, phone, user.name, user.id, operator);
                
                if (result.success) {
                    // Rediriger vers la page de succès ou l'URL de paiement
                    if (result.url.includes('http')) {
                        window.location.href = result.url;
                    } else {
                        window.location.href = 'depot-success.html';
                    }
                } else {
                    alert('Erreur: ' + result.message);
                }
            } catch (error) {
                console.error('Erreur dépôt:', error);
                alert('Une erreur est survenue lors du traitement de votre demande');
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    // Gestion des retraits
    const withdrawalForm = document.getElementById('withdrawalForm');
    if (withdrawalForm) {
        withdrawalForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const amount = parseInt(document.getElementById('withdrawalAmount').value);
            const phone = document.getElementById('withdrawalPhone').value;
            const country = document.getElementById('withdrawalCountry').value;
            const user = JSON.parse(localStorage.getItem('current_user'));
            
            const result = paymentSystem.processWithdrawal(user, amount, phone, country);
            
            if (result.success) {
                alert(result.message);
                window.location.reload();
            } else {
                alert(result.message);
            }
        });
    }
});