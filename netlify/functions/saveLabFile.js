import { Pool } from '@neondatabase/serverless';
import busboy from 'busboy';

// Initialize Neon Pool
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/**
 * Initialize the database table if it doesn't exist.
 */
async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS lab_results (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) NOT NULL,
      file_name TEXT NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      file_data BYTEA NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

/**
 * Parses a multipart/form-data request using Busboy.
 * @param {Object} event - The Netlify function event
 * @returns {Promise<Object>} The parsed fields and file buffer.
 */
function parseMultipartForm(event) {
  return new Promise((resolve, reject) => {
    // Netlify sometimes base64 encodes the body for binary uploads.
    // If the isBase64Encoded flag is true, decode it first.
    const bodyBuffer = event.isBase64Encoded 
      ? Buffer.from(event.body, 'base64') 
      : Buffer.from(event.body, 'utf-8');

    const headers = {
      'content-type': event.headers['content-type'] || event.headers['Content-Type']
    };
    
    // Fallback if content-type is missing (shouldn't happen on correct requests)
    if (!headers['content-type']) {
      return reject(new Error('Missing Content-Type header'));
    }

    const bb = busboy({ headers });
    const fields = {};
    let fileBuffer = null;
    let fileName = '';
    let mimeType = '';

    bb.on('field', (name, val) => {
      fields[name] = val;
    });

    bb.on('file', (name, fileStream, info) => {
      fileName = info.filename;
      mimeType = info.mimeType;
      
      const chunks = [];
      fileStream.on('data', (data) => {
        chunks.push(data);
      });
      
      fileStream.on('end', () => {
        fileBuffer = Buffer.concat(chunks);
      });
    });

    bb.on('finish', () => {
      if (!fileBuffer) {
        return reject(new Error('No file found in the upload'));
      }
      resolve({ fields, fileBuffer, fileName, mimeType });
    });

    bb.on('error', (err) => {
      reject(err);
    });

    bb.write(bodyBuffer);
    bb.end();
  });
}

export const handler = async (event) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    // 1. Ensure table exists
    await initDb();

    // 2. Parse the uploaded file and fields
    const { fields, fileBuffer, fileName, mimeType } = await parseMultipartForm(event);
    const email = fields.email;

    if (!email) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Email is required' }) };
    }

    // 3. Save the file to Neon Database
    const query = `
      INSERT INTO lab_results (email, file_name, mime_type, file_data)
      VALUES ($1, $2, $3, $4)
      RETURNING id;
    `;
    const values = [email, fileName, mimeType, fileBuffer];

    const result = await pool.query(query, values);
    const insertedId = result.rows[0].id;

    return {
      statusCode: 200,
      body: JSON.stringify({ 
        success: true, 
        message: 'File successfully saved to Neon Database',
        id: insertedId 
      }),
    };
  } catch (error) {
    console.error('Error saving file:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal Server Error', details: error.message }),
    };
  }
};
