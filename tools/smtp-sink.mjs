import net from 'node:net';
import http from 'node:http';

const SMTP_PORT = parseInt(process.env.SMTP_PORT || '1025', 10);
const HTTP_PORT = parseInt(process.env.HTTP_PORT || '1026', 10);

const messages = [];
const host = process.env.SINK_HOST || '0.0.0.0';

// Lightweight Mock SMTP Server
const smtpServer = net.createServer((socket) => {
  let buffer = '';
  let inData = false;
  let currentMail = { from: '', to: [], data: '', receivedAt: new Date().toISOString() };

  socket.write('220 localhost CVS Test SMTP Sink Ready\r\n');

  socket.on('data', (chunk) => {
    buffer += chunk.toString('utf8');
    
    while (true) {
      if (inData) {
        const endIdx = buffer.indexOf('\r\n.\r\n');
        if (endIdx !== -1) {
          currentMail.data = buffer.substring(0, endIdx);
          buffer = buffer.substring(endIdx + 5);
          messages.push(currentMail);
          console.log(`[SMTP-SINK] Received message #${messages.length} from <${currentMail.from}> to <${currentMail.to.join(',')}>`);
          inData = false;
          socket.write('250 2.0.0 OK: message accepted\r\n');
        } else {
          break; // wait for more data
        }
      } else {
        const lineEnd = buffer.indexOf('\r\n');
        if (lineEnd === -1) break;
        const line = buffer.substring(0, lineEnd);
        buffer = buffer.substring(lineEnd + 2);
        const upper = line.toUpperCase();

        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-localhost\r\n250-8BITMIME\r\n250 OK\r\n');
        } else if (upper.startsWith('MAIL FROM:')) {
          currentMail = { from: line.substring(10).trim(), to: [], data: '', receivedAt: new Date().toISOString() };
          socket.write('250 2.1.0 OK\r\n');
        } else if (upper.startsWith('RCPT TO:')) {
          currentMail.to.push(line.substring(8).trim());
          socket.write('250 2.1.5 OK\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          socket.write('354 Start mail input; end with <CRLF>.<CRLF>\r\n');
        } else if (upper === 'RSET') {
          currentMail = { from: '', to: [], data: '', receivedAt: new Date().toISOString() };
          socket.write('250 2.0.0 OK\r\n');
        } else if (upper === 'NOOP') {
          socket.write('250 2.0.0 OK\r\n');
        } else if (upper === 'QUIT') {
          socket.write('221 2.0.0 Bye\r\n');
          socket.end();
          break;
        } else {
          socket.write('250 2.0.0 OK\r\n');
        }
      }
    }
  });

  socket.on('error', (err) => {
    console.error('[SMTP-SINK] Socket error:', err.message);
  });
});

smtpServer.listen(SMTP_PORT, host, () => {
  console.log(`[SMTP-SINK] SMTP listening on 0.0.0.0:${SMTP_PORT}`);
});

// HTTP API for verification
const httpServer = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  
  if (req.method === 'GET' && url.pathname === '/messages') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ count: messages.length, messages }));
  } else if (req.method === 'DELETE' && url.pathname === '/messages') {
    messages.length = 0;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, count: 0 }));
  } else if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'UP', port: SMTP_PORT }));
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }
});

httpServer.listen(HTTP_PORT, host, () => {
  console.log(`[SMTP-SINK] HTTP API listening on 0.0.0.0:${HTTP_PORT}`);
});

process.on('SIGTERM', () => {
  smtpServer.close();
  httpServer.close();
  process.exit(0);
});
