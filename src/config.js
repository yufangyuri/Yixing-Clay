import mapping from '../assets/default-part-groups.json';
export const CONFIG_KEY='yixing-studio-config-v1';
export const RESPONSE_KEY='yixing-material-responses-v1';
export const defaultMaterials={
 original:{zh:'原模型',en:'Original',color:'#b87944',roughness:.45,metalness:.15,grain:0,transmission:0},
 clay:{zh:'紫砂',en:'Yixing clay',color:'#C37437',roughness:.72,metalness:0,grain:.62,transmission:0},
 ceramic:{zh:'白瓷',en:'White ceramic',color:'#e8e3d7',roughness:.18,metalness:0,grain:.05,transmission:0},
 glass:{zh:'烟熏玻璃',en:'Smoked glass',color:'#7b7367',roughness:.12,metalness:0,grain:0,transmission:.82},
 steel:{zh:'拉丝钢',en:'Brushed steel',color:'#adb0ac',roughness:.34,metalness:1,grain:.3,transmission:0},
 titanium:{zh:'黑钛',en:'Black titanium',color:'#343633',roughness:.28,metalness:1,grain:.12,transmission:0}
};
const authored={
 grinder:{zh:'研磨器',en:'Removable grinder',descZh:'可拆卸进料模块，支持茶叶与茶粉的使用切换。',descEn:'A removable feed module for switching between leaves and ground ingredients.',vector:[0,5.8,0],label:[-80,-70]},
 filter:{zh:'紫砂茶篮',en:'Yixing filter basket',descZh:'双孔茶篮结构，以紫砂的保温透气特性承接冲煮。',descEn:'A dual-aperture basket explores the thermal and breathable qualities of Yixing clay.',vector:[2.4,2.8,0],label:[-145,10]},
 reservoir:{zh:'储水箱',en:'Water reservoir',descZh:'储水与补水模块，连接冲煮水路。',descEn:'The water-storage unit connects to the brewing water path.',vector:[-6.2,.6,-1.4],label:[-115,60]},
 controls:{zh:'控制面板',en:'Control panel',descZh:'温控按键与六种茶型选择，集中在正面界面。',descEn:'Temperature controls and six tea selections are brought together on the front face.',vector:[5.2,.5,2],label:[110,-45]},
 outlet:{zh:'出水与排渣口',en:'Brew outlet & cleaning port',descZh:'出液、手柄与清洁模块，构成服务和维护界面。',descEn:'The outlet, handle and cleaning interface support serving and maintenance.',vector:[3.2,-1.4,1],label:[120,45]},
 housing:{zh:'外壳与底座',en:'Housing & base',descZh:'围合内部结构，并为冲煮和接杯提供稳定支撑。',descEn:'The enclosure and base support the brewing assembly and cup.',vector:[-1.7,1,3.7],label:[-160,-20]},
 cup:{zh:'杯与杯碟',en:'Cup & saucer',descZh:'接杯区将产品结构与日常饮用动作连接起来。',descEn:'The serving area connects the mechanism to the everyday drinking ritual.',vector:[1,-2.2,2.8],label:[60,85]},
 pump:{zh:'水泵与内部组件',en:'Pump & internals',descZh:'可在编辑模式中绑定新增或独立的内部部件。',descEn:'Bind additional or separated internal components in the editor.',vector:[-4,3,-3],label:[-120,-40]}
};
export function createDefaultConfig(){
 return {version:1,titleZh:'紫砂自动萃取机',titleEn:'Yixing Automatic Coffee Brewer',subtitleZh:'以泥为器，以科技重塑日常。',subtitleEn:'A contemporary ritual of coffee and clay.',modelFingerprint:'brewer-38-v1',groups:mapping.groups.map((g,i)=>{const a=authored[g.id];return {id:g.id,nameZh:a.zh,nameEn:a.en,descriptionZh:a.descZh,descriptionEn:a.descEn,vector:a.vector,labelOffset:a.label,confidence:g.confidence,sourceNote:g.reason,visible:true,order:i}}),parts:Object.fromEntries(mapping.groups.flatMap(g=>g.nodeIndices.map((n,i)=>[String(n),{nodeIndex:n,sourceName:g.nodeNames[i],nameZh:g.nodeNames[i],nameEn:`Part ${String(n+1).padStart(2,'0')}`,groupId:g.id,vector:null,visible:true,materialRole:g.id==='cup'?'clay':'original'}]))),layout:{labels:true,labelScale:1,initialView:'overview',environment:'studio'},materialLab:{target:'cup',a:{preset:'clay',...defaultMaterials.clay},b:{preset:'steel',...defaultMaterials.steel}},updatedAt:null};
}
export function clone(v){return JSON.parse(JSON.stringify(v));}
export function validateConfig(input){
 if(!input||input.version!==1||!Array.isArray(input.groups)||!input.parts||typeof input.parts!=='object')throw Error('配置格式不正确 / Invalid project configuration');
 if(!input.groups.length||input.groups.length>80||Object.keys(input.parts).length>3000||Array.isArray(input.parts))throw Error('配置规模超出限制 / Configuration too large');
 const result=clone(input),ids=new Set();for(const slot of ['a','b']){const material=result.materialLab?.[slot];if(material?.preset==='clay'&&['#a16a43','#b87944'].includes(material.color?.toLowerCase()))material.color='#C37437';}
 const text=(s,max=600)=>String(s??'').slice(0,max);
 const vec=(v,limit=100)=>{if(!Array.isArray(v)||v.length!==3||v.some(n=>!Number.isFinite(Number(n))))throw Error('位移必须是三个有效数字 / Invalid vector');return v.map(n=>Math.max(-limit,Math.min(limit,Number(n))));};
 const offset=v=>[0,1].map(i=>Math.max(-500,Math.min(500,Number(v?.[i])||0)));
 result.groups=result.groups.map((g,i)=>{if(typeof g.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(g.id)||ids.has(g.id))throw Error('分组 ID 无效或重复 / Invalid or duplicate group ID');ids.add(g.id);return {...g,nameZh:text(g.nameZh,100),nameEn:text(g.nameEn,100),descriptionZh:text(g.descriptionZh),descriptionEn:text(g.descriptionEn),vector:vec(g.vector),labelOffset:offset(g.labelOffset),visible:g.visible!==false,labelVisible:g.labelVisible!==false,order:i};});
 for(const [key,p] of Object.entries(result.parts)){if(!/^\d{1,10}$/.test(key)||!p||typeof p!=='object')throw Error('部件 ID 无效');if(!ids.has(p.groupId))throw Error('部件所属分组不存在 / Unknown part group');p.nameZh=text(p.nameZh,100);p.nameEn=text(p.nameEn,100);p.sourceName=text(p.sourceName,160);p.nodeIndex=Number(key);p.vector=p.vector===null||p.vector===undefined?null:vec(p.vector);p.visible=p.visible!==false;p.showLabel=p.showLabel===true;p.labelOffset=offset(p.labelOffset);}
 const defaults=createDefaultConfig();result.titleZh=text(result.titleZh,160);result.titleEn=text(result.titleEn,160);result.layout={...defaults.layout,...result.layout};result.layout.labelScale=Math.max(.65,Math.min(1.5,Number(result.layout.labelScale)||1));if(!['studio','warm','cool','night'].includes(result.layout.environment))result.layout.environment='studio';
 result.layout.explosionMode=result.layout.explosionMode==='manual'?'manual':'authored';result.layout.splitDistance=Math.max(.3,Math.min(3,Number(result.layout.splitDistance)||1.05));
 result.externalParts=result.externalParts||{};if(Object.keys(result.externalParts).length>3000)throw Error('内构零件过多');for(const [id,p]of Object.entries(result.externalParts)){if(!/^\d{1,10}$/.test(id))throw Error('内构 ID 无效');p.nodeIndex=Number(id);for(const k of ['nameZh','nameEn','sourceName'])p[k]=text(p[k],160);p.vector=vec(p.vector||[0,0,0]);p.labelOffset=offset(p.labelOffset);p.visible=p.visible!==false;p.showLabel=p.showLabel===true;if(!ids.has(p.groupId))p.groupId='housing';}
 result.materialLab={...defaults.materialLab,...result.materialLab,target:'capsule'};for(const slot of ['a','b']){const v={...defaults.materialLab[slot],...result.materialLab[slot]};if(!defaultMaterials[v.preset])v.preset='original';if(!/^#[a-f0-9]{6}$/i.test(v.color))v.color=defaultMaterials[v.preset].color;for(const k of ['roughness','metalness','grain','transmission'])v[k]=Math.max(0,Math.min(1,Number(v[k])||0));result.materialLab[slot]=v;}return result;
}
export function groupParts(config,groupId){return Object.entries(config.parts).filter(([,p])=>p.groupId===groupId&&p.visible!==false);}
export function moveGroup(config,id,direction){const i=config.groups.findIndex(g=>g.id===id),j=i+direction;if(i<0||j<0||j>=config.groups.length)return;[config.groups[i],config.groups[j]]=[config.groups[j],config.groups[i]];config.groups.forEach((g,n)=>g.order=n);}
export function csvCell(value){return '"'+String(value??'').replaceAll('"','""')+'"';}
export function responsesCSV(rows){return '\uFEFF'+[['Time','Material A','Material B','Preferred','Warmth','Craftsmanship','Tradition','Premium','Purchase intent','Environment'],...rows.map(r=>[r.time,r.a.preset,r.b.preset,r.preferred,...['warmth','craft','tradition','premium','purchase'].map(k=>r.ratings[k]),r.environment])].map(row=>row.map(csvCell).join(',')).join('\r\n');}
export function safeJSON(value){return JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');}
