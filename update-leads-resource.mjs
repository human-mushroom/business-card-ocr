import mysql from 'mysql2/promise';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

// Read CSV file
const csvContent = fs.readFileSync('/home/ubuntu/upload/business_cards_export_2025-12-09.csv', 'utf-8');
const lines = csvContent.split('\n').filter(line => line.trim());

// Parse CSV (skip header)
const records = [];
for (let i = 1; i < lines.length; i++) {
  const line = lines[i];
  // Parse CSV properly handling quoted fields
  const fields = [];
  let field = '';
  let inQuotes = false;
  for (let j = 0; j < line.length; j++) {
    const char = line[j];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      fields.push(field);
      field = '';
    } else {
      field += char;
    }
  }
  fields.push(field);
  
  // Fields: ID, 名前, メール, 電話番号, 役職, 会社名, 備考, 画像URL, 作成日時, イベント, 追加者
  const name = fields[1]?.trim();
  const email = fields[2]?.trim();
  const eventName = fields[9]?.trim();
  
  if (name || email) {
    records.push({ name, email, eventName });
  }
}

console.log('Parsed records:', records.length);

// Connect to database
const connection = await mysql.createConnection(process.env.DATABASE_URL);

// Get events
const [events] = await connection.execute('SELECT id, name FROM events');
console.log('Events:', events);

// Create event name to ID mapping
const eventMap = {};
for (const event of events) {
  eventMap[event.name] = event.id;
}

// Get all business cards
const [cards] = await connection.execute('SELECT id, name, email FROM business_cards');
console.log('Business cards:', cards.length);

// Match and update
let updated = 0;
for (const card of cards) {
  // Find matching record in CSV by name or email
  const csvRecord = records.find(r => 
    (r.name && card.name && r.name.includes(card.name)) ||
    (r.name && card.name && card.name.includes(r.name)) ||
    (r.email && card.email && r.email.toLowerCase() === card.email.toLowerCase())
  );
  
  if (csvRecord && csvRecord.eventName) {
    let eventId = eventMap[csvRecord.eventName];
    
    // If event doesn't exist, create it
    if (!eventId) {
      const [result] = await connection.execute(
        'INSERT INTO events (name) VALUES (?)',
        [csvRecord.eventName]
      );
      eventId = result.insertId;
      eventMap[csvRecord.eventName] = eventId;
      console.log(`Created new event: ${csvRecord.eventName} (ID: ${eventId})`);
    }
    
    // Update business card
    await connection.execute(
      'UPDATE business_cards SET leadsResource = ? WHERE id = ?',
      [eventId, card.id]
    );
    console.log(`Updated card ${card.id} (${card.name || card.email}) -> Event: ${csvRecord.eventName}`);
    updated++;
  }
}

console.log(`\nTotal updated: ${updated}`);

await connection.end();
