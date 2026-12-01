const readline = require('readline');
const fs = require('fs');
function ipv4ToInt(ip) {
  return ip.split('.').reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0;
}

function intToIpv4(num) {
  return [
    (num >>> 24) & 0xFF,
    (num >>> 16) & 0xFF,
    (num >>> 8) & 0xFF,
    num & 0xFF
  ].join('.');
}
async function splitIntoChunks(filePath) {
  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  const LIMIT = 500000;
  let chunk = [];
  let chunkIndex = 0;

  for await (const line of rl) {
    if (!line) continue;
    chunk.push(ipv4ToInt(line));

    if (chunk.length >= LIMIT) {
      chunk.sort((a, b) => a - b);
      fs.writeFileSync(`chunk_${chunkIndex}.txt`, chunk.join('\n'));
      chunk = [];
      chunkIndex++;
    }
  }

  if (chunk.length > 0) {
    chunk.sort((a, b) => a - b);
    fs.writeFileSync(`chunk_${chunkIndex}.txt`, chunk.join('\n'));
    chunkIndex++;
  }

  console.log('Chunks created:', chunkIndex);
  return chunkIndex;
}

splitIntoChunks('ips.txt');


async function mergeChunks(chunkCount) {
  const iterators = [];
  const current = [];

  for (let i = 0; i < chunkCount; i++) {
    const rl = readline.createInterface({
      input: fs.createReadStream(`chunk_${i}.txt`),
      crlfDelay: Infinity,
    });
    const it = rl[Symbol.asyncIterator]();
    const first = await it.next();
    iterators.push(it);
    current.push(first.done ? null : Number(first.value));
  }

  const writer = fs.createWriteStream('sorted.txt');

  while (true) {
    let minIdx = -1;
    let minVal = 0;

    for (let i = 0; i < current.length; i++) {
      if (current[i] === null) continue;
      if (minIdx === -1 || current[i] < minVal) {
        minVal = current[i];
        minIdx = i;
      }
    }

    if (minIdx === -1) break;

    const ok = writer.write(intToIpv4(minVal) + '\n');
    if (!ok) {
      await new Promise((r) => writer.once('drain', r));
    }

    const next = await iterators[minIdx].next();
    current[minIdx] = next.done ? null : Number(next.value);
  }

  writer.end();

  for (let i = 0; i < chunkCount; i++) {
    fs.unlinkSync(`chunk_${i}.txt`);
  }

  console.log('Done! Saved to sorted.txt');
}

async function main() {
  const count = await splitIntoChunks('ips.txt');
  await mergeChunks(count);
}

main();