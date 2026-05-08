import { Pool } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function downloadFiles() {
  try {
    console.log('Connecting to Neon Database...');
    // Query the database for the files
    const result = await pool.query('SELECT id, email, file_name, file_data FROM lab_results');
    
    if (result.rows.length === 0) {
      console.log('No files found in the database.');
      return;
    }

    console.log(`Found ${result.rows.length} files. Downloading...`);

    // Create a directory to save the files
    const downloadDir = path.join(process.cwd(), 'downloaded_labs');
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir);
    }

    for (const row of result.rows) {
      // The file_data (BYTEA) is automatically returned as a Node.js Buffer
      const fileBuffer = row.file_data;
      
      // Clean up the file name to avoid path issues
      const safeEmail = row.email.replace(/[^a-zA-Z0-9]/g, '_');
      const safeFileName = row.file_name.replace(/[^a-zA-Z0-9.-]/g, '_');
      
      const savePath = path.join(downloadDir, `${row.id}_${safeEmail}_${safeFileName}`);
      
      // Write the buffer back to a readable file
      fs.writeFileSync(savePath, fileBuffer);
      console.log(`✅ Saved: ${savePath}`);
    }

    console.log('Done!');
  } catch (err) {
    console.error('Error downloading files:', err);
  } finally {
    await pool.end();
  }
}

downloadFiles();
