'use strict';

const crypto=require('node:crypto');
const REQUIRED_DIMENSIONS=[
 'curricular','disciplinary','epja_andragogy','accessibility_dua',
 'pedagogy','assessment','traceability','document_quality'
];
const sha256=value=>crypto.createHash('sha256').update(String(value),'utf8').digest('hex');
function validateExample(example){
 const errors=[];
 if(!example||typeof example!=='object'||Array.isArray(example))return {valid:false,errors:['example_must_be_object']};
 const need=(condition,code)=>{if(!condition)errors.push(code)};
 need(typeof example.example_id==='string'&&example.example_id.length>=8,'example_id_invalid');
 need(['GUIA','EVALUACION','PRESENTACION','PLANIFICACION','TALLER','REVISION','CORRECCION'].includes(example.task),'task_invalid');
 need(typeof example.curriculum?.framework==='string'&&example.curriculum.framework.trim(),'curriculum_framework_missing');
 need(typeof example.curriculum?.objective_text==='string'&&example.curriculum.objective_text.trim(),'curriculum_objective_missing');
 need(typeof example.input?.prompt==='string'&&example.input.prompt.trim(),'input_prompt_missing');
 need(Array.isArray(example.input?.constraints),'input_constraints_invalid');
 need(typeof example.target_output?.content==='string'&&example.target_output.content.trim(),'target_output_missing');
 need(typeof example.provenance?.source_reference==='string'&&example.provenance.source_reference.trim(),'source_reference_missing');
 need(/^[a-f0-9]{64}$/.test(example.provenance?.content_sha256||''),'content_sha256_invalid');
 if(typeof example.target_output?.content==='string'&&/^[a-f0-9]{64}$/.test(example.provenance?.content_sha256||'')){
  need(sha256(example.target_output.content)===example.provenance.content_sha256,'content_sha256_mismatch');
 }
 need(typeof example.rights?.license_or_permission==='string'&&example.rights.license_or_permission.trim(),'rights_permission_missing');
 need(example.rights?.training_allowed===true,'training_not_permitted');
 need(['internal_noncommercial','commercial'].includes(example.rights?.scope),'training_scope_not_permitted');
 need(example.privacy?.contains_student_personal_data===false,'student_personal_data_not_cleared');
 need(example.privacy?.anonymization_checked===true,'anonymization_not_checked');
 const review=example.teacher_review;
 need(review?.status==='approved_for_training','teacher_approval_missing');
 need(review?.reviewer_role==='teacher','teacher_reviewer_required');
 need(typeof review?.reviewed_at==='string'&&Number.isFinite(Date.parse(review.reviewed_at)),'teacher_review_date_invalid');
 for(const dimension of REQUIRED_DIMENSIONS){
  const item=review?.dimensions?.[dimension];
  need(Boolean(item)&&Number.isInteger(item.score)&&item.score>=0&&item.score<=4&&typeof item.evidence==='string'&&item.evidence.trim(),`teacher_dimension_${dimension}_incomplete`);
 }
 need(['train','validation','test'].includes(example.dataset_split),'dataset_split_invalid');
 return {valid:errors.length===0,errors,example_id:example.example_id||null,eligibleForTraining:errors.length===0};
}
function validateDataset(examples=[]){
 if(!Array.isArray(examples))return {valid:false,errors:['dataset_must_be_array'],records:[]};
 const records=examples.map(validateExample),errors=[];
 const byHash=new Map();
 examples.forEach((example,index)=>{
  const hash=example?.provenance?.content_sha256;
  if(!/^[a-f0-9]{64}$/.test(hash||''))return;
  const prior=byHash.get(hash);
  if(prior!==undefined){
   const priorSplit=examples[prior]?.dataset_split,currentSplit=example?.dataset_split;
   errors.push({code:priorSplit===currentSplit?'duplicate_example':'cross_split_leakage',indices:[prior,index],hash});
  }else byHash.set(hash,index);
 });
 records.forEach((record,index)=>{if(!record.valid)errors.push({code:'example_not_eligible',index,details:record.errors});});
 return {valid:errors.length===0,eligibleCount:records.filter(r=>r.valid).length,excludedCount:records.filter(r=>!r.valid).length,errors,records};
}
module.exports={sha256,validateExample,validateDataset,REQUIRED_DIMENSIONS};
