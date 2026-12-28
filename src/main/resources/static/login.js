const alertBox = document.querySelector('[role=alert]');
if (location.search.includes('error')) alertBox.textContent = 'Check your username and password or contact your manager.';
fetch('/api/csrf').then(r=>r.json()).then(data=>{
  document.querySelector('[name=_csrf]').value = data.token;
  document.querySelector('button').disabled = false;
}).catch(()=>alertBox.textContent='Could not connect. Refresh to try again.');
