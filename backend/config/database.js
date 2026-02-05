const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'clinic.db');

let db = null;

// Initialize database
async function initDatabase() {
    if (db) return db;

    const SQL = await initSqlJs();

    // Try to load existing database
    if (fs.existsSync(dbPath)) {
        const buffer = fs.readFileSync(dbPath);
        db = new SQL.Database(buffer);
    } else {
        db = new SQL.Database();
    }

    // Enable foreign keys
    db.run('PRAGMA foreign_keys = ON');

    return db;
}

// Save database to file
function saveDatabase() {
    if (db) {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
    }
}

// Get database instance
function getDb() {
    return db;
}

// Helper to run queries (compatible with better-sqlite3 style)
const dbWrapper = {
    prepare(sql) {
        return {
            run(...params) {
                db.run(sql, params);
                saveDatabase();
                return {
                    changes: db.getRowsModified(),
                    lastInsertRowid: db.exec("SELECT last_insert_rowid()")[0]?.values[0][0] || 0
                };
            },
            get(...params) {
                const stmt = db.prepare(sql);
                stmt.bind(params);
                if (stmt.step()) {
                    const row = stmt.getAsObject();
                    stmt.free();
                    return row;
                }
                stmt.free();
                return undefined;
            },
            all(...params) {
                const stmt = db.prepare(sql);
                stmt.bind(params);
                const rows = [];
                while (stmt.step()) {
                    rows.push(stmt.getAsObject());
                }
                stmt.free();
                return rows;
            }
        };
    },
    exec(sql) {
        db.run(sql);
        saveDatabase();
    },
    pragma(statement) {
        db.run(`PRAGMA ${statement}`);
    }
};

module.exports = { initDatabase, getDb, saveDatabase, db: dbWrapper };
