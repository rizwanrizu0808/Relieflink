const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbFile = path.join(__dirname, 'relieflink.db');

const db = new sqlite3.Database(dbFile);

function runAsync(sql, params) {
  return new Promise((resolve, reject) => {
    db.run(sql, params || [], function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function allAsync(sql, params) {
  return new Promise((resolve, reject) => {
    db.all(sql, params || [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

// create tables if not exist
(async () => {
  try {
    await runAsync(`CREATE TABLE IF NOT EXISTS Resources (
      ResourceID INTEGER PRIMARY KEY AUTOINCREMENT,
      Name TEXT NOT NULL,
      Type TEXT,
      UnitOfMeasure TEXT
    )`);

    await runAsync(`CREATE TABLE IF NOT EXISTS Locations (
      LocationID INTEGER PRIMARY KEY AUTOINCREMENT,
      Name TEXT NOT NULL,
      Address TEXT,
      Contact TEXT
    )`);

    await runAsync(`CREATE TABLE IF NOT EXISTS Inventory (
      InventoryID INTEGER PRIMARY KEY AUTOINCREMENT,
      ResourceID INTEGER,
      LocationID INTEGER,
      QuantityAvailable INTEGER DEFAULT 0,
      LastUpdatedDate TEXT,
      FOREIGN KEY (ResourceID) REFERENCES Resources(ResourceID),
      FOREIGN KEY (LocationID) REFERENCES Locations(LocationID)
    )`);

    await runAsync(`CREATE TABLE IF NOT EXISTS Requests (
      RequestID INTEGER PRIMARY KEY AUTOINCREMENT,
      ResourceID INTEGER,
      QuantityNeeded INTEGER,
      RequesterName TEXT,
      Status TEXT DEFAULT 'Pending',
      FOREIGN KEY (ResourceID) REFERENCES Resources(ResourceID)
    )`);

    // Insert a few sample rows if empty (only first-run)
    const resCount = await allAsync('SELECT COUNT(*) as c FROM Resources');
    if (resCount[0].c === 0) {
      await runAsync('INSERT INTO Resources (Name, Type, UnitOfMeasure) VALUES (?, ?, ?)', ['Water Bottles', 'Consumable', 'Pieces']);
      await runAsync('INSERT INTO Resources (Name, Type, UnitOfMeasure) VALUES (?, ?, ?)', ['Blankets', 'Non-Consumable', 'Pieces']);
    }

    const locCount = await allAsync('SELECT COUNT(*) as c FROM Locations');
    if (locCount[0].c === 0) {
      await runAsync('INSERT INTO Locations (Name, Address, Contact) VALUES (?, ?, ?)', ['Central Warehouse', '123 Relief Ave', '+91-99999']);
      await runAsync('INSERT INTO Locations (Name, Address, Contact) VALUES (?, ?, ?)', ['North Depot', '45 Rescue Rd', '+91-88888']);
    }

    const invCount = await allAsync('SELECT COUNT(*) as c FROM Inventory');
    if (invCount[0].c === 0) {
      await runAsync('INSERT INTO Inventory (ResourceID, LocationID, QuantityAvailable, LastUpdatedDate) VALUES (?, ?, ?, ?)', [1, 1, 500, new Date().toISOString()]);
      await runAsync('INSERT INTO Inventory (ResourceID, LocationID, QuantityAvailable, LastUpdatedDate) VALUES (?, ?, ?, ?)', [2, 1, 50, new Date().toISOString()]);
    }

  } catch (e) {
    console.error('DB init error', e);
  }
})();

module.exports = {
  run: runAsync,
  all: allAsync,
  raw: db
};
