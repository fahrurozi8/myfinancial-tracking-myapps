import express from 'express';
import { dbQuery } from '../db/database.js';

const router = express.Router();

// Helper to get current month date range (YYYY-MM-01 to YYYY-MM-31)
const getCurrentMonthRange = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return {
        start: `${year}-${month}-01`,
        end: `${year}-${month}-31`, // Simple 31-day cap works fine in string queries or >= start AND <= end
        prefix: `${year}-${month}-`
    };
};

// ==========================================
// 1. DASHBOARD SUMMARY ENDPOINT
// ==========================================
router.get('/dashboard', async (req, res) => {
    try {
        const { start, end } = getCurrentMonthRange();

        // Total Saldo (Semua Wallet)
        const totalWallet = await dbQuery.get('SELECT SUM(balance) as total FROM wallets WHERE user_id = 1');
        const totalBalance = totalWallet.total || 0;

        // Total Pemasukan Bulan Ini
        const incomeQuery = await dbQuery.get(
            `SELECT SUM(amount) as total FROM transactions 
             WHERE type = 'income' AND date >= ? AND date <= ?`,
            [start, end]
        );
        const monthlyIncome = incomeQuery.total || 0;

        // Total Pengeluaran Bulan Ini
        const expenseQuery = await dbQuery.get(
            `SELECT SUM(amount) as total FROM transactions 
             WHERE type = 'expense' AND date >= ? AND date <= ?`,
            [start, end]
        );
        const monthlyExpense = expenseQuery.total || 0;

        // Alokasi Pengeluaran per Kategori Utama (Parent Category)
        const allocationRows = await dbQuery.all(
            `SELECT 
                COALESCE(parent.id, cat.id) as id,
                COALESCE(parent.name, cat.name) as name,
                COALESCE(parent.color, cat.color) as color,
                SUM(t.amount) as total
             FROM transactions t
             JOIN categories cat ON t.category_id = cat.id
             LEFT JOIN categories parent ON cat.parent_id = parent.id
             WHERE t.type = 'expense' AND t.date >= ? AND t.date <= ?
             GROUP BY COALESCE(parent.id, cat.id)`,
            [start, end]
        );

        // Budget Alerts & Progress
        // Ambil semua budget, gabungkan dengan total pengeluaran kategori (dan sub-kategori) bulan ini
        const budgetsRows = await dbQuery.all(
            `SELECT 
                b.id as budget_id,
                b.limit_amount,
                c.id as category_id,
                c.name as category_name,
                c.color as category_color,
                -- Hitung total pengeluaran untuk kategori ini ATAU sub-kategorinya
                COALESCE((
                    SELECT SUM(t.amount) 
                    FROM transactions t
                    JOIN categories tc ON t.category_id = tc.id
                    WHERE t.type = 'expense' 
                      AND (tc.id = c.id OR tc.parent_id = c.id)
                      AND t.date >= ? AND t.date <= ?
                ), 0) as current_spend
             FROM budgets b
             JOIN categories c ON b.category_id = c.id`,
            [start, end]
        );

        res.json({
            totalBalance,
            monthlyIncome,
            monthlyExpense,
            allocation: allocationRows,
            budgets: budgetsRows
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// 2. WALLET ENDPOINTS
// ==========================================
router.get('/wallets', async (req, res) => {
    try {
        const wallets = await dbQuery.all('SELECT * FROM wallets WHERE user_id = 1');
        res.json(wallets);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/wallets', async (req, res) => {
    const { name, balance, color } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    try {
        const result = await dbQuery.run(
            'INSERT INTO wallets (user_id, name, balance, color) VALUES (1, ?, ?, ?)',
            [name, balance || 0.00, color || '#4F46E5']
        );
        const newWallet = await dbQuery.get('SELECT * FROM wallets WHERE id = ?', [result.id]);
        res.status(201).json(newWallet);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.put('/wallets/:id', async (req, res) => {
    const { id } = req.params;
    const { name, balance, color } = req.body;
    try {
        await dbQuery.run(
            'UPDATE wallets SET name = COALESCE(?, name), balance = COALESCE(?, balance), color = COALESCE(?, color) WHERE id = ?',
            [name, balance, color, id]
        );
        const updated = await dbQuery.get('SELECT * FROM wallets WHERE id = ?', [id]);
        res.json(updated);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.delete('/wallets/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await dbQuery.run('DELETE FROM wallets WHERE id = ?', [id]);
        res.json({ message: 'Wallet deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// 3. CATEGORY ENDPOINTS
// ==========================================
router.get('/categories', async (req, res) => {
    try {
        const rows = await dbQuery.all(`
            SELECT c.*, p.name as parent_name 
            FROM categories c
            LEFT JOIN categories p ON c.parent_id = p.id
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/categories', async (req, res) => {
    const { name, parent_id, type, color, icon } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'Name and Type are required' });
    try {
        const result = await dbQuery.run(
            'INSERT INTO categories (name, parent_id, type, color, icon) VALUES (?, ?, ?, ?, ?)',
            [name, parent_id || null, type, color || '#9CA3AF', icon || 'Layers']
        );
        const newCat = await dbQuery.get('SELECT * FROM categories WHERE id = ?', [result.id]);
        res.status(201).json(newCat);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// 4. TRANSACTION ENDPOINTS
// ==========================================
router.get('/transactions', async (req, res) => {
    try {
        const transactions = await dbQuery.all(`
            SELECT t.*, w.name as wallet_name, c.name as category_name, c.color as category_color, c.icon as category_icon,
                   pc.name as parent_category_name
            FROM transactions t
            JOIN wallets w ON t.wallet_id = w.id
            JOIN categories c ON t.category_id = c.id
            LEFT JOIN categories pc ON c.parent_id = pc.id
            ORDER BY t.date DESC, t.id DESC
            LIMIT 100
        `);
        res.json(transactions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/transactions', async (req, res) => {
    const { wallet_id, category_id, amount, type, date, notes } = req.body;
    
    if (!wallet_id || !category_id || !amount || !type || !date) {
        return res.status(400).json({ error: 'Missing required transaction fields' });
    }

    try {
        // 1. Ambil wallet saat ini
        const wallet = await dbQuery.get('SELECT balance FROM wallets WHERE id = ?', [wallet_id]);
        if (!wallet) return res.status(404).json({ error: 'Wallet not found' });

        // 2. Hitung saldo baru
        let newBalance = wallet.balance;
        if (type === 'income') {
            newBalance += parseFloat(amount);
        } else if (type === 'expense') {
            newBalance -= parseFloat(amount);
        }

        // 3. Masukkan transaksi & update balance wallet dalam urutan sekuensial
        await dbQuery.run('BEGIN TRANSACTION');

        const result = await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [wallet_id, category_id, amount, type, date, notes || '']
        );

        await dbQuery.run(
            'UPDATE wallets SET balance = ? WHERE id = ?',
            [newBalance, wallet_id]
        );

        await dbQuery.run('COMMIT');

        const newTx = await dbQuery.get(`
            SELECT t.*, w.name as wallet_name, c.name as category_name, c.color as category_color, c.icon as category_icon
            FROM transactions t
            JOIN wallets w ON t.wallet_id = w.id
            JOIN categories c ON t.category_id = c.id
            WHERE t.id = ?
        `, [result.id]);

        res.status(201).json(newTx);
    } catch (err) {
        await dbQuery.run('ROLLBACK').catch(() => {});
        res.status(500).json({ error: err.message });
    }
});

router.delete('/transactions/:id', async (req, res) => {
    const { id } = req.params;
    try {
        const tx = await dbQuery.get('SELECT * FROM transactions WHERE id = ?', [id]);
        if (!tx) return res.status(404).json({ error: 'Transaction not found' });

        const wallet = await dbQuery.get('SELECT balance FROM wallets WHERE id = ?', [tx.wallet_id]);
        if (!wallet) return res.status(404).json({ error: 'Wallet not found' });

        // Kembalikan saldo wallet
        let newBalance = wallet.balance;
        if (tx.type === 'income') {
            newBalance -= tx.amount; // Kurangi pemasukan yang dihapus
        } else if (tx.type === 'expense') {
            newBalance += tx.amount; // Kembalikan pengeluaran yang dihapus
        }

        await dbQuery.run('BEGIN TRANSACTION');

        await dbQuery.run('DELETE FROM transactions WHERE id = ?', [id]);
        await dbQuery.run('UPDATE wallets SET balance = ? WHERE id = ?', [newBalance, tx.wallet_id]);

        await dbQuery.run('COMMIT');

        res.json({ message: 'Transaction deleted and wallet balance reverted successfully' });
    } catch (err) {
        await dbQuery.run('ROLLBACK').catch(() => {});
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// 5. BUDGET ENDPOINTS
// ==========================================
router.get('/budgets', async (req, res) => {
    try {
        const budgets = await dbQuery.all(`
            SELECT b.*, c.name as category_name, c.color as category_color 
            FROM budgets b
            JOIN categories c ON b.category_id = c.id
        `);
        res.json(budgets);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/budgets', async (req, res) => {
    const { category_id, limit_amount } = req.body;
    if (!category_id || limit_amount === undefined) {
        return res.status(400).json({ error: 'Category ID and Limit Amount are required' });
    }
    try {
        // Cek jika sudah ada budget untuk kategori tersebut
        const existing = await dbQuery.get('SELECT id FROM budgets WHERE category_id = ?', [category_id]);
        if (existing) {
            // Update
            await dbQuery.run(
                'UPDATE budgets SET limit_amount = ? WHERE category_id = ?',
                [limit_amount, category_id]
            );
        } else {
            // Insert
            await dbQuery.run(
                'INSERT INTO budgets (category_id, limit_amount) VALUES (?, ?)',
                [category_id, limit_amount]
            );
        }
        
        const budget = await dbQuery.get(`
            SELECT b.*, c.name as category_name, c.color as category_color 
            FROM budgets b
            JOIN categories c ON b.category_id = c.id
            WHERE b.category_id = ?
        `, [category_id]);
        
        res.status(200).json(budget);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

export default router;
