// Illustrated exercise figures: poses are joint coordinates in a 100x100 box; two poses are blended to animate.
// order: head, neck, hip, L elbow, L hand, R elbow, R hand, L knee, L foot, R knee, R foot (x,y each). L = far side (green), R = near side (lime)
const P=(...a)=>a
const EX={
pushups:{n:'Push-ups',u:'پش اپس',m:'Chest, arms',a:P(78,47,68,52,36,64,68,69,68,86,68,69,68,86,23,75,10,86,23,75,10,86),b:P(78,72,68,74,38,79,56,80,68,86,56,80,68,86,24,83,10,86,24,83,10,86)},
squats:{n:'Squats',u:'اسکواٹس',m:'Legs, glutes',a:P(50,15,50,27,50,54,56,38,66,38,56,38,66,38,48,73,47,91,52,73,53,91),b:P(46,30,44,42,30,66,56,50,70,44,56,50,70,44,56,66,44,90,58,68,50,90)},
lunges:{n:'Lunges',u:'لنجز',m:'Legs, glutes',a:P(50,15,50,27,50,54,47,40,52,52,47,40,52,52,48,73,47,91,52,73,53,91),b:P(50,28,50,40,50,66,47,53,52,64,47,53,52,64,36,80,26,91,66,68,64,91)},
plank:{n:'Plank',u:'پلینک',m:'Core',a:P(76,56,66,60,36,66,66,84,78,84,66,84,78,84,23,77,10,86,23,77,10,86),b:P(76,54,66,58,36,62,66,84,78,84,66,84,78,84,23,74,10,86,23,74,10,86)},
jacks:{n:'Jumping jacks',u:'جمپنگ جیکس',m:'Full body cardio',a:P(50,15,50,27,50,54,42,40,40,53,58,40,60,53,46,73,45,91,54,73,55,91),b:P(50,12,50,24,50,50,38,16,30,4,62,16,70,4,38,70,30,91,62,70,70,91)},
crunches:{n:'Crunches',u:'کرنچز',m:'Abs',a:P(10,80,20,84,46,84,16,74,12,80,16,74,12,80,58,66,66,84,60,66,68,84),b:P(30,56,36,68,46,84,28,62,22,56,28,62,22,56,58,66,66,84,60,66,68,84)},
curls:{n:'Bicep curls',u:'بائسپ کرلز',m:'Arms',a:P(50,15,50,27,50,54,48,40,48,54,52,40,52,54,48,73,47,91,52,73,53,91),b:P(50,15,50,27,50,54,48,40,60,30,52,40,62,32,48,73,47,91,52,73,53,91)},
press:{n:'Shoulder press',u:'شولڈر پریس',m:'Shoulders',a:P(50,15,50,27,50,54,42,38,44,24,58,38,56,24,48,73,47,91,52,73,53,91),b:P(50,15,50,27,50,54,42,14,44,2,58,14,56,2,48,73,47,91,52,73,53,91)},
climbers:{n:'Mountain climbers',u:'ماؤنٹین کلائمبرز',m:'Core, cardio',a:P(78,47,68,52,38,62,68,69,68,86,68,69,68,86,24,74,10,86,56,64,50,80),b:P(78,47,68,52,38,62,68,69,68,86,68,69,68,86,56,64,50,80,24,74,10,86)},
bridge:{n:'Glute bridge',u:'گلوٹ برج',m:'Glutes, hamstrings',a:P(10,82,20,84,44,84,30,86,42,86,30,86,42,86,58,66,66,84,60,66,68,84),b:P(10,82,22,84,48,64,32,86,44,86,32,86,44,86,62,64,66,86,64,66,68,86)},
jog:{n:'Jogging',u:'جاگنگ',m:'Cardio',a:P(54,16,52,28,50,54,42,40,36,50,60,40,66,30,42,72,30,80,62,64,56,78),b:P(54,16,52,28,50,54,60,40,66,30,42,40,36,50,62,64,56,78,42,72,30,80)}
}
const SEG=[[1,2,'t'],[1,3,'l'],[3,4,'l'],[1,5,'r'],[5,6,'r'],[2,7,'l'],[7,8,'l'],[2,9,'r'],[9,10,'r']]
const REDUCE=matchMedia('(prefers-reduced-motion:reduce)').matches
function figSvg(id,cls=''){
  const e=EX[id];if(!e)return ''
  const l=e.a.length,g=(s,c,w)=>`<line data-s="${s[0]},${s[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`
  return `<svg class="fig ${cls}" data-fig="${id}" viewBox="0 0 100 100" aria-hidden="true"><line x1="4" x2="96" y1="93" y2="93" stroke="currentColor" opacity=".18" stroke-width="2" stroke-linecap="round"/>
  ${SEG.filter(s=>s[2]==='l').map(s=>g(s,'var(--fg2)',7)).join('')}${g(SEG[0],'var(--fg1)',9)}${SEG.filter(s=>s[2]==='r').map(s=>g(s,'var(--fg1)',7)).join('')}<circle data-h="1" r="9" fill="var(--fg1)"/></svg>`
}
function poseAt(id,k){const e=EX[id];return e.a.map((v,i)=>v+(e.b[i]-v)*k)}
function applyPose(svg,k){
  const p=poseAt(svg.dataset.fig,k),pt=i=>[p[i*2],p[i*2+1]]
  svg.querySelectorAll('line[data-s]').forEach(el=>{const [a,b]=el.dataset.s.split(',').map(Number),A=pt(a),B=pt(b);el.setAttribute('x1',A[0]);el.setAttribute('y1',A[1]);el.setAttribute('x2',B[0]);el.setAttribute('y2',B[1])})
  const h=svg.querySelector('circle[data-h]'),H=pt(0);h.setAttribute('cx',H[0]);h.setAttribute('cy',H[1])
}
function animateFigs(ts){
  const k=REDUCE?0:(1-Math.cos((ts||0)/520))/2
  document.querySelectorAll('svg.fig').forEach(s=>applyPose(s,k))
  requestAnimationFrame(animateFigs)
}
requestAnimationFrame(animateFigs)
