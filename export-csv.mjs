import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

async function exportCSV() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  const db = drizzle(connection);

  const [rows] = await connection.execute(`
    SELECT 
      bc.id,
      bc.name,
      bc.email,
      bc.phone,
      bc.title,
      bc.company,
      bc.notes,
      bc.imageUrl,
      bc.createdAt,
      e.name as eventName,
      u.name as createdByName
    FROM business_cards bc 
    LEFT JOIN events e ON bc.eventId = e.id 
    LEFT JOIN users u ON bc.userId = u.id 
    ORDER BY bc.id
  `);

  // Create CSV header
  const headers = ["ID", "名前", "メール", "電話番号", "役職", "会社名", "備考", "画像URL", "作成日時", "イベント", "追加者"];
  
  // Create CSV content
  let csv = headers.join(",") + "\n";
  
  for (const row of rows) {
    const values = [
      row.id,
      escapeCSV(row.name || ""),
      escapeCSV(row.email || ""),
      escapeCSV(row.phone || ""),
      escapeCSV(row.title || ""),
      escapeCSV(row.company || ""),
      escapeCSV(row.notes || ""),
      escapeCSV(row.imageUrl || ""),
      row.createdAt ? new Date(row.createdAt).toISOString() : "",
      escapeCSV(row.eventName || ""),
      escapeCSV(row.createdByName || "")
    ];
    csv += values.join(",") + "\n";
  }

  // Write to file
  const filename = `business_cards_export_${new Date().toISOString().split("T")[0]}.csv`;
  fs.writeFileSync(filename, "\uFEFF" + csv, "utf8"); // Add BOM for Excel compatibility
  
  console.log(`Exported ${rows.length} records to ${filename}`);
  
  await connection.end();
}

function escapeCSV(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

exportCSV().catch(console.error);
