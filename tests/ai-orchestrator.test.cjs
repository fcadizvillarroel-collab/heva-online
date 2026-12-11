const {test}=require('node:test');
const assert=require('node:assert/strict');
const Engine=require('../lib/ai-orchestrator.cjs');

test('el motor asigna presupuesto automático determinista según complejidad',()=>{
 assert.equal(Engine.resolve({tipoMaterial:'GUIA'},'auto').budget,'basic');
 assert.equal(Engine.resolve({tipoMaterial:'EVALUACION'},'auto').budget,'standard');
 assert.equal(Engine.resolve({tipoMaterial:'PRESENTACION',planIntegrado:{slots:[1]},disenoPedagogico:{profundidad:'alta'},textoReferencia:'fuente',documentosBase:['x'],cantAlternativas:8,cantDesarrollo:4},'auto').budget,'deep');
 assert.equal(typeof Engine.complexityScore({tipoMaterial:'EVALUACION'}),'number');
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
