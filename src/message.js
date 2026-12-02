async function sendText(sock, jid, text) {
  if (!sock || !jid) throw new Error('sock dan jid wajib diisi');
  return sock.sendMessage(jid, { text });
}

async function sendImage(sock, jid, imageUrl, caption = '') {
  if (!sock || !jid) throw new Error('sock dan jid wajib diisi');
  return sock.sendMessage(jid, {
    image: { url: imageUrl },
    caption
  });
}

async function sendReply(sock, msg, text) {
  if (!sock || !msg) throw new Error('sock dan msg wajib diisi');
  return sock.sendMessage(
    msg.key.remoteJid,
    { text },
    { quoted: msg }
  );
}

module.exports = { sendText, sendImage, sendReply };
