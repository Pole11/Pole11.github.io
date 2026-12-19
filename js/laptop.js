import { CFG, fill, fullName, linkify, esc } from './util.js';

const $ = id => document.getElementById(id);

// Simple keyword-matching "LLM". Picks the rule with the longest matching keyword.
export function answer(question) {
  const q = ' ' + question.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ') + ' ';
  let best = null, bestLen = 0;
  for (const rule of CFG.chat?.qa || []) {
    for (const k of rule.keywords) {
      const kk = k.toLowerCase();
      const hit = kk.length <= 3 ? q.includes(' ' + kk + ' ') : q.includes(kk);
      if (hit && kk.length > bestLen) { best = rule; bestLen = kk.length; }
    }
  }
  return fill(best ? best.answer : CFG.chat?.fallback || "I don't know.");
}

export function createLaptop({ onMessages, onOpen, onClose }) {
  const log = $('chat-log');
  const messages = [];
  const bot = CFG.chat?.botName || 'Assistant';

  function add(from, text) {
    messages.push({ from, text });
    const d = document.createElement('div');
    d.className = 'msg ' + from;
    d.innerHTML = `<span class="who">${from === 'user' ? 'You' : esc(bot)}</span>${linkify(text)}`;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    onMessages?.(messages);
    return d;
  }

  function botReply(text) {
    const d = add('bot', '…');
    const full = text; let i = 0;
    const span = d.lastChild;
    const iv = setInterval(() => {
      i += 3;
      span.textContent = full.slice(0, i);
      log.scrollTop = log.scrollHeight;
      if (i >= full.length) {
        clearInterval(iv);
        d.innerHTML = `<span class="who">${esc(bot)}</span>${linkify(full)}`;
        messages[messages.length - 1].text = full;
        onMessages?.(messages);
      }
    }, 20);
  }

  function ask(q) {
    q = q.trim(); if (!q) return;
    add('user', q);
    setTimeout(() => botReply(answer(q)), 350);
  }

  add('bot', fill(CFG.chat?.greeting || 'Hi!'));

  const sug = $('chat-suggestions');
  for (const s of CFG.chat?.suggestions || []) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = s;
    b.onclick = () => ask(s);
    sug.appendChild(b);
  }
  $('chat-form').onsubmit = e => { e.preventDefault(); ask($('chat-input').value); $('chat-input').value = ''; };

  // apps
  document.querySelectorAll('.app-tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.app-tab').forEach(x => x.classList.toggle('active', x === t));
    $('app-chat').hidden = t.dataset.app !== 'chat';
    $('app-mail').hidden = t.dataset.app !== 'mail';
  });

  // mail: no server, so compose a mailto: link for the visitor's own mail app
  $('mail-to').value = `${fullName()} <${CFG.me?.email || ''}>`;
  $('mail-form').onsubmit = e => {
    e.preventDefault();
    const subject = $('mail-subject').value;
    const body = `${$('mail-body').value}\n\n— ${$('mail-name').value}\n(sent from your brain website)`;
    location.href = `mailto:${encodeURIComponent(CFG.me?.email || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const clock = () => { $('os-clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
  clock(); setInterval(clock, 30000);

  return {
    messages,
    open() {
      $('laptop').hidden = false; onOpen?.();
      if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => $('chat-input').focus(), 50);
    },
    close() { $('laptop').hidden = true; onClose?.(); }
  };
}
