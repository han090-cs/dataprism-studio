(function(){
  if(!/^https?:$/.test(location.protocol))return;
  var dp=null,b=document.getElementById('installBtn');
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;if(b)b.hidden=false;});
  if(b)b.addEventListener('click',function(){if(!dp)return;dp.prompt();dp.userChoice.then(function(){dp=null;b.hidden=true;},function(){});});
  window.addEventListener('appinstalled',function(){if(b)b.hidden=true;});
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){
      navigator.serviceWorker.register('sw.js').then(function(){return navigator.serviceWorker.ready;}).then(function(){
        var f=document.querySelector('.foot');if(f&&!f.dataset.off){f.dataset.off='1';f.textContent+=' Offline mode is ready.';}
      }).catch(function(){});
    });
  }
})();
