'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {type StudyData,type Submission,type Written} from './model';
const previewKey='qa-academy-preview-v2';
export function useStudy(preview:boolean){
  const [data,setData]=useState<StudyData>({});
  const [status,setStatus]=useState<'loading'|'ready'|'auth'|'error'>('loading');
  const [busy,setBusy]=useState(false);
  const revision=useRef(0), locked=useRef(false);
  const reload=useCallback(async()=>{
    if(locked.current)return;
    const generation=++revision.current;
    try{
      let entries:StudyData;
      if(preview)entries=JSON.parse(localStorage.getItem(previewKey)||'{}');
      else{
        const res=await fetch('/api/progress',{cache:'no-store'});
        if(generation!==revision.current)return;
        if(res.status===401){setStatus('auth');return;}
        if(!res.ok)throw Error();
        entries=((await res.json()) as {entries:StudyData}).entries;
      }
      if(generation===revision.current){setData(entries);setStatus('ready');}
    }catch{if(generation===revision.current)setStatus('error');}
  },[preview]);
  useEffect(()=>{void reload();window.addEventListener('focus',reload);return ()=>window.removeEventListener('focus',reload);},[reload]);
  async function save(key:string,value:Written|Submission){
    if(locked.current||status!=='ready')return false;
    locked.current=true;revision.current++;setBusy(true);
    try{
      if(preview){const entries=JSON.parse(localStorage.getItem(previewKey)||'{}');localStorage.setItem(previewKey,JSON.stringify({...entries,[key]:value}));}
      else{
        const res=await fetch('/api/progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'set',key,value})});
        if(res.status===401){setStatus('auth');return false;}
        if(!res.ok)throw Error();
      }
      setData(d=>({...d,[key]:value}));return true;
    }catch{setStatus('error');return false;}
    finally{locked.current=false;setBusy(false);}
  }
  return {data,status,busy,reload,save,disabled:busy||status!=='ready'};
}
export type Store=ReturnType<typeof useStudy>;
