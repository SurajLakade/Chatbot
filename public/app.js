const form = document.querySelector('#chat-form');
const promptInput = document.querySelector('#prompt');
const messagesElement = document.querySelector('#messages');
const welcome = document.querySelector('#welcome');
const sendButton = document.querySelector('#send-button');
const conversation = document.querySelector('#conversation');
const sidebar = document.querySelector('#sidebar');
let history = [];
let busy = false;

function addMessage(role, content, options = {}) {
  const row = document.createElement('article');
  row.className = `message ${role}${options.error ? ' error' : ''}`;
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? 'Y' : '✳';
  avatar.setAttribute('aria-hidden', 'true');
  const text = document.createElement('div');
  text.className = 'message-body';
  text.textContent = content;
  row.append(avatar, text);
  messagesElement.append(row);
  conversation.scrollTop = conversation.scrollHeight;
  return row;
}

function resetChat() {
  history = [];
  messagesElement.replaceChildren();
  welcome.hidden = false;
  promptInput.focus();
  sidebar.classList.remove('open');
}

async function sendMessage(text) {
  const content = text.trim();
  if (!content || busy) return;
  busy = true;
  welcome.hidden = true;
  history.push({ role: 'user', content });
  addMessage('user', content);
  promptInput.value = '';
  promptInput.style.height = 'auto';
  sendButton.disabled = true;
  const pending = addMessage('assistant', 'Thinking…');
  pending.querySelector('.message-body').classList.add('typing');

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: history })
    });
    const result = await response.json();
    pending.remove();
    if (!response.ok) {
      // Failed turns are removed from context so a retry starts from the last completed answer.
      history.pop();
      addMessage('assistant', result.error || `Request failed (${response.status}).`, { error: true });
    } else {
      history.push({ role: 'assistant', content: result.answer });
      addMessage('assistant', result.answer);
      document.querySelector('#model-name').textContent = result.model || 'LLM assistant';
    }
  } catch {
    pending.remove();
    history.pop();
    addMessage('assistant', 'Could not reach the chatbot server. Check that it is running and try again.', { error: true });
  } finally {
    busy = false;
    sendButton.disabled = false;
    promptInput.focus();
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  sendMessage(promptInput.value);
});
promptInput.addEventListener('input', () => {
  promptInput.style.height = 'auto';
  promptInput.style.height = `${Math.min(promptInput.scrollHeight, 180)}px`;
});
promptInput.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});
document.querySelector('#new-chat').addEventListener('click', resetChat);
document.querySelector('#clear-chat').addEventListener('click', resetChat);
document.querySelector('#mobile-menu').addEventListener('click', () => sidebar.classList.toggle('open'));
document.querySelectorAll('.suggestion').forEach(button => {
  button.addEventListener('click', () => sendMessage(button.dataset.prompt));
});
