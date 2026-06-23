import fs from 'fs';

const filePath = 'scratch/uQe_extracted.js';
const content = fs.readFileSync(filePath, 'utf8');

let pos = 0;
while ((pos = content.indexOf('t(', pos)) !== -1) {
  console.log(content.substring(pos - 30, pos + 100));
  pos += 2;
}
