(()=>{
  const button=document.querySelector('#financeVisibilityToggle');
  const root=document.documentElement;
  const style=document.createElement('style');
  style.textContent='html.financial-hidden [data-financial-content]{display:none!important}';
  document.head.appendChild(style);

  button.addEventListener('click',()=>{
    const hidden=root.classList.toggle('financial-hidden');
    button.textContent=hidden?'Show financial info':'Hide financial info';
    button.setAttribute('aria-pressed',String(hidden));
  });
})();
