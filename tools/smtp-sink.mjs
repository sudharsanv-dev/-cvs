// Local / CI SMTP capture sink. Never relays mail anywhere: it only stores messages in memory and
// exposes them over HTTP (GET/DELETE /messages, GET /health).
//
// Plain mode (default): no STARTTLS, exactly what local development and the staff journey expect.
// Opt-in STARTTLS mode (for the production-profile smoke journey):
//   SINK_TLS_CERT=/path/cert.pem SINK_TLS_KEY=/path/key.pem   -> STARTTLS is advertised and supported
//   SINK_REQUIRE_TLS=true                                      -> MAIL/RCPT/DATA before STARTTLS get 530
// Use a throwaway self-signed certificate generated at runtime; never commit a private key.
import net from 'node:net';
import tls from 'node:tls';
import http from 'node:http';
import fs from 'node:fs';

const SMTP_PORT = parseInt(process.env.SMTP_PORT || '1025', 10);
const HTTP_PORT = parseInt(process.env.HTTP_PORT || '1026', 10);

const messages = [];
const host = process.env.SINK_HOST || '0.0.0.0';

const TLS_CERT = process.env.SINK_TLS_CERT || '';
const TLS_KEY = process.env.SINK_TLS_KEY || '';
const REQUIRE_TLS = /^(1|true|yes)$/i.test(process.env.SINK_REQUIRE_TLS || '');

if ((TLS_CERT && !TLS_KEY) || (!TLS_CERT && TLS_KEY)) {
  console.error('[SMTP-SINK] SINK_TLS_CERT and SINK_TLS_KEY must be set together.');
  process.exit(2);
}
if (REQUIRE_TLS && !TLS_CERT) {
  console.error('[SMTP-SINK] SINK_REQUIRE_TLS=true needs SINK_TLS_CERT and SINK_TLS_KEY.');
  process.exit(2);
}

const secureContext = TLS_CERT
  ? tls.createSecureContext({ cert: fs.readFileSync(TLS_CERT), key: fs.readFileSync(TLS_KEY), minVersion: 'TLSv1.2' })
  : null;
const TLS_MODE = !secureContext ? 'off' : REQUIRE_TLS ? 'required' : 'offered';

function newMail(secure) {
  return { from: '', to: [], data: '', receivedAt: new Date().toISOString(), ...(secureContext ? { tls: secure } : {}) };
}

// Lightweight Mock SMTP Server
const smtpServer = net.createServer((rawSocket) => {
  let socket = rawSocket;
  let secure = false;
  let tlsProtocol = null;
  let buffer = '';
  let inData = false;
  let currentMail = newMail(false);

  socket.write('220 localhost CVS Test SMTP Sink Ready\r\n');

  function upgradeToTls() {
    // RFC 3207: discard anything the client pipelined before the handshake and forget the session state.
    buffer = '';
    inData = false;
    rawSocket.removeListener('data', onData);
    const tlsSocket = new tls.TLSSocket(rawSocket, { isServer: true, secureContext });
    tlsSocket.on('secure', () => {
      secure = true;
      tlsProtocol = tlsSocket.getProtocol();
      currentMail = newMail(true);
      console.log(`[SMTP-SINK] STARTTLS handshake complete (${tlsProtocol}).`);
    });
    tlsSocket.on('data', onData);
    tlsSocket.on('error', (err) => console.error('[SMTP-SINK] TLS error:', err.message));
    socket = tlsSocket;
  }

  function onData(chunk) {
    buffer += chunk.toString('utf8');

    while (true) {
      if (inData) {
        const endIdx = buffer.indexOf('\r\n.\r\n');
        if (endIdx !== -1) {
          currentMail.data = buffer.substring(0, endIdx);
          buffer = buffer.substring(endIdx + 5);
          if (secure) currentMail.tlsProtocol = tlsProtocol;
          messages.push(currentMail);
          console.log(`[SMTP-SINK] Received message #${messages.length} from <${currentMail.from}> to <${currentMail.to.join(',')}>${secureContext ? ` (tls=${secure})` : ''}`);
          currentMail = newMail(secure);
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

        // Opt-in STARTTLS mode only; plain mode keeps its original replies below.
        if (secureContext) {
          if (upper === 'STARTTLS') {
            if (secure) {
              socket.write('503 5.5.1 TLS already active\r\n');
            } else {
              socket.write('220 2.0.0 Ready to start TLS\r\n');
              upgradeToTls();
              return; // the TLS socket delivers the next (decrypted) commands
            }
            continue;
          }
          if (upper.startsWith('EHLO')) {
            socket.write(secure ? '250-localhost\r\n250-8BITMIME\r\n250 OK\r\n'
                                : '250-localhost\r\n250-8BITMIME\r\n250-STARTTLS\r\n250 OK\r\n');
            continue;
          }
          if (REQUIRE_TLS && !secure && (upper.startsWith('MAIL FROM:') || upper.startsWith('RCPT TO:') || upper === 'DATA')) {
            socket.write('530 5.7.0 Must issue a STARTTLS command first\r\n');
            continue;
          }
        }

        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-localhost\r\n250-8BITMIME\r\n250 OK\r\n');
        } else if (upper.startsWith('MAIL FROM:')) {
          currentMail = { ...newMail(secure), from: line.substring(10).trim() };
          socket.write('250 2.1.0 OK\r\n');
        } else if (upper.startsWith('RCPT TO:')) {
          currentMail.to.push(line.substring(8).trim());
          socket.write('250 2.1.5 OK\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          socket.write('354 Start mail input; end with <CRLF>.<CRLF>\r\n');
        } else if (upper === 'RSET') {
          currentMail = newMail(secure);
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
  }

  rawSocket.on('data', onData);

  rawSocket.on('error', (err) => {
    console.error('[SMTP-SINK] Socket error:', err.message);
  });
});

smtpServer.listen(SMTP_PORT, host, () => {
  console.log(`[SMTP-SINK] SMTP listening on 0.0.0.0:${SMTP_PORT}${secureContext ? ` (STARTTLS ${TLS_MODE})` : ''}`);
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
    res.end(JSON.stringify({ status: 'UP', port: SMTP_PORT, tls: TLS_MODE }));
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
