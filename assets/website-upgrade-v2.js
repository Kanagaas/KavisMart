/* KavisMart Website Upgrade V2 — safe progressive enhancements */
(function(){
  'use strict';
  document.documentElement.classList.add('km-upgrade-v2');
  // Add external-link safety without changing destinations or navigation semantics.
  document.querySelectorAll('a[target="_blank"]').forEach(function(a){
    var rel=(a.getAttribute('rel')||'').split(/\s+/).filter(Boolean);
    ['noopener','noreferrer'].forEach(function(x){if(!rel.includes(x))rel.push(x)});
    a.setAttribute('rel',rel.join(' '));
  });
  // Focus the main content when skip link is activated; main remains accessible.
  var main=document.querySelector('main');
  if(main&&!main.hasAttribute('tabindex'))main.setAttribute('tabindex','-1');
  // Keep year display current where a year node exists.
  var year=document.getElementById('year');
  if(year)year.textContent=String(new Date().getFullYear());
})();
