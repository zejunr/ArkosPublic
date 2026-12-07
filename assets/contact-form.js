// Native POST remains available without JavaScript. No visitor details are saved locally.
document.querySelectorAll('[data-contact-form]').forEach(form=>{
  const button=form.querySelector('button[type="submit"]');
  const status=form.querySelector('[data-contact-status]');
  const label=button.textContent;
  let sending=false;
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(sending || form.dataset.configured!=='true')return;
    if(!form.reportValidity())return;
    const endpoint=form.getAttribute('action');
    if(!/^https:\/\/formspree\.io\/f\/[a-z0-9]+$/i.test(endpoint)){
      status.textContent=form.dataset.error;return;
    }
    sending=true;button.disabled=true;button.textContent=form.dataset.sending;
    form.setAttribute('aria-busy','true');status.textContent='';status.removeAttribute('data-state');
    try{
      const response=await fetch(endpoint,{
        method:'POST',body:new FormData(form),headers:{Accept:'application/json'},
        credentials:'omit',redirect:'error',signal:AbortSignal.timeout(20000)
      });
      const result=await response.json();
      if(!response.ok || result.ok!==true)throw new Error('Submission was not accepted.');
      form.reset();status.textContent=form.dataset.success;status.dataset.state='success';
    }catch{
      status.textContent=form.dataset.error;status.dataset.state='error';
    }finally{
      sending=false;button.disabled=false;button.textContent=label;form.removeAttribute('aria-busy');
    }
  });
});
