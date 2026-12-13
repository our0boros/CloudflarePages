const button = document.querySelector('.research-copy');
if (button && navigator.clipboard) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(document.querySelector('.research-citation pre').textContent);
      button.textContent = 'BibTeX copied';
    } catch {
      button.textContent = 'Copy unavailable; select the text below';
    }
  });
}
