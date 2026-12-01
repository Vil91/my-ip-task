const fs = require('fs');
const writer = fs.createWriteStream('ips.txt');

function getRndInteger(min, max)  {
return Math.floor(Math.random() * (max - min)) + min;
}
let i = 14000000;
write();

function write() {
  let ok = true;
  do {
    i--;
    let a = getRndInteger(0, 256);
    let b = getRndInteger(0, 256);
    let c = getRndInteger(0, 256);
    let d = getRndInteger(0, 256);
    let ip = a + "." + b + "." + c + "." + d;
    ok = writer.write(ip + "\n");
  } while (i > 0 && ok);

  if (i > 0) {
    writer.once('drain', write);
  } else {
    writer.end();
  }
}