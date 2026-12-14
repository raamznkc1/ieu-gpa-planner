// E2E için küçük SMTP alıcısı: uygulamanın gönderdiği e-postalar bellekte tutulur ve
// GET /?to=<adres> ile okunur (CI'daki e2e işinde Mailpit yok). Hiçbir e-posta dışarı çıkmaz.
import { createServer as createHttp } from 'node:http';
import { createServer as createSmtp } from 'node:net';

const SMTP_PORT = Number(process.env.SMTP_PORT ?? 2525);
const HTTP_PORT = Number(process.env.HTTP_PORT ?? 2580);
const messages = [];

createSmtp((socket) => {
  let buffer = '';
  let to = '';
  let data = null;
  socket.setEncoding('utf8');
  socket.on('error', () => {});
  socket.write('220 sink\r\n');
  socket.on('data', (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\r\n')) >= 0) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (data !== null) {
        if (line === '.') {
          messages.push({ to, raw: data });
          data = null;
          socket.write('250 ok\r\n');
        } else {
          data += `${line}\n`;
        }
        continue;
      }
      const command = line.slice(0, 4).toUpperCase();
      if (command === 'DATA') {
        data = '';
        socket.write('354 go\r\n');
      } else if (command === 'QUIT') {
        socket.end('221 bye\r\n');
      } else {
        if (command === 'RCPT') to = /<(.*)>/.exec(line)?.[1] ?? '';
        socket.write('250 ok\r\n');
      }
    }
  });
}).listen(SMTP_PORT);

createHttp((request, response) => {
  const to = new URL(request.url, 'http://localhost').searchParams.get('to');
  response.setHeader('Content-Type', 'application/json');
  response.end(JSON.stringify(messages.filter((m) => !to || m.to === to)));
}).listen(HTTP_PORT);
