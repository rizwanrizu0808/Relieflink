const express = require('express');
const bodyParser = require('body-parser');
const db = require('./db');
const path = require('path');
const stringify = require('csv-stringify').stringify;

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- API routes ---

// Resources
app.get('/api/resources', async (req, res) => {
  try {
    const rows = await db.all('SELECT * FROM Resources ORDER BY Name');
    res.json(rows);
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.post('/api/resources', async (req, res) => {
  const { Name, Type, UnitOfMeasure } = req.body;
  try {
    const result = await db.run(
      'INSERT INTO Resources (Name, Type, UnitOfMeasure) VALUES (?, ?, ?)',
      [Name, Type, UnitOfMeasure]
    );
    res.json({ ResourceID: result.lastID });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.put('/api/resources/:id', async (req, res) => {
  const id = req.params.id;
  const { Name, Type, UnitOfMeasure } = req.body;
  try {
    await db.run(
      'UPDATE Resources SET Name=?, Type=?, UnitOfMeasure=? WHERE ResourceID=?',
      [Name, Type, UnitOfMeasure, id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.delete('/api/resources/:id', async (req, res) => {
  const id = req.params.id;
  try {
    await db.run('DELETE FROM Resources WHERE ResourceID=?', [id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

// Locations
app.get('/api/locations', async (req, res) => {
  try {
    const rows = await db.all('SELECT * FROM Locations ORDER BY Name');
    res.json(rows);
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.post('/api/locations', async (req, res) => {
  const { Name, Address, Contact } = req.body;
  try {
    const result = await db.run(
      'INSERT INTO Locations (Name, Address, Contact) VALUES (?, ?, ?)',
      [Name, Address, Contact]
    );
    res.json({ LocationID: result.lastID });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.put('/api/locations/:id', async (req, res) => {
  const id = req.params.id;
  const { Name, Address, Contact } = req.body;
  try {
    await db.run(
      'UPDATE Locations SET Name=?, Address=?, Contact=? WHERE LocationID=?',
      [Name, Address, Contact, id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.delete('/api/locations/:id', async (req, res) => {
  const id = req.params.id;
  try {
    await db.run('DELETE FROM Locations WHERE LocationID=?', [id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

// Inventory
app.get('/api/inventory', async (req, res) => {
  const q = `
    SELECT i.InventoryID, i.ResourceID, r.Name as ResourceName, i.LocationID, l.Name as LocationName,
           i.QuantityAvailable, i.LastUpdatedDate
    FROM Inventory i
    LEFT JOIN Resources r ON i.ResourceID = r.ResourceID
    LEFT JOIN Locations l ON i.LocationID = l.LocationID
    ORDER BY r.Name, l.Name
  `;
  try {
    const rows = await db.all(q);
    res.json(rows);
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.post('/api/inventory', async (req, res) => {
  const { ResourceID, LocationID, QuantityAvailable } = req.body;
  const now = new Date().toISOString();
  try {
    const result = await db.run(
      `INSERT INTO Inventory (ResourceID, LocationID, QuantityAvailable, LastUpdatedDate)
       VALUES (?, ?, ?, ?)`,
      [ResourceID, LocationID, QuantityAvailable, now]
    );
    res.json({ InventoryID: result.lastID });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.put('/api/inventory/:id', async (req, res) => {
  const id = req.params.id;
  const { QuantityAvailable } = req.body;
  const now = new Date().toISOString();
  try {
    await db.run(
      'UPDATE Inventory SET QuantityAvailable=?, LastUpdatedDate=? WHERE InventoryID=?',
      [QuantityAvailable, now, id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.delete('/api/inventory/:id', async (req, res) => {
  const id = req.params.id;
  try {
    await db.run('DELETE FROM Inventory WHERE InventoryID=?', [id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

// Requests
app.get('/api/requests', async (req, res) => {
  const q = `
    SELECT rq.RequestID, rq.ResourceID, r.Name as ResourceName, rq.QuantityNeeded,
           rq.RequesterName, rq.Status
    FROM Requests rq
    LEFT JOIN Resources r ON rq.ResourceID = r.ResourceID
    ORDER BY rq.Status, r.Name
  `;
  try {
    const rows = await db.all(q);
    res.json(rows);
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.post('/api/requests', async (req, res) => {
  const { ResourceID, QuantityNeeded, RequesterName } = req.body;
  try {
    const result = await db.run(
      'INSERT INTO Requests (ResourceID, QuantityNeeded, RequesterName, Status) VALUES (?, ?, ?, ?)',
      [ResourceID, QuantityNeeded, RequesterName, 'Pending']
    );
    res.json({ RequestID: result.lastID });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.put('/api/requests/:id', async (req, res) => {
  const id = req.params.id;
  const { Status } = req.body;
  try {
    await db.run('UPDATE Requests SET Status=? WHERE RequestID=?', [Status, id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

app.delete('/api/requests/:id', async (req, res) => {
  const id = req.params.id;
  try {
    await db.run('DELETE FROM Requests WHERE RequestID=?', [id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({error: e.message}); }
});

// Low-stock endpoint (threshold query param ?threshold=XX)
app.get('/api/lowstock', async (req, res) => {
  const threshold = parseInt(req.query.threshold || '10', 10);
  const q = `
    SELECT i.InventoryID, r.Name as ResourceName, l.Name as LocationName, i.QuantityAvailable
    FROM Inventory i
    LEFT JOIN Resources r ON i.ResourceID = r.ResourceID
    LEFT JOIN Locations l ON i.LocationID = l.LocationID
    WHERE i.QuantityAvailable <= ?
    ORDER BY i.QuantityAvailable ASC
  `;
  try {
    const rows = await db.all(q, [threshold]);
    res.json(rows);
  } catch (e) { res.status(500).json({error: e.message}); }
});

// CSV report of inventory
app.get('/api/report/inventory.csv', async (req, res) => {
  const q = `
    SELECT r.Name as ResourceName, l.Name as LocationName, i.QuantityAvailable, i.LastUpdatedDate
    FROM Inventory i
    LEFT JOIN Resources r ON i.ResourceID = r.ResourceID
    LEFT JOIN Locations l ON i.LocationID = l.LocationID
    ORDER BY r.Name, l.Name
  `;
  try {
    const rows = await db.all(q);
    const columns = ['ResourceName', 'LocationName', 'QuantityAvailable', 'LastUpdatedDate'];
    res.setHeader('Content-disposition', 'attachment; filename=inventory_report.csv');
    res.setHeader('Content-Type', 'text/csv');
    stringify(rows, { header: true, columns: columns }).pipe(res);
  } catch (e) { res.status(500).json({error: e.message}); }
});

// Serve index.html for any other route (SPA)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
