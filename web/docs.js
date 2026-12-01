/* DAVID AI document reader (Build 13). Reads text, code, CSV/JSON and DOCX files in the browser.
   No upload to a server is needed: extracted text is sent through the normal chat request.
   PDF and legacy .doc need a server-side parser and are reported as not yet supported. */
(function (root) {
  'use strict';
  const MAX_FILE_BYTES = 5 * 1024 * 1024;
  const MAX_CHARS = 14000; // worker accepts 20000 characters per message
  const TEXT_EXT = ['txt', 'md', 'csv', 'tsv', 'json', 'js', 'ts', 'py', 'html', 'css', 'xml', 'yml', 'yaml', 'log', 'sql', 'java', 'sh'];

  function ext(name) { const m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
  function kind(file) {
    if (!file) return 'none';
    const e = ext(file.name);
    if (file.type && file.type.startsWith('image/')) return 'image';
    if (e === 'docx') return 'docx';
    if (e === 'pdf' || file.type === 'application/pdf') return 'pdf';
    if (e === 'doc') return 'doc';
    if (TEXT_EXT.includes(e) || (file.type || '').startsWith('text/')) return 'text';
    return 'unsupported';
  }
  function isReadable(file) { const k = kind(file); return k === 'text' || k === 'docx'; }
  function unsupportedReason(file) {
    const k = kind(file);
    if (k === 'pdf') return 'PDF reading needs the server-side parser, which is not connected yet. Text, code, CSV, JSON and DOCX files can be read now.';
    if (k === 'doc') return 'Old .doc files are not supported. Save it as .docx or .txt and try again.';
    return 'This file type is not supported yet. Text, code, CSV, JSON and DOCX files can be read.';
  }

  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream !== 'function') throw new Error('This browser cannot open DOCX files. Try a text file.');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function readZipEntry(bytes, wanted) {
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) { if (u32(bytes, i) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) throw new Error('This file is not a valid DOCX.');
    const count = u16(bytes, eocd + 10);
    let p = u32(bytes, eocd + 16);
    for (let n = 0; n < count; n++) {
      if (u32(bytes, p) !== 0x02014b50) break;
      const method = u16(bytes, p + 10), csize = u32(bytes, p + 20);
      const nlen = u16(bytes, p + 28), elen = u16(bytes, p + 30), clen = u16(bytes, p + 32), local = u32(bytes, p + 42);
      const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nlen));
      if (name === wanted) {
        const dataStart = local + 30 + u16(bytes, local + 26) + u16(bytes, local + 28);
        const raw = bytes.subarray(dataStart, dataStart + csize);
        if (method === 0) return raw;
        if (method === 8) return inflateRaw(raw);
        throw new Error('Unsupported DOCX compression.');
      }
      p += 46 + nlen + elen + clen;
    }
    throw new Error('Could not find the document text inside this DOCX.');
  }

  function decodeXml(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&amp;/g, '&');
  }
  function docxXmlToText(xml) {
    return decodeXml(xml
      .replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n')
      .replace(/<\/w:p>/g, '\n').replace(/<\/w:tc>/g, '\t')
      .replace(/<[^>]+>/g, '')).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  async function extractText(file) {
    const k = kind(file);
    if (!isReadable(file)) throw new Error(unsupportedReason(file));
    if (file.size > MAX_FILE_BYTES) throw new Error('This file is larger than 5 MB. Please use a smaller file.');
    let text;
    if (k === 'docx') {
      const bytes = new Uint8Array(await file.arrayBuffer());
      text = docxXmlToText(new TextDecoder().decode(await readZipEntry(bytes, 'word/document.xml')));
    } else {
      text = await file.text();
    }
    text = text.replace(/\u0000/g, '').trim();
    if (!text) throw new Error('No readable text was found in this file.');
    const truncated = text.length > MAX_CHARS;
    return { text: truncated ? text.slice(0, MAX_CHARS) : text, truncated, totalChars: text.length };
  }

  function buildPrompt(name, extracted, question) {
    const ask = (question || '').trim() || 'Summarize this document and list the key points.';
    const note = extracted.truncated ? `\n(Only the first ${extracted.text.length} of ${extracted.totalChars} characters are included.)` : '';
    return `${ask}\n\nAttached file: ${name}${note}\n\n--- FILE START ---\n${extracted.text}\n--- FILE END ---`;
  }

  const api = { kind, isReadable, unsupportedReason, extractText, buildPrompt, docxXmlToText, MAX_CHARS, MAX_FILE_BYTES };
  root.DavidDocs = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
