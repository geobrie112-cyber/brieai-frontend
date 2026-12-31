// Each pair is a formula and several wordings in operand order.
// The formulas are functions in trusted code. No dataset or model code is evaluated.
export const tasks={
current:['Use Ohm’s law to find current','A',(a,b)=>a/b,'a ÷ b','Find current with a V and b ohms|What current flows at a volts through b ohms|A supply of a V feeds b ohms. Find the current|Calculate amperes for a V across b ohms'],
voltage:['Multiply current by resistance','V',(a,b)=>a*b,'a × b','Find voltage with a A and b ohms|What voltage produces a amperes through b ohms|Calculate volts for a amps across b ohms|A current of a A flows through b ohms. Find voltage'],
resistance:['Divide voltage by current','Ω',(a,b)=>a/b,'a ÷ b','Find resistance with a V and b A|At a V what resistance draws b A|Calculate ohms for a volts and b amps|A resistor has a V across it and b A through it. Find resistance'],
power:['Multiply DC voltage by current','W',(a,b)=>a*b,'a × b','Find power with a V and b A|What is the DC power at a volts and b amps|A load runs at a V drawing b A. Find power|Calculate watts for a V and b A'],
heating:['Square the current and multiply by resistance','W',(a,b)=>a*a*b,'a² × b','Find power dissipated by a A through b ohms|What heating power comes from a amps and b ohms|Calculate watts from a A and b ohms'],
parallel:['Divide the product by the sum','Ω',(a,b)=>a*b/(a+b),'(a × b) ÷ (a + b)','Find parallel resistance for a ohms and b ohms|What is the resistance of a ohms and b ohms in parallel|Combine a ohms and b ohms in parallel'],
series:['Add the series resistances','Ω',(a,b)=>a+b,'a + b','Find series resistance for a ohms and b ohms|What is the resistance of a ohms and b ohms in series|Combine a ohms and b ohms in series'],
seriescurrent:['Add resistances then divide supply voltage by their sum','A',(a,b,c)=>a/(b+c),'a ÷ (b + c)','Find current at a V with b ohms and c ohms in series|A battery at a V supplies b ohms and c ohms in series. What current flows|Calculate series current for a volts and resistors of b ohms and c ohms'],
divider:['Use the lower resistance fraction of supply voltage','V',(a,b,c)=>a*c/(b+c),'a × c ÷ (b + c)','Find unloaded divider output for a V with top b ohms and bottom c ohms|Calculate voltage divider output with a V and upper b ohms and lower c ohms'],
transformer:['Multiply primary voltage by the secondary to primary turns ratio','V',(a,b,c)=>a*c/b,'a × c ÷ b','Ideal transformer with a V input and b primary turns and c secondary turns. Find output voltage|Find secondary voltage of an ideal transformer with a V primary and b to c turns'],
charge:['Multiply current by elapsed time','C',(a,b)=>a*b,'a × b','Find charge for a A over b seconds|How much charge flows at a amps for b seconds|Calculate coulombs from a A for b s'],
energy:['Multiply power by time','J',(a,b)=>a*b,'a × b','Find energy from a W for b seconds|How many joules does a watts use over b seconds|Calculate energy in joules for a W over b s'],
bill:['Multiply kilowatts by hours and unit price','K',(a,b,c)=>a*b*c,'a × b × c','What does a kW for b hours cost at c kwacha per kWh|Calculate electricity cost for a kW over b hours at c kwacha per kWh'],
speed:['Divide distance by time','km/h',(a,b)=>a/b,'a ÷ b','Find average speed for a km in b hours|How fast is the trip of a kilometres over b hours|Calculate speed in km per hour for a km in b hours'],
distance:['Multiply speed by time','km',(a,b)=>a*b,'a × b','Find distance at a km/h for b hours|How far at a kilometres per hour for b hours|Calculate distance for a km per hour over b hours'],
acceleration:['Divide change in velocity by time','m/s²',(a,b,c)=>(b-a)/c,'(b − a) ÷ c','Find acceleration from a m/s to b m/s in c seconds|Calculate average acceleration if velocity changes from a m/s to b m/s over c s'],
force:['Multiply mass by acceleration','N',(a,b)=>a*b,'a × b','Find force for a kg at b m/s²|What net force accelerates a kg at b m/s²|Calculate force from mass a kg and acceleration b m/s²'],
kinetic:['Multiply half the mass by speed squared','J',(a,b)=>a*b*b/2,'a × b² ÷ 2','Find kinetic energy for a kg moving at b m/s|Calculate kinetic energy of mass a kg at b m/s'],
density:['Divide mass by volume','kg/m³',(a,b)=>a/b,'a ÷ b','Find density for a kg in b m³|What density has mass a kg and volume b cubic metres|Calculate density from a kg and b m³'],
pressure:['Divide normal force by area','Pa',(a,b)=>a/b,'a ÷ b','Find pressure for a N on b m²|Calculate pressure for a newtons over b square metres|What pressure results from a N over b m²'],
work:['Multiply the parallel force by displacement','J',(a,b)=>a*b,'a × b','Find work for a N moving b m along the force|Calculate work done by a newtons over b metres in the same direction'],
heat:['Multiply mass by specific heat and temperature rise','J',(a,b,c)=>a*b*c,'a × b × c','Find heat for a kg with specific heat b J/kg/K and rise c K|Calculate heat added to a kg with heat capacity per kg b J/kg/K for the rise of c K'],
rectangle:['Multiply length by width','m²',(a,b)=>a*b,'a × b','Find area of the rectangle a m by b m|What is the rectangle area for length a m and width b m|Calculate rectangular area with sides a m and b m'],
perimeter:['Double the sum of both dimensions','m',(a,b)=>2*(a+b),'2 × (a + b)','Find perimeter of the rectangle a m by b m|What is the rectangle perimeter for length a m and width b m|Calculate perimeter for the rectangle with sides a m and b m'],
triangle:['Multiply base by perpendicular height and halve','m²',(a,b)=>a*b/2,'a × b ÷ 2','Find triangle area for base a m and height b m|Calculate area of the triangle with base a m and height b m'],
hypotenuse:['Take the square root of the sum of squares','m',(a,b)=>Math.hypot(a,b),'√(a² + b²)','Find hypotenuse with legs a m and b m|What is the hypotenuse of the right triangle with legs a m and b m'],
mean:['Add the values then divide by three','',(a,b,c)=>(a+b+c)/3,'(a + b + c) ÷ 3','Find the mean of a, b and c|What is the average of a, b and c|Calculate the arithmetic mean for a b c'],
percent:['Multiply the rate by the base and divide by one hundred','',(a,b)=>a*b/100,'a × b ÷ 100','What is a% of b|Calculate a percent of b|Find a per cent of b'],
discount:['Subtract the discount from the original price','K',(a,b)=>a*(100-b)/100,'a × (100 − b) ÷ 100','Find final price for a kwacha with b% discount|What do I pay for a kwacha after b percent off|Calculate the sale price of a kwacha discounted by b%'],
increase:['Add the percentage increase to the original','',(a,b)=>a*(100+b)/100,'a × (100 + b) ÷ 100','Increase a by b%|What is a after b percent increase|Raise a by b percent'],
balance:['Subtract both expenses from the starting balance','K',(a,b,c)=>a-b-c,'a − b − c','I have a kwacha and spend b then c. How much is left|Calculate balance from a kwacha after spending b and c kwacha'],
boxes:['Multiply the number of boxes by the count in each','pens',(a,b)=>a*b,'a × b','I have a boxes with b pens each. How many pens in total|How many pens in a boxes of b pens each|Find the total number of pens for a boxes with b pens per box'],
remaining:['Multiply first then subtract the number sold','pens',(a,b,c)=>a*b-c,'a × b − c','I have a boxes of b pens each and sell c pens. How many remain|How many pens are left from a boxes of b pens after selling c pens'],
share:['Divide the total equally among the people','K',(a,b)=>a/b,'a ÷ b','Share a kwacha equally among b people|How much each when a kwacha is split between b people|Divide a kwacha equally between b friends'],
linear:['Subtract the constant and divide by the coefficient','',(a,b,c)=>(c-b)/a,'(c − b) ÷ a','Solve a x + b = c|Find x if a x + b = c|What is x in a x + b = c'],
slope:['Divide vertical change by horizontal change','',(a,b,c,d)=>(d-b)/(c-a),'(d − b) ÷ (c − a)','Find the slope through (a,b) and (c,d)|Calculate gradient between (a,b) and (c,d)'],
sequence:['Add one fewer than the term number times the common difference','',(a,b,c)=>a+(c-1)*b,'a + (c − 1) × b','Arithmetic sequence starts at a with difference b. Find term c|Find the arithmetic progression term with first value a and step b at position c'],
integral:['Use the difference of squares and divide by two','',(a,b)=>(b*b-a*a)/2,'(b² − a²) ÷ 2','Integrate x from a to b|Find the definite integral of x dx from a to b'],
derivative:['Apply the power rule then substitute the point','',(a,b)=>2*a*b,'2 × a × b','Find the derivative of a x² at x = b|Differentiate a x² and evaluate at b'],
bytes:['Multiply kibibytes by one thousand twenty four','bytes',(a)=>a*1024,'a × 1024','Convert a KiB to bytes|How many bytes in a kibibytes']
};
const numbers=q=>q.match(/\d+(?:\.\d+)?/g)?.map(Number)||[];
export const shape=q=>q.toLowerCase().replace(/\d+(?:\.\d+)?/g,' # ').replace(/[^\p{L}\p{N}#%+=²³/]+/gu,' ').trim().replace(/\s+/g,' ');
const fmt=x=>String(+x.toPrecision(9));
export function solve(task,q){
  if(!Object.hasOwn(tasks,task)||/[-−]|\b(?:not|except|instead|negative)\b/i.test(q))return;
  const [,unit,fn,expr]=tasks[task],args=numbers(q);
  if(args.length!==fn.length||args.some(n=>n>1e8))return;
  const ans=fn(...args);
  if(!Number.isFinite(ans))return;
  return expr.replace(/[abcd]/g,c=>args[c.charCodeAt(0)-97])+' = '+fmt(ans)+(unit?' '+unit:'');
}
export function* examples(n=1000){
  let seed=2971;
  function rand(k){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return 1+seed%k}
  const seen=new Set();
  for(const [task,[desc,,fn,,patterns]] of Object.entries(tasks)){
    const ps=patterns.split('|');
    for(let i=0;i<n;){
      let [a,b,c,d]=[rand(500),rand(89),rand(52),rand(78)];
      if(task==='bytes')a=i+1;
      if(task==='balance')a+=b+c;
      if(task==='remaining')a+=c;
      if(task==='slope'&&a===c)c++;
      if(task==='integral')b+=a;
      if(task==='share')a*=b;
      const prompt=ps[i%ps.length].replace(/\b[abcd]\b/g,x=>({a,b,c,d})[x])+'?';
      if(seen.has(prompt))continue;
      seen.add(prompt);
      const answer=solve(task,prompt);
      if(!answer)throw Error(prompt);
      yield {task,prompt,completion:desc+'. '+answer};
      i++;
    }
  }
}
export function compilePack(raw){
  const routes=new Map(),counts={},keys=new Set();
  for(const line of raw.trim().split(/\r?\n/)){
    if(!line.trim())continue;
    const {task,prompt,completion}=JSON.parse(line);
    if(!Object.hasOwn(tasks,task)||typeof prompt!=='string'||prompt.length>300||!solve(task,prompt)||completion!==tasks[task][0]+'. '+solve(task,prompt))throw Error('Invalid problem or solution in reasoning pack.');
    const s=shape(prompt);
    if(routes.has(s)&&routes.get(s)!==task)throw Error('Conflicting operations.');
    routes.set(s,task);keys.add(task);counts[task]=(counts[task]||0)+1;
  }
  if(!keys.size||routes.size>2000)throw Error('Expected up to 2,000 question patterns.');
  return {routes:[...routes],counts,raw:[...keys].map(t=>t+'\t'+tasks[t][0]).join('\n')};
}
export function route(pack,q){
  if(!pack||q.length>400)return;
  const key=shape(q.replace(/^(?:please |can you |could you |help me |brie )+/i,'').replace(/\s+please[?.!]*$/i,''));
  let winner,best=.79;
  for(const [pattern,id] of pack.routes){
    const words=key.split(' '),base=pattern.split(' ');
    if(words.filter(s=>s==='#').length!==base.filter(s=>s==='#').length)continue;
    // Only tolerate filler words. Keep units, operand order and operators intact.
    const core=s=>s.filter(t=>!['what','is','the','find','calculate','me','please','determine','compute','give','show','for','with','of','my','an','a','to','and'].includes(t)).join(' ');
    if(core(words)!==core(base))continue;
    const score=key===pattern?1:.9;
    if(score>best){best=score;winner=id}
    else if(score===best&&winner!==id)winner=null;
  }
  return solve(winner,q)?winner:undefined;
}
