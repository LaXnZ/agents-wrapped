for (const b of document.querySelectorAll('.copy')) b.addEventListener('click', async () => {
  const say = b.querySelector('span'), code = b.parentNode.querySelector('code');
  try { await navigator.clipboard.writeText(code.innerText.trim()); say.textContent = 'Copied'; } catch { getSelection().selectAllChildren(code); say.textContent = 'Press copy'; }
  setTimeout(() => (say.textContent = 'Copy'), 1800);
});
