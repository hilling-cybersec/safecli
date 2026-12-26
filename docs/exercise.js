const repo = "https://github.com/hilling-cybersec/safecli/blob/main/"
const cases = [
  {
    image: "field-receipt", alt: "Illustrative receipt. Glendale was selected. A Gilroy menu opened. The page returned 200 OK.",
    name: "The order button", title: "Which claim would you sign off on?",
    prompt: "A visitor chose Glendale. The menu opened in Gilroy. No one placed an order.",
    options: ["The customer paid the wrong store.", "The link opened a different branch.", "The order would ship from Glendale."],
    correct: 1, answer: "The link opened a different branch.",
    why: "All 279 location pages in the study loaded. Five marketplace links led to another branch. A menu address tells us where the link landed. Only an order record could tell us who received a payment.",
    source: "wrong-store.md"
  },
  {
    image: "link", alt: "Two notes showing example.com as plain text and https://example.com as a link under Markdown-it 15.1.1 with default linkify.",
    name: "The message", title: "What changed before the click?",
    prompt: "A template comparison preserved the full HTTPS link in five settings. One left the bare domain as plain text.",
    options: ["The website went offline.", "Readers stopped opening the email.", "The renderer changed how it linked the text."],
    correct: 2, answer: "The renderer changed the link.",
    why: "The comparison ran locally. It never visited the destination or measured traffic. Write the complete HTTPS address, then inspect a test message in the receiving app.",
    source: "link-format.md"
  },
  {
    image: "login", alt: "A 14:29 UTC check verified DNS and website entry. Published sign-in needs review.",
    name: "The release", title: "Does this clear the new release?",
    prompt: "The report is from 14:29 UTC. Your deploy finished at 14:35 UTC. A teammate asks if login works now.",
    options: ["The report predates the deploy. Recheck first.", "Yes. The site was reachable.", "No. Review means login failed."],
    correct: 0, answer: "This report is six minutes too early.",
    why: "Repeat the public check after the deploy and respect any cooldown. Even a fresh result that finds a login link leaves a private step open. The sign-in owner can test access to a protected page.",
    source: "terminal.md"
  }
]
const exercise = document.querySelector("#exercise")
let current = 0, score = 0
const figure = (name,alt) => '<figure class="'+(name==="login"||name==="field-map"?"light":"")+'"><img width="1254" height="1254" src="'+name+'.png" alt="'+alt+'"></figure>'
function render(focus=false) {
  const c = cases[current]
  const options = c.options.map((a,i)=>'<button type="button" class="choice"><span class="number">'+String.fromCharCode(65+i)+'</span><span>'+a+'</span></button>').join("")
  exercise.innerHTML = figure(c.image,c.alt)+'<article><div class="label">0'+(current+1)+' / 03 &nbsp; '+c.name+'</div><h1 tabindex="-1">'+c.title+'</h1><p>'+c.prompt+'</p><div id="options">'+options+'</div></article>'
  exercise.querySelectorAll(".choice").forEach((button,index)=>button.onclick=()=>answer(c,index))
  if(focus) resetFocus()
}
function resetFocus(){
  window.scrollTo(0,0)
  exercise.querySelector("h1").focus({preventScroll:true})
}
function answer(c,index){
  const ok = index === c.correct
  if(ok) score++
  const box=document.querySelector("#options")
  box.className="result"
  box.innerHTML='<div class="tag">'+(ok?"Correct":"Look again")+'</div><h2 tabindex="-1">'+c.answer+'</h2><p>'+c.why+'</p><div class="actions"><button class="next" type="button">'+(current===2?"See your score":"Next case")+' →</button><a class="cite" href="'+repo+c.source+'" target="_blank" rel="noopener">Read the evidence ↗</a></div>'
  box.querySelector(".next").onclick=()=>{current++;if(current===cases.length) finish();else render(true)}
  box.querySelector("h2").focus({preventScroll:true})
  if(box.getBoundingClientRect().bottom>window.innerHeight) box.scrollIntoView({block:"nearest"})
}
function finish(){
  exercise.innerHTML=figure("field-map","Schematic map from the field study showing Glendale to Gilroy.")+'<article><div class="label">Field notes · Results</div><h1 tabindex="-1">'+score+' of 3 correct.</h1><p>Keep these questions for your next release.</p><ol><li>Did the visitor reach the intended place?</li><li>Did the message preserve the link?</li><li>Was the check newer than the deploy?</li></ol><div class="actions"><a class="next" href="https://safecli.org/?utm_source=github_pages&amp;utm_medium=exercise&amp;utm_campaign=release_time&amp;utm_content=finish#check">Check your site ↗</a><button type="button" class="again" id="share">Copy challenge link</button><button type="button" class="again" id="again">Try again</button></div><p class="caption" role="status" id="status"></p><p class="caption">Enter a public hostname you manage on SafeCLI.org. Your answers stay in this tab.</p></article>'
  document.querySelector("#again").onclick=()=>{current=0;score=0;render(true)}
  document.querySelector("#share").onclick=async()=>{
    const msg="I got "+score+"/3 on SafeCLI.org’s website field test. What did the click prove? https://hilling-cybersec.github.io/safecli/"
    const status=document.querySelector("#status")
    try{await navigator.clipboard.writeText(msg);status.textContent="Challenge copied."}
    catch{status.textContent=msg}
  }
  resetFocus()
}
render()
