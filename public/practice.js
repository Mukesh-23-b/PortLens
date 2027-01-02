// Public training pairs are role shortcuts behind the site's private sign-in.
// No one should enter a real password or a personal PIN here.
export const training={
 manager:['4821','Port manager','Plan berths & dispatch trucks'],
 crane:['6314','Crane operator','Report faults & moves'],
 driver:['2076','Truck driver','Collect & deliver cargo'],
 gate:['3517','Gate operator','Check trucks in and out'],
 maintenance:['8245','Maintenance','Update repair status'],
 viewer:['1459','Viewer','Read the shift timeline']
}
export function practiceRole(pair){
 const [user,code,...extra]=String(pair).split(':')
 return !extra.length&&Object.hasOwn(training,user)&&training[user][0]===code?(user==='crane'?'operator':user):null
}
export function practiceLogin(start){
 const section=document.createElement('section')
 section.id='training'
 section.innerHTML=`<form id="practiceForm" autocomplete="off">
   <div class="trainLogo"><img src="/favicon.svg" width="36" alt="">PortLens <span>Training</span></div>
   <h1>Join a demo shift</h1>
   <p>Choose a sample login to fill both fields. This practice shift is separate from your saved terminal.</p>
   <div id="choices">${Object.entries(training).map(([key,[pin,name,desc]])=>`<button type="button" data-id="${key}" title="${desc}"><strong>${name}</strong><small>${key} · ${pin}</small></button>`).join('')}</div>
   <div class="trainFields"><label>Demo username<input autocomplete="off" id="demoName" autocapitalize="none" placeholder="manager" required maxlength="16"></label><label>Demo PIN<input id="demoPin" autocomplete="off" placeholder="4821" inputmode="numeric" type="text" pattern="[0-9]{4}" maxlength="4" required></label></div>
   <p id="trainingError" role="alert"></p>
   <button type="submit" class="join">Enter demo shift →</button>
   <a href="/">Back to my terminal</a></form>`
 document.body.append(section)
 const field=id=>document.getElementById(id)
 const choose=key=>{
  field('demoName').value=key;field('demoPin').value=training[key][0]
  for(const b of section.querySelectorAll('[data-id]'))b.setAttribute('aria-pressed',String(b.dataset.id===key))
 }
 section.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>choose(b.dataset.id))
 choose('manager')
 field('practiceForm').onsubmit=async e=>{
  e.preventDefault()
  const pair=field('demoName').value.trim().toLowerCase()+':'+field('demoPin').value
  const role=practiceRole(pair)
  const err=field('trainingError')
  if(!role){err.textContent='Use a matching sample username and PIN from above.';return}
  const button=section.querySelector('.join');button.disabled=true
  try{await start(role,pair);section.remove()}
  catch{err.textContent='Could not open the training shift. Check your private site sign-in and try again.'}
  finally{button.disabled=false}
 }
}
