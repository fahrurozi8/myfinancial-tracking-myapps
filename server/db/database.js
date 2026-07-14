import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'database.sqlite');
const schemaPath = path.resolve(__dirname, 'schema.sql');

// Pastikan directory db ada
if (!fs.existsSync(__dirname)) {
    fs.mkdirSync(__dirname, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initializeDatabase();
    }
});

// Promisify database operations
export const dbQuery = {
    run(sql, params = []) {
        return new Promise((resolve, reject) => {
            db.run(sql, params, function (err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, changes: this.changes });
            });
        });
    },
    get(sql, params = []) {
        return new Promise((resolve, reject) => {
            db.get(sql, params, (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    },
    all(sql, params = []) {
        return new Promise((resolve, reject) => {
            db.all(sql, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }
};

async function initializeDatabase() {
    try {
        // 1. Baca dan jalankan schema.sql
        const schema = fs.readFileSync(schemaPath, 'utf8');
        
        // SQLite run() tidak mendukung multi-statement SQL secara native. Kita pisah per statement.
        const statements = schema
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        for (const sql of statements) {
            await dbQuery.run(sql);
        }
        console.log('Database schema initialized.');

        // 2. Cek apakah database sudah ada datanya (seeding jika kosong)
        const userExists = await dbQuery.get('SELECT id FROM users LIMIT 1');
        if (!userExists) {
            console.log('Database empty. Seeding default data...');
            await seedData();
        }
    } catch (err) {
        console.error('Database initialization failed:', err);
    }
}

async function seedData() {
    // Seed default user
    await dbQuery.run(
        `INSERT INTO users (id, username, email, password_hash) VALUES (1, 'albirru', 'albirru@example.com', 'hashedpassword')`
    );

    // Seed default wallets
    const wallets = [
        { name: 'Tunai', balance: 500000, color: '#F59E0B' }, // Amber
        { name: 'BCA', balance: 7500000, color: '#3B82F6' },  // Blue
        { name: 'Mandiri', balance: 3200000, color: '#10B981' }, // Emerald
        { name: 'GoPay', balance: 450000, color: '#8B5CF6' }   // Violet
    ];

    for (const wallet of wallets) {
        await dbQuery.run(
            `INSERT INTO wallets (user_id, name, balance, color) VALUES (1, ?, ?, ?)`,
            [wallet.name, wallet.balance, wallet.color]
        );
    }

    // Seed Categories (Multi-level)
    // format: [ParentName, subcategories]
    const categoriesSeed = [
        {
            name: 'Kewajiban & Tagihan Tetap',
            type: 'expense',
            color: '#EF4444', // Red
            icon: 'Activity',
            subs: [
                { name: 'Cicilan Hutang/Pay Later', color: '#FCA5A5', icon: 'CreditCard' },
                { name: 'Uang Sekolah Anak', color: '#FCA5A5', icon: 'GraduationCap' },
                { name: 'Utilitas (Listrik/Air)', color: '#FCA5A5', icon: 'Zap' },
                { name: 'IPL', color: '#FCA5A5', icon: 'Home' },
                { name: 'Internet', color: '#FCA5A5', icon: 'Wifi' },
                { name: 'Asuransi', color: '#FCA5A5', icon: 'ShieldAlert' }
            ]
        },
        {
            name: 'Kebutuhan Pokok',
            type: 'expense',
            color: '#3B82F6', // Blue
            icon: 'ShoppingBag',
            subs: [
                { name: 'Nafkah Istri/Operasional Dapur', color: '#93C5FD', icon: 'Utensils' },
                { name: 'Transportasi', color: '#93C5FD', icon: 'Car' },
                { name: 'Kesehatan', color: '#93C5FD', icon: 'HeartPulse' }
            ]
        },
        {
            name: 'Gaya Hidup',
            type: 'expense',
            color: '#EC4899', // Pink
            icon: 'Smile',
            subs: [
                { name: 'Jajan/Makan di Luar', color: '#F9A8D4', icon: 'Coffee' },
                { name: 'Rekreasi', color: '#F9A8D4', icon: 'Compass' },
                { name: 'Langganan Digital', color: '#F9A8D4', icon: 'Tv' },
                { name: 'Belanja Hobi', color: '#F9A8D4', icon: 'Gamepad2' }
            ]
        },
        {
            name: 'Masa Depan & Kebaikan',
            type: 'expense',
            color: '#10B981', // Emerald
            icon: 'TrendingUp',
            subs: [
                { name: 'Alokasi Investasi', color: '#6EE7B7', icon: 'TrendingUp' },
                { name: 'Tabungan/Dana Darurat', color: '#6EE7B7', icon: 'PiggyBank' },
                { name: 'Zakat/Sedekah', color: '#6EE7B7', icon: 'Heart' }
            ]
        },
        {
            name: 'Pemasukan Gaji',
            type: 'income',
            color: '#10B981', // Emerald
            icon: 'DollarSign',
            subs: [
                { name: 'Gaji Pokok', color: '#6EE7B7', icon: 'Briefcase' },
                { name: 'Bonus/Freelance', color: '#6EE7B7', icon: 'Award' }
            ]
        }
    ];

    for (const cat of categoriesSeed) {
        // Insert parent
        const parentRes = await dbQuery.run(
            `INSERT INTO categories (parent_id, name, type, color, icon) VALUES (NULL, ?, ?, ?, ?)`,
            [cat.name, cat.type, cat.color, cat.icon]
        );
        const parentId = parentRes.id;

        // Insert subs
        for (const sub of cat.subs) {
            await dbQuery.run(
                `INSERT INTO categories (parent_id, name, type, color, icon) VALUES (?, ?, ?, ?, ?)`,
                [parentId, sub.name, cat.type, sub.color, sub.icon]
            );
        }
    }

    // Ambil ID kategori tertentu untuk seed budget dan transaksi
    const kitchenCat = await dbQuery.get("SELECT id FROM categories WHERE name = 'Nafkah Istri/Operasional Dapur'");
    const jajanCat = await dbQuery.get("SELECT id FROM categories WHERE name = 'Jajan/Makan di Luar'");
    const internetCat = await dbQuery.get("SELECT id FROM categories WHERE name = 'Internet'");
    const utilitasCat = await dbQuery.get("SELECT id FROM categories WHERE name = 'Utilitas (Listrik/Air)'");
    const gajiCat = await dbQuery.get("SELECT id FROM categories WHERE name = 'Gaji Pokok'");

    // Seed Budgets
    if (kitchenCat) {
        await dbQuery.run(`INSERT INTO budgets (category_id, limit_amount) VALUES (?, 1500000)`, [kitchenCat.id]);
    }
    if (jajanCat) {
        await dbQuery.run(`INSERT INTO budgets (category_id, limit_amount) VALUES (?, 400000)`, [jajanCat.id]);
    }
    if (internetCat) {
        await dbQuery.run(`INSERT INTO budgets (category_id, limit_amount) VALUES (?, 300000)`, [internetCat.id]);
    }

    // Seed Transaksi awal (dummy untuk visualisasi langsung)
    const today = new Date().toISOString().split('T')[0];
    const baseDate = today.slice(0, 8); // YYYY-MM-

    // 1. Pemasukan Gaji (BCA)
    if (gajiCat) {
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (2, ?, 10000000, 'income', ?, 'Gaji Bulanan Utama')`,
            [gajiCat.id, `${baseDate}01`]
        );
    }

    // 2. Pengeluaran Dapur (BCA)
    if (kitchenCat) {
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (2, ?, 800000, 'expense', ?, 'Belanja Dapur Mingguan')`,
            [kitchenCat.id, `${baseDate}02`]
        );
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (2, ?, 500000, 'expense', ?, 'Belanja Sayur & Daging')`,
            [kitchenCat.id, `${baseDate}08`]
        );
    }

    // 3. Jajan / Kopi (GoPay & Tunai)
    if (jajanCat) {
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (4, ?, 150000, 'expense', ?, 'Starbucks & Makan Siang')`,
            [jajanCat.id, `${baseDate}03`]
        );
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (1, ?, 50000, 'expense', ?, 'Bakso & Es Teh')`,
            [jajanCat.id, `${baseDate}05`]
        );
        // Biar limit terlewati (total 150k + 50k + 250k = 450k > limit 400k)
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (4, ?, 250000, 'expense', ?, 'Dinner di Restoran')`,
            [jajanCat.id, `${baseDate}10`]
        );
    }

    // 4. Internet (Mandiri)
    if (internetCat) {
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (3, ?, 280000, 'expense', ?, 'Tagihan WiFi Indihome')`,
            [internetCat.id, `${baseDate}04`]
        );
    }

    // 5. Listrik (BCA)
    if (utilitasCat) {
        await dbQuery.run(
            `INSERT INTO transactions (wallet_id, category_id, amount, type, date, notes) VALUES (2, ?, 650000, 'expense', ?, 'Token Listrik PLN')`,
            [utilitasCat.id, `${baseDate}06`]
        );
    }

    console.log('Seed data successfully generated.');
}

export default db;
