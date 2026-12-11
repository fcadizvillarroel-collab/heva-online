const {test}=require('node:test');
const assert=require('node:assert/strict');
const Engine=require('../lib/ai-orchestrator.cjs');

test('el motor asigna presupuesto automático determinista según complejidad',()=>{
 assert.equal(Engine.resolve({tipoMaterial:'GUIA'},'auto').budget,'standard');
 assert.equal(Engine.resolve({tipoMaterial:'EVALUACION'},'auto').budget,'standard');
 assert.equal(Engine.resolve({tipoMaterial:'GUIA'},'auto').reasoningEffort,'medium');
 assert.equal(Engine.resolve({tipoMaterial:'PRESENTACION',planIntegrado:{slots:[1]},disenoPedagogico:{profundidad:'alta'},textoReferencia:'fuente',documentosBase:['x'],cantAlternativas:8,cantDesarrollo:4},'auto').budget,'deep');
 assert.equal(typeof Engine.complexityScore({tipoMaterial:'EVALUACION'}),'number');
 assert.equal(Engine.resolve({tipoMaterial:'GUIA'},'basic').budget,'basic');
});

test('el presupuesto explícito prevalece sobre el automático',()=>{
 assert.equal(Engine.resolve({tipoMaterial:'GUIA'},'deep').budget,'deep');
 assert.equal(Engine.resolve({tipoMaterial:'EVALUACION'},'basic').budget,'basic');
 assert.equal(Engine.resolve({},'desconocido').budget,'standard');
});

test('los expertos se seleccionan por tipo de material y profundidad',()=>{
 const assessment=Engine.resolve({tipoMaterial:'EVALUACION'},'standard');
 assert.ok(assessment.experts.some(x=>x.id==='assessment'));
 assert.ok(assessment.experts.some(x=>x.id==='disciplinary'));
 const guide=Engine.resolve({tipoMaterial:'GUIA'},'deep');
 assert.ok(guide.experts.some(x=>x.id==='adversarial'));
 assert.ok(guide.experts.some(x=>x.id==='accessibility'));
});

test('la política conserva Gemini/Groq y no habilita proveedor pagado',()=>{
 const policy=Engine.resolve({tipoMaterial:'GUIA'});
 assert.equal(policy.providerPolicy.primary,'gemini');
 assert.equal(policy.providerPolicy.fallback,'groq');
 assert.equal(policy.providerPolicy.paidProvider,'disabled_unless_explicit_opt_in');
 assert.equal(policy.approval,'teacher_required');
});

test('la política no declara Mamba, LatentMoE, MTP o NVFP4 como implementados',()=>{
 const advanced=Engine.resolve({}).advancedInference;
 for(const key of ['mambaAttention','moe','latentMoe','mtp'])assert.equal(advanced[key],'provider_capability_required');
 assert.equal(advanced.nvfp4,'hardware_and_model_compatibility_required');
});

test('la instrucción de orquestación exige fuentes y aprobación docente',()=>{
 const prompt=Engine.instruction(Engine.resolve({tipoMaterial:'EVALUACION'},'deep'));
 assert.match(prompt,/OA/);
 assert.match(prompt,/nunca inventes citas/i);
 assert.match(prompt,/aprobación final siempre corresponde al docente/i);
});

test('la interfaz ofrece control explícito del presupuesto de razonamiento y lo envía a generación',()=>{
 const fs=require('node:fs');
 const path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
 assert.ok(html.includes('id="heva-reasoning-budget"'));
 assert.ok(html.includes('value="deep"'));
 assert.ok(html.includes("presupuestoRazonamientoHEVA: document.getElementById('heva-reasoning-budget')?.value || 'auto'"));
});

test('Model Lab exige revisión docente, derechos y ausencia de datos personales',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const schema=JSON.parse(fs.readFileSync(path.join(__dirname,'..','config/model-lab-example.schema.json'),'utf8'));
 assert.ok(schema.required.includes('teacher_review'));
 assert.equal(schema.properties.privacy.properties.contains_student_personal_data.const,false);
 assert.equal(schema.properties.privacy.properties.anonymization_checked.const,true);
 assert.ok(schema.properties.rights.required.includes('license_or_permission'));
});

test('la rúbrica de evaluación suma 100 y mantiene barreras críticas',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const rubric=JSON.parse(fs.readFileSync(path.join(__dirname,'..','config/heva-model-lab-reward.v1.json'),'utf8'));
 assert.equal(rubric.dimensions.reduce((sum,x)=>sum+x.weight,0),100);
 assert.ok(rubric.hard_gates.includes('invented_OA_or_curricular_code'));
 assert.ok(rubric.rules.some(x=>x.includes('never overrides a hard gate')));
 assert.equal(rubric.approval,'teacher_required');
});

test('el presupuesto llega a modelos Groq GPT-OSS compatibles y el expediente conserva huella estable',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const provider=fs.readFileSync(path.join(__dirname,'..','api/_providers.cjs'),'utf8');
 const generator=fs.readFileSync(path.join(__dirname,'..','api/generate.js'),'utf8');
 assert.ok(provider.includes('options.reasoningEffort'));
 assert.ok(provider.includes('reasoning_effort:'));
 assert.ok(generator.indexOf('material.orquestacionIAHEVA=')<generator.indexOf('material.controlCalidadPermanente=PermanentQuality.build(material)'));
});

test('la versión accesible activa explícitamente especialistas de accesibilidad y evaluación',()=>{
 const {resolve}=require('../lib/ai-orchestrator.cjs');
 const policy=resolve({tipoMaterial:'ACCESIBLE'},'auto');
 assert.ok(policy.experts.some(x=>x.id==='accessibility'));
 assert.ok(policy.experts.some(x=>x.id==='assessment'));
});

test('la llamada de reintento de revisión no duplica propiedades del presupuesto',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const source=fs.readFileSync(path.join(__dirname,'..','api/review.js'),'utf8');
 const retry=source.slice(source.indexOf('result=await call(reviewPrompt+'));
 const match=retry.match(/reasoningEffort:reviewPolicy\.reasoningEffort/g)||[];
 assert.equal(match.length,1);
});

test('Model Lab admite solo ejemplos con derechos, anonimización y aprobación docente',()=>{
 const {sha256,validateExample,validateDataset,REQUIRED_DIMENSIONS}=require('../lib/model-lab-governance.cjs');
 const content='Material EPJA de prueba sin datos personales.';
 const example={
  example_id:'epja-demo-0001',task:'GUIA',audience:'Adultos III Nivel Básico EPJA',
  curriculum:{framework:'BBCC EPJA 2024',objective_text:'Analizar fuentes y perspectivas.'},
  input:{prompt:'Diseña una guía',constraints:['Conservar OA literal']},
  target_output:{content,format:'docx'},
  provenance:{source_type:'teacher_created',source_reference:'Registro docente autorizado',content_sha256:sha256(content),model_providers:['gemini']},
  rights:{license_or_permission:'Creación docente con autorización institucional',commercial_training_allowed:false,training_allowed:true,scope:'internal_noncommercial'},
  privacy:{contains_student_personal_data:false,anonymization_checked:true},
  teacher_review:{status:'approved_for_training',reviewer_role:'teacher',reviewed_at:'2026-12-11T00:00:00Z',dimensions:Object.fromEntries(REQUIRED_DIMENSIONS.map(id=>[id,{score:3,evidence:'Verificado por docente.'}]))},
  dataset_split:'train'
 };
 assert.equal(validateExample(example).valid,true);
 assert.equal(validateDataset([example]).valid,true);
 assert.equal(validateExample({...example,rights:{...example.rights,training_allowed:false}}).valid,false);
 assert.equal(validateExample({...example,privacy:{...example.privacy,contains_student_personal_data:true}}).valid,false);
 assert.equal(validateExample({...example,teacher_review:{...example.teacher_review,status:'needs_revision'}}).valid,false);
 assert.ok(validateDataset([example,{...example,example_id:'epja-demo-0002',dataset_split:'test'}]).errors.some(x=>x.code==='cross_split_leakage'));
});
