/* ---- Motion pass after Emil Kowalski's rules + new opening/login (demo first: window.ROSHAN_EMIL; live: switch after approval) ----
   frequent things don't perform: pages appear with one short fade instead of cards rising one by one,
   numbers show their value at once (no count-up), bars don't refill on every visit,
   presses answer in 160ms, sheets rise with a drawer curve, the ✓ on save is quick and calm */
const emilOn=()=>!!window.ROSHAN_EMIL||(typeof fOn==='function'?fOn('emil'):true);
if(emilOn()){document.body.classList.add('emil');document.documentElement.classList.add('emil')}
function emilEnter(v){v.classList.remove('emfade');void v.offsetWidth;v.classList.add('emfade')}
