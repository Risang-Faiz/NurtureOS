/**
 * The first few lines of JavaScript on a public page (inlined in <head> by the
 * root layout, so it runs before anything is painted).
 *
 * It closes the clouds: <html data-arriving="wait">. The clouds themselves are
 * the page-transition overlay, already in the HTML (CloudSliceTransition), so
 * they show without React or WebGL. It also holds what must work even if the
 * rest of the site never loads:
 *
 *   wait  → covered, scroll and Tab are held
 *   ready → still covered, page released, the words fade
 *   open  → the strips slide away (CSS, globals.css), entrances start
 *   (gone)→ done, never comes back during this visit
 *
 * open() is called by effects/Arrival.tsx when everything is prepared, or by
 * the timer here after MAX_MS, whichever comes first. No JavaScript at all: the
 * attribute is never set, so the page simply shows without clouds.
 */
export const ARRIVAL_MIN_MS = 1000;
const MAX_MS = 5000;
const READY_MS = 280;
/** A little longer than the strips' leave animation in globals.css. */
const LEAVE_MS = 1250;

/** No arrival behind these addresses: owner pages and dev tools. */
const SKIP = "^/(admin|login|preview|tokens)(/|$)";

export const ARRIVAL_SCRIPT = `(function(){
var d=document.documentElement,w=window;
if(new RegExp(${JSON.stringify(SKIP)}).test(location.pathname))return;
var t0=performance.now(),going=false;
var keys={Tab:1," ":1,ArrowUp:1,ArrowDown:1,PageUp:1,PageDown:1,Home:1,End:1};
function hold(e){
  if(e.type==="keydown"&&(!keys[e.key]||e.ctrlKey||e.metaKey||e.altKey))return;
  if(e.type==="wheel"&&e.ctrlKey)return;
  if(e.cancelable)e.preventDefault();
  e.stopImmediatePropagation();
}
var held=["wheel","touchmove","keydown"],o={capture:true,passive:false};
held.forEach(function(n){w.addEventListener(n,hold,o)});
function say(s){d.setAttribute("data-arriving",s);w.dispatchEvent(new Event("arrival:"+s))}
function open(){
  if(going)return;
  going=true;
  clearTimeout(cap);
  held.forEach(function(n){w.removeEventListener(n,hold,o)});
  say("ready");
  setTimeout(function(){
    say("open");
    setTimeout(function(){d.removeAttribute("data-arriving")},${LEAVE_MS});
  },${READY_MS});
}
var cap=setTimeout(open,${MAX_MS});
w.__arrival={since:t0,open:open};
d.setAttribute("data-arriving","wait");
})()`;
