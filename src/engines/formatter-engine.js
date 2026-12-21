/**
 * Ripitoo Formatter Engine
 * Code beautification, SQL indentation, CSV/TSV table serialization, case transforms, and Indian comma formatting.
 */

export const formatterEngine = {
  // Code & Markup Formatting
  formatJson(str, indent = 2) {
    try {
      const parsed = typeof str === 'string' ? JSON.parse(str) : str;
      return JSON.stringify(parsed, null, indent);
    } catch (err) {
      throw new Error(`JSON Formatting Error: ${err.message}`);
    }
  },

  minifyJson(str) {
    try {
      const parsed = typeof str === 'string' ? JSON.parse(str) : str;
      return JSON.stringify(parsed);
    } catch (err) {
      throw new Error(`JSON Minification Error: ${err.message}`);
    }
  },

  formatSql(sql) {
    if (!sql || typeof sql !== 'string') return '';
    const keywords = [
      'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'OUTER JOIN',
      'JOIN', 'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION',
      'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'CREATE TABLE', 'DROP TABLE', 'ALTER TABLE'
    ];

    let clean = sql.replace(/\s+/g, ' ').trim();

    keywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      clean = clean.replace(regex, `\n${kw}`);
    });

    return clean
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .join('\n');
  },

  minifyCss(css) {
    if (!css || typeof css !== 'string') return '';
    return css
      .replace(/\/\*[\s\S]*?\*\//g, '') // remove comments
      .replace(/\s+/g, ' ')             // collapse whitespace
      .replace(/\s*([{}:;,])\s*/g, '$1') // trim around symbols
      .replace(/;}/g, '}')              // remove trailing semicolon
      .trim();
  },

  // Tabular Data Serialization
  csvToJson(csv, delimiter = ',') {
    if (!csv || typeof csv !== 'string') return [];
    const lines = csv.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];

    const parseLine = (line) => {
      const row = [];
      let inQuotes = false;
      let curr = '';
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') {
          if (inQuotes && line[i + 1] === '"') {
            curr += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (c === delimiter && !inQuotes) {
          row.push(curr.trim());
          curr = '';
        } else {
          curr += c;
        }
      }
      row.push(curr.trim());
      return row;
    };

    const headers = parseLine(lines[0]);
    const result = [];

    for (let i = 1; i < lines.length; i++) {
      const values = parseLine(lines[i]);
      const obj = {};
      headers.forEach((header, idx) => {
        obj[header] = values[idx] !== undefined ? values[idx] : '';
      });
      result.push(obj);
    }

    return result;
  },

  jsonToCsv(data, delimiter = ',') {
    if (!Array.isArray(data) || data.length === 0) return '';
    const headers = Object.keys(data[0]);

    const escapeCell = (cell) => {
      const str = cell === null || cell === undefined ? '' : String(cell);
      if (str.includes(delimiter) || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headerLine = headers.map(escapeCell).join(delimiter);
    const rows = data.map(row => headers.map(h => escapeCell(row[h])).join(delimiter));

    return [headerLine, ...rows].join('\n');
  },

  // Text Case Conversions
  toCase(str, targetCase) {
    if (!str || typeof str !== 'string') return '';
    const words = str
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/[-_]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (words.length === 0) return '';

    switch (targetCase) {
      case 'camel':
        return words[0].toLowerCase() + words.slice(1).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      case 'pascal':
        return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      case 'snake':
        return words.map(w => w.toLowerCase()).join('_');
      case 'kebab':
        return words.map(w => w.toLowerCase()).join('-');
      case 'upper':
        return str.toUpperCase();
      case 'lower':
        return str.toLowerCase();
      case 'title':
        return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      case 'sentence':
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
      default:
        return str;
    }
  },

  // Indian Comma Numbering (e.g. 10000000 -> 1,00,00,000)
  formatIndianComma(num) {
    const val = Number(num);
    if (isNaN(val)) return '-';

    const parts = val.toString().split('.');
    let integerPart = parts[0];
    const decimalPart = parts.length > 1 ? '.' + parts[1] : '';

    const isNegative = integerPart.startsWith('-');
    if (isNegative) integerPart = integerPart.substring(1);

    // Last 3 digits
    const lastThree = integerPart.substring(integerPart.length - 3);
    const otherDigits = integerPart.substring(0, integerPart.length - 3);

    let formatted = otherDigits.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    if (otherDigits !== '') {
      formatted = formatted + ',' + lastThree;
    } else {
      formatted = lastThree;
    }

    return (isNegative ? '-' : '') + formatted + decimalPart;
  }
};

export default formatterEngine;
