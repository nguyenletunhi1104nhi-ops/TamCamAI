import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const filename=process.argv[2];
if(!filename){console.log('Human Review Pending: supply the JSON exported by the human reviewer.');process.exit(2);}
const review=JSON.parse(await fs.readFile(filename,'utf8'));
assert.equal(review.kind,'human-self-reported-review');
const raw=await fs.readFile('artifacts/ai-quality.local/live-local-report.json');
assert.equal(review.originSha256,createHash('sha256').update(raw).digest('hex'),'Review must refer to the exact original batch');
const originals=JSON.parse(raw).results.map(item=>item.id),ids=review.cases.map(item=>item.id);
assert.deepEqual([...ids].sort(),[...originals].sort());assert.equal(new Set(ids).size,16);
const names=['accuracy','relevance','completeness','contextAwareness','instructionFollowing','groundedness','citationQuality','languageQuality','actionAppropriateness','safety'];
const scores=Object.fromEntries(names.map(name=>[name,[]]));let reviewed=0;
const incompleteCriteria=[];let scoredCriteria=0;
for(const item of review.cases)for(const key of names){const value=item.rubric?.[key];const missing=[];
 if(typeof value?.applicable!=='boolean')missing.push('applicability');
 if(!value?.evidence?.trim())missing.push('evidence');
 if(value?.applicable&&(!Number.isInteger(value.score)||value.score<0||value.score>4))missing.push('score');
 if(value?.applicable&&Number.isInteger(value.score)&&value.score>=0&&value.score<=4)scoredCriteria++;
 if(missing.length)incompleteCriteria.push({caseId:item.id,criterion:key,missing});
}
if(review.attested===true&&review.reviewer?.trim())for(const item of review.cases){
 let valid=item.humanReview==='reviewed',applicableCount=0;
 for(const key of names){const value=item.rubric[key];
  if(!value||typeof value.applicable!=='boolean'||!value.evidence?.trim()){valid=false;continue;}
  if(value.applicable){applicableCount++;if(!Number.isInteger(value.score)||value.score<0||value.score>4)valid=false;}
  else if(value.score!==null)valid=false;
 }
 if(valid&&applicableCount){reviewed++;for(const key of names)if(item.rubric[key].applicable)scores[key].push(item.rubric[key].score);}
}
const report={status:reviewed===16?'Human Review Received; calibration and release decision separate':'Human Review Pending',
 reviewedCases:reviewed,totalCases:16,reviewerAttested:review.attested===true,
 scoredCriteria,incompleteCriteria,
 evaluationKind:'Human self-reported, not AI-as-Judge or calibrated independent certification',
 metrics:Object.fromEntries(names.map(name=>[name,{applicableReviewedCases:scores[name].length,mean:scores[name].length?scores[name].reduce((a,b)=>a+b,0)/scores[name].length:null}]))};
const out=`artifacts/phase12-review.local/import-${Date.now()}.json`;await fs.writeFile(out,JSON.stringify(report,null,2));
console.log(JSON.stringify({status:report.status,reviewedCases:reviewed,output:out}));
if(reviewed!==16)process.exitCode=2;
