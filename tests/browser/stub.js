(function(){
  const cache = new WeakMap();
  function mk(name){
    const store = {};
    const fn = function(){};
    const p = new Proxy(fn, {
      get(t, k){
        if (k === Symbol.toPrimitive) return (h)=> h==='string' ? '[stub '+name+']' : 0;
        if (k === 'then') return undefined;
        if (k === Symbol.iterator) return function*(){};
        if (k in store) return store[k];
        if (k === 'executeWhenReady') return (cb)=>{ setTimeout(cb, 10); };
        if (k === 'runRenderLoop') return (cb)=>{ window.__loop = setInterval(()=>{ try{cb()}catch(e){ const m='loop: '+e.stack; if (!window.__errs.includes(m)) { window.__errs.push(m); setTimeout(()=>{ throw new Error('RENDER LOOP ERROR: '+e.stack); }, 0); } } }, 16); };
        if (k === 'stopRenderLoop') return ()=>clearInterval(window.__loop);
        if (k === 'length') return 0;
        if (k === 'getContext') return ()=>document.createElement('canvas').getContext('2d');
        const c = mk(name+'.'+String(k)); store[k]=c; return c;
      },
      set(t,k,v){ store[k]=v; return true; },
      apply(){ return mk(name+'()'); },
      construct(){ return mk('new '+name); },
      has(){ return true; },
    });
    return p;
  }
  window.__errs = [];
  window.BABYLON = mk('BABYLON');
})();
