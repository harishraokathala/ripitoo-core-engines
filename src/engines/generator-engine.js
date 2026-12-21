/**
 * Ripitoo Generator Engine
 * Cryptographic random generation, UUIDs, passwords, QR payloads, dummy content, and document templates.
 */

export const generatorEngine = {
  // Cryptographically Secure Password & Secrets
  generatePassword({ length = 16, uppercase = true, lowercase = true, numbers = true, symbols = true, excludeAmbiguous = false }) {
    let chars = '';
    const upperSet = 'ABCDEFGHJKLMNPQRSTUVWXYZ' + (excludeAmbiguous ? '' : 'IO');
    const lowerSet = 'abcdefghijkmnopqrstuvwxyz' + (excludeAmbiguous ? '' : 'l');
    const numberSet = '23456789' + (excludeAmbiguous ? '' : '01');
    const symbolSet = '!@#$%^&*()-_=+[]{}|;:,.<>?';

    if (uppercase) chars += upperSet;
    if (lowercase) chars += lowerSet;
    if (numbers) chars += numberSet;
    if (symbols) chars += symbolSet;

    if (!chars) chars = lowerSet;

    const array = new Uint32Array(length);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(array);
    } else {
      for (let i = 0; i < length; i++) array[i] = Math.floor(Math.random() * 4294967296);
    }

    let password = '';
    for (let i = 0; i < length; i++) {
      password += chars[array[i] % chars.length];
    }

    const entropyBits = Math.round(length * Math.log2(chars.length));

    return {
      password,
      length,
      poolSize: chars.length,
      entropyBits,
      strength: entropyBits >= 80 ? 'Very Strong' : entropyBits >= 60 ? 'Strong' : entropyBits >= 40 ? 'Moderate' : 'Weak'
    };
  },

  generatePin(length = 6) {
    const array = new Uint32Array(length);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(array);
    } else {
      for (let i = 0; i < length; i++) array[i] = Math.floor(Math.random() * 10);
    }
    let pin = '';
    for (let i = 0; i < length; i++) {
      pin += (array[i] % 10).toString();
    }
    return pin;
  },

  generateUuidV4() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  },

  randomChoice(items) {
    if (!Array.isArray(items) || items.length === 0) return null;
    const array = new Uint32Array(1);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(array);
      return items[array[0] % items.length];
    }
    return items[Math.floor(Math.random() * items.length)];
  },

  // Slug Generator
  slugify(text) {
    if (!text) return '';
    return text
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-')
      .replace(/^-+/, '')
      .replace(/-+$/, '');
  },

  // QR Code Payloads
  qrPayloads: {
    wifi({ ssid, password, encryption = 'WPA', hidden = false }) {
      return `WIFI:T:${encryption};S:${ssid};P:${password};H:${hidden};;`;
    },

    vCard({ firstName, lastName, phone, email, company, title, url }) {
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${lastName || ''};${firstName || ''};;;`,
        `FN:${firstName || ''} ${lastName || ''}`.trim(),
        company ? `ORG:${company}` : '',
        title ? `TITLE:${title}` : '',
        phone ? `TEL;TYPE=CELL:${phone}` : '',
        email ? `EMAIL:${email}` : '',
        url ? `URL:${url}` : '',
        'END:VCARD'
      ].filter(Boolean).join('\n');
    },

    upi({ vpa, name, amount = null, note = '' }) {
      let uri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(name || 'Merchant')}`;
      if (amount && Number(amount) > 0) {
        uri += `&am=${encodeURIComponent(Number(amount).toFixed(2))}&cu=INR`;
      }
      if (note) {
        uri += `&tn=${encodeURIComponent(note)}`;
      }
      return uri;
    },

    geo(lat, lon) {
      return `geo:${lat},${lon}`;
    }
  },

  // Document Boilerplates
  generateInvoiceHtml({ invoiceNumber, date, dueDate, from, to, items, taxPercent = 0, currency = 'USD' }) {
    const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    const tax = subtotal * (taxPercent / 100);
    const total = subtotal + tax;

    const itemRows = items.map(item => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${item.description}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">${currency} ${item.price.toFixed(2)}</td>
        <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;">${currency} ${(item.quantity * item.price).toFixed(2)}</td>
      </tr>
    `).join('');

    return `
      <div style="font-family: sans-serif; max-width: 800px; margin: auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #3b82f6; padding-bottom: 20px;">
          <div>
            <h1 style="margin: 0; color: #1e293b;">INVOICE</h1>
            <p style="margin: 5px 0; color: #64748b;"># ${invoiceNumber}</p>
          </div>
          <div style="text-align: right; color: #64748b;">
            <p style="margin: 2px 0;"><strong>Date:</strong> ${date}</p>
            <p style="margin: 2px 0;"><strong>Due Date:</strong> ${dueDate}</p>
          </div>
        </div>
        <div style="display: flex; justify-content: space-between; margin: 25px 0;">
          <div>
            <h4 style="margin: 0 0 5px; color: #475569;">Billed From:</h4>
            <p style="margin: 0; white-space: pre-line; color: #1e293b;">${from}</p>
          </div>
          <div style="text-align: right;">
            <h4 style="margin: 0 0 5px; color: #475569;">Billed To:</h4>
            <p style="margin: 0; white-space: pre-line; color: #1e293b;">${to}</p>
          </div>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
          <thead>
            <tr style="background: #f8fafc; color: #475569;">
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #cbd5e1;">Description</th>
              <th style="padding: 10px; text-align: right; border-bottom: 2px solid #cbd5e1;">Qty</th>
              <th style="padding: 10px; text-align: right; border-bottom: 2px solid #cbd5e1;">Unit Price</th>
              <th style="padding: 10px; text-align: right; border-bottom: 2px solid #cbd5e1;">Amount</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>
        <div style="text-align: right; margin-top: 25px;">
          <p style="margin: 4px 0;">Subtotal: <strong>${currency} ${subtotal.toFixed(2)}</strong></p>
          <p style="margin: 4px 0;">Tax (${taxPercent}%): <strong>${currency} ${tax.toFixed(2)}</strong></p>
          <h3 style="margin: 10px 0; color: #1e293b;">Total: ${currency} ${total.toFixed(2)}</h3>
        </div>
      </div>
    `.trim();
  }
};

export default generatorEngine;
