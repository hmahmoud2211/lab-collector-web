/**
 * n8n Webhook Service
 *
 * Handles communication with the n8n workflow for lab file analysis.
 * For PDFs, each page is split and sent as a separate request so n8n
 * can process one page at a time. The first valid creatinine response wins.
 */

import axios from 'axios';
import { PDFDocument } from 'pdf-lib';

const WEBHOOK_URL =
  'https://n8nworkflow2.app.n8n.cloud/webhook/lab_analysis';

const TIMEOUT_MS = 60000; // 60 seconds per request

// ──────────────────────────────────────────────────────────
// PDF Splitting
// ──────────────────────────────────────────────────────────

/**
 * Split a PDF File into an array of single-page PDF Files.
 * @param {File} pdfFile – the original multi-page PDF
 * @returns {Promise<File[]>} – one File per page
 */
async function splitPdfPages(pdfFile) {
  const arrayBuffer = await pdfFile.arrayBuffer();
  const srcDoc = await PDFDocument.load(arrayBuffer);
  const pageCount = srcDoc.getPageCount();

  const pages = [];

  for (let i = 0; i < pageCount; i++) {
    // Create a new single-page PDF
    const newDoc = await PDFDocument.create();
    const [copiedPage] = await newDoc.copyPages(srcDoc, [i]);
    newDoc.addPage(copiedPage);

    const pdfBytes = await newDoc.save();
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });

    const baseName = pdfFile.name.replace(/\.pdf$/i, '');
    const fileName = `${baseName}_page_${i + 1}.pdf`;

    pages.push(new File([blob], fileName, { type: 'application/pdf' }));
  }

  return pages;
}

// ──────────────────────────────────────────────────────────
// Single-file request
// ──────────────────────────────────────────────────────────

/**
 * Send a single file + user info to the n8n webhook.
 * @returns {Promise<{ creatinine: { value: number, unit: string } } | null>}
 *   Returns the parsed creatinine data, or null if this page had none.
 */
async function sendSingleFile(file, { email, weight, height, age, sex }) {
  // Send the raw binary file as the request body and user data as query parameters
  const response = await axios.post(WEBHOOK_URL, file, {
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    params: { email, weight, height, age, sex },
    timeout: TIMEOUT_MS,
  });

  const rawData = response.data;
  console.log('n8n response for this page:', rawData);

  // If n8n returns an array (e.g. "All Items"), grab the first item
  let data = rawData;
  if (Array.isArray(rawData) && rawData.length > 0) {
    data = rawData[0];
  }
  
  // Sometimes n8n nests the actual output inside a 'body' or 'data' property
  if (data && data.body && data.body.serum_creatinine) {
    data = data.body;
  }

  // Handle Gemini output format from n8n
  if (data && data.gemini_output?.content?.parts?.[0]?.text) {
    try {
      const text = data.gemini_output.content.parts[0].text;
      const jsonString = text.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(jsonString);
      if (parsed) {
        data = { ...data, ...parsed };
      }
    } catch (err) {
      console.warn('Failed to parse gemini_output:', err);
    }
  }

  let crValue = null;
  let crUnit = 'mg/dL'; // Default unit if n8n doesn't provide one

  if (data && data.serum_creatinine != null && String(data.serum_creatinine).toLowerCase() !== 'unknown') {
    // Attempt to extract from a raw string if n8n returned it inside backticks, though JSON usually parses it
    const rawVal = String(data.serum_creatinine).replace(/[^0-9.]/g, '');
    crValue = Number(rawVal);
  } else if (data && data.creatinine && data.creatinine.value != null && String(data.creatinine.value).toLowerCase() !== 'unknown') {
    crValue = Number(data.creatinine.value);
    crUnit = data.creatinine.unit || crUnit;
  }

  // Validate — return null instead of throwing so we can keep trying other pages
  if (crValue == null || isNaN(crValue) || crValue === 0) {
    console.log('Skipping page: No valid creatinine found.');
    return null;
  }

  console.log('Success! Found creatinine:', crValue, crUnit);

  return {
    creatinine: {
      value: crValue,
      unit: crUnit,
    },
  };
}

// ──────────────────────────────────────────────────────────
// Public API
// ──────────────────────────────────────────────────────────

/**
 * Submit lab data to the n8n webhook.
 *
 * • For PDF files the PDF is split page-by-page and each page is sent
 *   as a separate request. The first page that yields a valid creatinine
 *   value is used.
 * • For images / CSV the file is sent as-is (single request).
 *
 * @param {Object} params
 * @param {File}   params.file
 * @param {string} params.email
 * @param {number} params.weight
 * @param {number} params.height
 * @param {number} params.age
 * @param {string} params.sex
 * @param {function} [params.onPageProgress] – optional (currentPage, totalPages)
 * @returns {Promise<{ creatinine: { value: number, unit: string } }>}
 */
export async function submitLabData({
  file,
  email,
  weight,
  height,
  age,
  sex,
  onPageProgress,
}) {
  const userInfo = { email, weight, height, age, sex };

  try {
    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');

    if (isPdf) {
      // ── PDF: split and send each page ────────────────────
      const pages = await splitPdfPages(file);
      const totalPages = pages.length;

      for (let i = 0; i < totalPages; i++) {
        onPageProgress?.(i + 1, totalPages);

        try {
          const result = await sendSingleFile(pages[i], userInfo);
          if (result) return result; // Found creatinine — done!
        } catch {
          // This page failed — continue to next
          continue;
        }
      }

      // None of the pages returned valid creatinine
      throw new Error(
        `Scanned all ${totalPages} page(s) of the PDF but could not extract a creatinine value. Please ensure the lab report contains serum creatinine results.`
      );
    } else {
      // ── Non-PDF: single request ──────────────────────────
      onPageProgress?.(1, 1);
      const result = await sendSingleFile(file, userInfo);

      if (!result) {
        throw new Error(
          'Could not extract a creatinine value from the uploaded file. Please ensure it contains valid lab results.'
        );
      }

      return result;
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED') {
        throw new Error(
          'Request timed out. The lab analysis service took too long to respond. Please try again.'
        );
      }
      if (!error.response) {
        throw new Error(
          'Unable to connect to the lab analysis service. Please check your internet connection and try again.'
        );
      }
      if (error.response.status === 400) {
        throw new Error(
          'The uploaded file could not be processed. Please ensure it contains valid lab results.'
        );
      }
      if (error.response.status === 500) {
        throw new Error(
          'The lab analysis service encountered an internal error. Please try again later.'
        );
      }
      throw new Error(
        `Lab analysis failed (HTTP ${error.response.status}): ${error.response.statusText}`
      );
    }

    // Re-throw our own validation errors
    throw error;
  }
}
