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
