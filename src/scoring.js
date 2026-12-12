/* Shared 18-dimension scenario model. Local proxies refine six dimensions, not independent extra weights. */
const GLCScore=(function model(){
 const mapping=Object.freeze({0:0,5:1,7:2,8:4,10:5,13:3});
 const fraction=.5;
 const valid=(a,n,min,max)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&v>=min&&v<=max);
 function evaluate(national,local,weights,share=fraction){
  if(!valid(national,18,1,5)||!valid(local,6,1,5)||!valid(weights,18,0,1e6)||!weights.some(Boolean)||!Number.isFinite(share)||share<0||share>1)throw Error("Invalid score inputs");
  const total=weights.reduce((a,b)=>a+b,0);
  const rows=national.map((v,i)=>{const k=mapping[i],has=k!==undefined,l=has?local[k]:null,score=has?v*(1-share)+l*share:v,weight=weights[i]/total*100;return {dimension:i,national:v,local:l,localIndex:has?k:null,score,weight,contribution:score/5*weight,delta:(score-v)/5*weight}});
  return {score:rows.reduce((s,r)=>s+r.contribution,0),nationalScore:rows.reduce((s,r)=>s+r.national/5*r.weight,0),delta:rows.reduce((s,r)=>s+r.delta,0),rows};
 }
 return {mapping,fraction,evaluate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GLCScore;
