"""Prepare a fresh-document Photoshop annotation test. Does not launch Photoshop."""
from pathlib import Path
import subprocess,sys,json
r=Path(__file__).resolve().parent.parent
s=(r/'build/app.js').read_text().replace('var ui = new LabelPlusInput();','').replace('ui.exec();','')
s=s.replace('function closeImage(', '''LabelPlus.annotationProbe = function(doc,text,x,y,options){opts=new LabelPlus.CustomOptions();opts.useMeoFontSize=true;opts.centerAlign=true;opts.docTemplate=LabelPlus.OptionDocTemplate.No;opts.outputLabelIndex=false;importLabel({ws:{doc:doc,groups:{note:{}}}},{index:1,group:'note',contents:text,x:x,y:y,fontSize:options.size.as('pt'),font:options.font,orientation:options.direction===Direction.VERTICAL?'vertical':'horizontal',rotation:options.rotation,customStyles:options.customStyles});return doc.activeLayer;}; LabelPlus.annotationCentre=getTextLayerCenter;\nfunction closeImage(''')
target=r/'build/annotations-test.jsx'
suffix='''
(function(){var previous=app.documents.length?app.activeDocument:null,doc=null,report=[];
var dialogs=app.displayDialogs;app.displayDialogs=DialogModes.NO;
try {var f=new File(__SAMPLE__);f.encoding='UTF-8';f.open('r');var data=jamJSON.parse(f.read());f.close();
doc=app.documents.add(1000,1000,72,'Codex annotations temporary',NewDocumentMode.RGB,DocumentFill.WHITE);
var items=data.transMap['1.png'];
for(var i=0;i<items.length;i++){var v=items[i];try{var layer=LabelPlus.annotationProbe(doc,v.text.replace(/\\n/g,'\\r'),v.x,v.y,{size:UnitValue(v['font-size'],'pt'),font:v.font,direction:v.orientation==='vertical'?Direction.VERTICAL:Direction.HORIZONTAL,rotation:v.rotation,customStyles:v.customStyles});
var rr=new ActionReference();rr.putProperty(app.stringIDToTypeID('property'),app.stringIDToTypeID('textKey'));rr.putEnumerated(app.stringIDToTypeID('layer'),app.stringIDToTypeID('ordinal'),app.stringIDToTypeID('targetEnum'));var desc=app.executeActionGet(rr).getObjectValue(app.stringIDToTypeID('textKey'));var sr=desc.getList(app.stringIDToTypeID('textStyleRange'));var styles=[];for(var si=0;si<sr.count;si++){var ss=sr.getObjectValue(si);var st=ss.getObjectValue(app.stringIDToTypeID('textStyle'));styles.push({from:ss.getInteger(app.stringIDToTypeID('from')),to:ss.getInteger(app.stringIDToTypeID('to')),baseline:st.hasKey(app.stringIDToTypeID('baselineShift'))?st.getUnitDoubleValue(app.stringIDToTypeID('baselineShift')):-999,h:st.hasKey(app.stringIDToTypeID('horizontalScale'))?st.getDouble(app.stringIDToTypeID('horizontalScale')):0});}var centre=LabelPlus.annotationCentre(doc,layer);report.push({dir:String(layer.textItem.direction),same:layer.textItem.direction===Direction.VERTICAL,centre:centre,target:{x:v.x*1000,y:v.y*1000},error:Math.sqrt(Math.pow(centre.x-v.x*1000,2)+Math.pow(centre.y-v.y*1000,2)),styles:styles,index:v.index,text:layer.textItem.contents,font:layer.textItem.font,size:layer.textItem.size.as('pt'),bounds:[layer.bounds[0].as('px'),layer.bounds[1].as('px'),layer.bounds[2].as('px'),layer.bounds[3].as('px')]});}catch(e){report.push({index:v.index,error:e.toString(),line:e.line});}}
var png=new PNGSaveOptions();doc.saveAs(new File(__PNG__),png,true,Extension.LOWERCASE);
}catch(e){report.push({error:e.toString(),line:e.line});}finally{if(doc)doc.close(SaveOptions.DONOTSAVECHANGES);if(previous)app.activeDocument=previous;app.displayDialogs=dialogs;var f=new File(__REPORT__);f.encoding='UTF-8';f.open('w');f.write(jamJSON.stringify(report,null,2));f.close();}}());
'''
suffix = suffix.replace('__SAMPLE__', json.dumps(str(r/'tests/annotations.sample.json'))).replace('__PNG__', json.dumps(str(r/'build/annotations-result.png'))).replace('__REPORT__', json.dumps(str(r/'build/annotations-report.json')))
target.write_text((r/'src/copyleft_header.js').read_text()+s+suffix)
subprocess.run([sys.executable,str(r/'flatten_jsx.py'),str(target),str(target),'-I',str(r/'build'),str(r/'src')],check=True,cwd=r)
