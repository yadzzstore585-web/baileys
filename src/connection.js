const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} = require('@whiskeysockets/baileys');
const P = require('pino');

class JiadBaileys {
  constructor(options = {}) {
    this.sessionPath = options.sessionPath || 'jiad_auth';
    // Parameter phoneNumber untuk Pairing Code
    this.phoneNumber = options.phoneNumber || null; 
    this.logger = P({ level: options.logLevel || 'silent' });
    this.sock = null;
    this.handlers = {
      qr: null,
      pairingCode: null,
      connected: null,
      disconnected: null,
      message: null
    };
  }

  on(event, callback) {
    if (this.handlers.hasOwnProperty(event)) {
      this.handlers[event] = callback;
    }
    return this;
  }

  async start() {
    const { state, saveCreds } = await useMultiFileAuthState(this.sessionPath);
    const { version } = await fetchLatestBaileysVersion();

    this.sock = makeWASocket({
      version,
      auth: state,
      logger: this.logger,
      // Matikan QR di terminal jika menggunakan pairing code
      printQRInTerminal: !this.phoneNumber, 
      browser: ['JiadBaileys', 'Chrome', '1.0.0']
    });

    this.sock.ev.on('creds.update', saveCreds);

    this.sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr && this.handlers.qr) this.handlers.qr(qr);

      if (connection === 'open') {
        if (this.handlers.connected) this.handlers.connected(this.sock);
      }

      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode;
        const shouldReconnect = code !== DisconnectReason.loggedOut;
        if (this.handlers.disconnected) this.handlers.disconnected(code);
        if (shouldReconnect) {
          console.log('[JiadBaileys] Reconnecting...');
          this.start();
        } else {
          console.log('[JiadBaileys] Logged out. Hapus folder session untuk login ulang.');
        }
      }
    });

    // Logika meminta Pairing Code
    if (this.phoneNumber && !this.sock.authState.creds.registered) {
      setTimeout(async () => {
        try {
          let cleanNumber = this.phoneNumber.replace(/[^0-9]/g, '');
          const code = await this.sock.requestPairingCode(cleanNumber);
          if (this.handlers.pairingCode) {
            this.handlers.pairingCode(code);
          } else {
            console.log(`\n[PAIRING CODE ANDA]: ${code}\n`);
          }
        } catch (err) {
          console.error('Gagal mendapatkan pairing code:', err.message);
        }
      }, 3000);
    }

    this.sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (type !== 'notify') return;
      for (const msg of messages) {
        if (!msg.message || msg.key.fromMe) continue;
        if (this.handlers.message) {
          await this.handlers.message(this.sock, msg);
        }
      }
    });

    return this.sock;
  }

  async stop() {
    if (this.sock) {
      await this.sock.logout().catch(() => {});
      this.sock = null;
    }
  }
}

module.exports = { JiadBaileys };
