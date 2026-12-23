// Sends captions from the operator page to the screen page through a free public
// MQTT broker. Everything is encrypted with the secret in the link, because
// anyone can see traffic on a public broker.
var BROKER = 'wss://broker.emqx.io:8084/mqtt';

async function openRelay(secret, onMessage, onStatus) {
  var enc = new TextEncoder(), dec = new TextDecoder();
  function hash(s) { return crypto.subtle.digest('SHA-256', enc.encode(s)); }
  var key = await crypto.subtle.importKey('raw', await hash('key:' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
  var topic = 'ppcap/' + Array.from(new Uint8Array(await hash('topic:' + secret)).slice(0, 16),
    function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  var ws, ready = false, ping;

  function str(s) { var b = enc.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
  function packet(type, body) {
    var head = [type], n = body.length;
    do { var d = n % 128; n = Math.floor(n / 128); head.push(n ? d | 128 : d); } while (n);
    var out = new Uint8Array(head.length + body.length);
    out.set(head); out.set(body, head.length);
    return out;
  }

  function connect() {
    var buf = new Uint8Array(0);
    ws = new WebSocket(BROKER, 'mqtt');
    ws.binaryType = 'arraybuffer';
    ws.onopen = function () {
      var id = 'ppcap' + Math.random().toString(36).slice(2, 12);
      ws.send(packet(0x10, str('MQTT').concat([4, 2, 0, 60], str(id))));
    };
    ws.onmessage = function (e) {
      var next = new Uint8Array(buf.length + e.data.byteLength);
      next.set(buf); next.set(new Uint8Array(e.data), buf.length); buf = next;
      while (buf.length > 1) {
        var len = 0, mult = 1, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mult; mult *= 128; } while (b & 128 && i < 5);
        if (len > 100000) return ws.close();
        if (buf.length < i + len) return;
        handle(buf[0], buf.slice(i, i + len));
        buf = buf.slice(i + len);
      }
    };
    ws.onclose = function () {
      ready = false; clearInterval(ping); onStatus(false);
      setTimeout(connect, 2000);
    };
  }

  async function handle(type, body) {
    if (type >> 4 === 2) {                      // CONNACK
      if (body[1] !== 0) return ws.close();
      ws.send(packet(0x82, [0, 1].concat(str(topic), [0])));
      ready = true; onStatus(true);
      ping = setInterval(function () { ws.send(new Uint8Array([0xc0, 0])); }, 30000);
    } else if (type >> 4 === 3 && onMessage) {  // PUBLISH
      var data = body.slice(2 + (body[0] << 8 | body[1]));
      try {
        var plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12));
        onMessage(JSON.parse(dec.decode(plain)));
      } catch (err) { /* not ours, or tampered with */ }
    }
  }

  connect();
  var queue = Promise.resolve();
  return {
    send: function (message) {
      queue = queue.then(async function () {
        if (!ready) return;
        var iv = crypto.getRandomValues(new Uint8Array(12));
        var secretData = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(message))));
        ws.send(packet(0x30, str(topic).concat(Array.from(iv), Array.from(secretData))));
      }).catch(function () {});
    }
  };
}
