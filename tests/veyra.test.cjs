const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname,"../veyra/studio.js"),"utf8");
function fixture() {
  function element(dataset={}) {
    const callbacks = new Map(), props = new Map(), attrs = new Map(), classes = new Set();
    return {
      dataset,props,attrs,classes,value:"",textContent:"",
      style:{setProperty:(k,v)=>props.set(k,v)},
      classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k)},
      setAttribute:(k,v)=>attrs.set(k,v),
      addEventListener:(type,callback)=>callbacks.set(type,[...(callbacks.get(type)||[]),callback]),
      trigger:(type,data={})=>(callbacks.get(type)||[]).forEach(fn=>fn(data)),
      getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})
    };
  }
  const stage=element({light:"warm"}), hero=element(), focus=element({focused:"ceramic"}), media=element();media.matches=false;
  let counter=0;
  const frames=new Map(), group = {
    ".stage":stage,"#intensity":element(),"#tilt":element(),"#intensity-value":element(),"#tilt-value":element(),
    "#scene-mode":element(),".material-view":focus,"#material-name":element(),"#material-detail":element(),"#reset":element()
  };
  group["#intensity"].value="70";group["#tilt"].value="0";
  const lights=["warm","cool","neutral"].map(light=>element({light}));
  const materials=["ceramic","metal","fabric"].map(material=>element({material}));
  const lists={".light-choice":lights,"[data-material]":materials,"[data-depth]":[hero,stage]};
  vm.runInNewContext(source, {
    document:{querySelector:s=>group[s],querySelectorAll:s=>lists[s]},
    matchMedia:()=>media,
    requestAnimationFrame:fn=>{frames.set(++counter,fn);return counter;},
    cancelAnimationFrame:id=>frames.delete(id)
  });
  return {stage,hero,focus,media,frames,group,lights,materials,flush:()=>{for(const [id,fn] of [...frames]){frames.delete(id);fn();}}};
}
test("VEYRA materials update selected state and caption",()=>{
  const {materials,focus,group}=fixture();
  materials[2].trigger("click");
  assert.equal(focus.dataset.focused,"fabric");
  assert.equal(materials[2].attrs.get("aria-pressed"),"true");
  assert.equal(materials[0].attrs.get("aria-pressed"),"false");
  assert.equal(group["#material-name"].textContent,"Тканевая амбушюра");
});
test("VEYRA controls select illumination, update values and reset",()=>{
  const {stage,lights,group}=fixture();
  lights[1].trigger("click");assert.equal(stage.dataset.light,"cool");
  group["#intensity"].value="38";group["#intensity"].trigger("input");
  assert.equal(stage.props.get("--intensity"),"0.38");
  assert.equal(group["#intensity-value"].value,"38%");
  group["#tilt"].value="-9";group["#tilt"].trigger("input");assert.equal(stage.props.get("--tilt"),"-9deg");
  group["#reset"].trigger("click");
  assert.equal(stage.dataset.light,"warm");assert.equal(stage.props.get("--intensity"),"0.7");assert.equal(stage.props.get("--tilt"),"0deg");
});
test("VEYRA pointer events coalesce and return to rest without an ongoing frame",()=>{
  const {stage,frames,flush,media}=fixture();
  stage.trigger("pointermove",{clientX:80,clientY:20});
  stage.trigger("pointermove",{clientX:100,clientY:50});
  assert.equal(frames.size,1);flush();assert.equal(frames.size,0);assert.equal(stage.props.get("--px"),"16.00px");
  stage.trigger("pointerleave");assert.equal(stage.props.get("--px"),"0px");
  media.matches=true;media.trigger("change");
  stage.trigger("pointermove",{clientX:100,clientY:100});assert.equal(frames.size,0);
});
