function formatJid(number) {
  if (!number) return null;
  let n = String(number).replace(/[^0-9]/g, '');
  if (n.startsWith('0')) n = '62' + n.slice(1);
  if (!n.endsWith('@s.whatsapp.net')) n = n + '@s.whatsapp.net';
  return n;
}

function isGroup(jid) {
  return typeof jid === 'string' && jid.endsWith('@g.us');
}

function getText(msg) {
  const m = msg?.message;
  if (!m) return null;
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    null
  );
}

module.exports = { formatJid, isGroup, getText };
