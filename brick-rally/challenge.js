import {clock,hundredths} from './race.js';
export const gapAt=(time,target)=>(hundredths(time)-hundredths(target))/100;
export function medal(t,time){return gapAt(time,t.Gold)<=0?'Gold':gapAt(time,t.Gold*1.18)<=0?'Silver':gapAt(time,t.Gold*1.47)<=0?'Bronze':'Finisher'}
// Round the gates and finish to the same precision so the splits sum to the finish time.
export function sectors(q){
 const marks=[0,...q.splits,q.time].map(hundredths);
 return marks.slice(1).map((mark,i)=>clock((mark-marks[i])/100));
}
